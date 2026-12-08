import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { gzipSync } from "node:zlib";
import {
  buildFinOpsSystemPrompt,
  ChatValidationError,
  generateFinOpsChatReply,
  MAX_CHAT_MESSAGES,
  MAX_MESSAGE_LENGTH,
  sanitizeChatMessages,
  SlidingWindowRateLimiter,
} from "../lib/business/ai-chat-service";
import {
  resolveAiProvider,
  summarizeFindings,
} from "../lib/business/ai-summary-service";
import { parseCostCsv } from "../lib/business/cost-csv-parser";
import {
  CsvUploadError,
  decodeUploadedCsvBytes,
  MAX_CSV_BYTES,
} from "../lib/business/csv-upload";
import { TtlMemoryCache } from "../lib/business/findings-cache";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../lib/business/password";
import { SAMPLE_AWS_CSV, SAMPLE_AZURE_CSV } from "../lib/business/sample-csvs";
import {
  evaluateWasteRules,
  idlePublicIpRule,
  oversizedVmRule,
  unattachedDiskRule,
} from "../lib/business/waste-rules";
import {
  roundCurrency,
  SCAN_RETENTION_HOURS,
  SCAN_TTL_MS,
} from "../lib/core/types";
import { isValidUuid } from "../lib/http/cors";
import { formatRemainingTtlAz } from "../lib/ui/format";

describe("CostCsvParser", () => {
  it("parses Azure CSV, aggregates duplicate ResourceIds, and falls back ResourceName", () => {
    const csv = [
      "ResourceId,ResourceType,CostInBillingCurrency,ManagedBy,AvgCpuPercent,MeterSubCategory",
      "/subscriptions/sub1/disks/orphan-1,Managed Disk,100.25,,,Premium_LRS",
      "/subscriptions/sub1/disks/orphan-1,Managed Disk,22.15,/vms/ignored,,Premium_LRS",
      ",Managed Disk,999.00,,,",
    ].join("\n");

    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "azure");
    assert.equal(records.length, 1);
    assert.equal(records[0].resourceName, "orphan-1");
    assert.equal(records[0].monthlyCost, 122.4);
    // Metadata comes from the first seen row
    assert.equal(records[0].attachedTo, null);
  });

  it("auto-detects AWS provider from lineItem/ headers and parses AWS CUR columns", () => {
    const { provider, records } = parseCostCsv(SAMPLE_AWS_CSV);
    assert.equal(provider, "aws");
    assert.equal(records.length, 5);

    const mlNode = records.find((r) => r.resourceName === "ml-batch-node-02");
    assert.ok(mlNode);
    assert.equal(mlNode.monthlyCost, 600);
    assert.equal(mlNode.avgCpuPercent, 8.5);
    assert.equal(mlNode.skuOrSize, "m6i.4xlarge");
  });

  it("parses sample Azure CSV cleanly", () => {
    const { provider, records } = parseCostCsv(SAMPLE_AZURE_CSV);
    assert.equal(provider, "azure");
    assert.equal(records.length, 6);
  });
});

describe("WasteRules", () => {
  it("flags unattached disks/volumes at 100% savings and ignores attached disks", () => {
    const unattached = unattachedDiskRule.evaluate({
      resourceId: "d1",
      resourceName: "old-disk",
      resourceType: "Amazon EBS Volume",
      skuOrSize: "gp3",
      attachedTo: null,
      monthlyCost: 86.4,
      avgCpuPercent: null,
    });
    assert.ok(unattached);
    assert.equal(unattached.category, "UnattachedDisk");
    assert.equal(unattached.estimatedMonthlySavings, 86.4);
    assert.equal(
      unattached.reason,
      "Disk heç bir VM-ə qoşulmayıb, amma ödəniş davam edir."
    );

    const attached = unattachedDiskRule.evaluate({
      resourceId: "d2",
      resourceName: "prod-disk",
      resourceType: "Managed Disk",
      skuOrSize: null,
      attachedTo: "/vms/prod-1",
      monthlyCost: 100,
      avgCpuPercent: null,
    });
    assert.equal(attached, null);
  });

  it("flags idle Public/Elastic IPs at 100% savings", () => {
    const idleIp = idlePublicIpRule.evaluate({
      resourceId: "ip1",
      resourceName: "eip-1",
      resourceType: "Elastic IP",
      skuOrSize: null,
      attachedTo: "   ",
      monthlyCost: 3.65,
      avgCpuPercent: null,
    });
    assert.ok(idleIp);
    assert.equal(idleIp.category, "IdlePublicIp");
    assert.equal(idleIp.estimatedMonthlySavings, 3.65);
  });

  it("flags oversized VMs only when AvgCpuPercent < 20 and computes 50% savings", () => {
    const oversized = oversizedVmRule.evaluate({
      resourceId: "vm1",
      resourceName: "big-vm",
      resourceType: "Virtual Machine",
      skuOrSize: "Standard_D8s_v5",
      attachedTo: null,
      monthlyCost: 311.11,
      avgCpuPercent: 6.44,
    });
    assert.ok(oversized);
    assert.equal(oversized.category, "OversizedVm");
    assert.equal(oversized.estimatedMonthlySavings, 155.56);
    assert.equal(
      oversized.reason,
      "Orta CPU istifadəsi cəmi 6.4% (ölçü: Standard_D8s_v5)."
    );

    // Threshold boundary: 20.0% is NOT oversized
    assert.equal(
      oversizedVmRule.evaluate({
        resourceId: "vm2",
        resourceName: "healthy-vm",
        resourceType: "EC2",
        skuOrSize: "m6i.large",
        attachedTo: null,
        monthlyCost: 200,
        avgCpuPercent: 20,
      }),
      null
    );

    // Null CPU is NOT oversized
    assert.equal(
      oversizedVmRule.evaluate({
        resourceId: "vm3",
        resourceName: "no-cpu-vm",
        resourceType: "vm",
        skuOrSize: null,
        attachedTo: null,
        monthlyCost: 200,
        avgCpuPercent: null,
      }),
      null
    );
  });

  it("sorts findings descending by estimatedMonthlySavings and applies first-match per resource", () => {
    const { records } = parseCostCsv(SAMPLE_AZURE_CSV);
    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 4);
    assert.equal(findings[0].resourceName, "analytics-worker-01");
    assert.equal(findings[0].estimatedMonthlySavings, 320);
    assert.equal(findings[1].resourceName, "orphan-backup-disk-01");
    assert.equal(findings[1].estimatedMonthlySavings, 170.6);
    assert.equal(findings[2].resourceName, "staging-api-vm");
    assert.equal(findings[2].estimatedMonthlySavings, 155);
    assert.equal(findings[3].resourceName, "legacy-gw-ip");
    assert.equal(findings[3].estimatedMonthlySavings, 4.2);
  });
});

describe("TtlMemoryCache", () => {
  it("caches values for TTL window and reloads after expiration", async () => {
    const cache = new TtlMemoryCache<number>(60_000);
    let calls = 0;

    const first = await cache.getOrCreate("k1", async () => ++calls, 1000);
    assert.equal(first.cacheStatus, "MISS");
    assert.equal(first.value, 1);

    const second = await cache.getOrCreate("k1", async () => ++calls, 30_000);
    assert.equal(second.cacheStatus, "HIT");
    assert.equal(second.value, 1);

    const third = await cache.getOrCreate("k1", async () => ++calls, 62_000);
    assert.equal(third.cacheStatus, "MISS");
    assert.equal(third.value, 2);
  });
});

describe("AiSummaryService & Helpers", () => {
  it("returns null gracefully when AI_API_KEY is missing", async () => {
    const prev = process.env.AI_API_KEY;
    delete process.env.AI_API_KEY;
    try {
      const summary = await summarizeFindings([], 0);
      assert.equal(summary, null);
    } finally {
      if (prev !== undefined) process.env.AI_API_KEY = prev;
    }
  });

  it("resolves Gemini for AIza/AQ. keys (upgrading deprecated 2.5-flash) and Anthropic for sk-ant keys", () => {
    assert.deepEqual(resolveAiProvider("AIzaSyTestKey", "claude-haiku-4-5"), {
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
    });
    assert.deepEqual(resolveAiProvider("AQ.Ab8TestKey", "gemini-2.5-flash"), {
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
    });
    assert.deepEqual(resolveAiProvider("AIzaSyTestKey", "gemini-3.5-flash-lite"), {
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
    });
    assert.deepEqual(resolveAiProvider("sk-ant-test", "claude-haiku-4-5"), {
      provider: "anthropic",
      model: "claude-haiku-4-5",
    });
  });

  it("validates UUID strings properly", () => {
    assert.equal(isValidUuid("00000000-0000-0000-0000-00000000de40"), true);
    assert.equal(isValidUuid("not-a-uuid"), false);
  });
});

describe("CsvUpload decoding & gzip compression", () => {
  it("decodes plain UTF-8 CSV and gzip-compressed multi-MB CSVs", () => {
    const plain = decodeUploadedCsvBytes(Buffer.from(SAMPLE_AZURE_CSV, "utf-8"));
    assert.equal(plain, SAMPLE_AZURE_CSV);

    // Simulate a ~5 MB CSV upload compressed with gzip
    const header =
      "ResourceId,ResourceName,ResourceType,CostInBillingCurrency,ManagedBy,AvgCpuPercent\n";
    const row =
      "/subscriptions/prod/disks/orphan-disk-0001,orphan-disk-0001,Managed Disk,1.00,,\n";
    const largeCsv = header + row.repeat(65_000); // ~5 MB uncompressed
    assert.ok(Buffer.byteLength(largeCsv, "utf-8") > 4_500_000);

    const gz = gzipSync(Buffer.from(largeCsv, "utf-8"));
    assert.ok(gz.byteLength < 100_000); // Well below Vercel 4.5 MB limit

    const decoded = decodeUploadedCsvBytes(gz, "gzip");
    assert.equal(decoded, largeCsv);
  });

  it("rejects gzip payloads that expand beyond 20 MB with 413", () => {
    const oversized = Buffer.alloc(MAX_CSV_BYTES + 1024, "a");
    const gz = gzipSync(oversized);
    assert.throws(
      () => decodeUploadedCsvBytes(gz, "gzip"),
      (err: unknown) => err instanceof CsvUploadError && err.status === 413
    );
  });
});

describe("Password hashing & Session tokens", () => {
  it("hashes and verifies passwords with scrypt and generates sha256 session tokens", async () => {
    const hash = await hashPassword("SuperSecret123!");
    assert.ok(hash.includes(":"));
    assert.equal(await verifyPassword("SuperSecret123!", hash), true);
    assert.equal(await verifyPassword("WrongPassword", hash), false);
    assert.equal(await verifyPassword("SuperSecret123!", "invalid-format"), false);

    const token = generateSessionToken();
    assert.equal(token.length, 64);
    assert.equal(hashSessionToken(token).length, 64);
    assert.notEqual(hashSessionToken(token), token);
  });
});

describe("Mock CSV fixtures & 24h TTL helpers", () => {
  it("scans mock-csv/azure-enterprise-production.csv accurately", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "azure-enterprise-production.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "azure");
    assert.equal(records.length, 10);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 6);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      2508.3
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      904.1
    );
    assert.equal(findings[0].resourceName, "bi-reporting-vm");
    assert.equal(findings[0].estimatedMonthlySavings, 460);
  });

  it("scans mock-csv/aws-cur-production.csv accurately", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "aws-cur-production.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "aws");
    assert.equal(records.length, 9);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 6);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      1893.45
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      853.8
    );
    assert.equal(findings[0].resourceName, "ml-feature-worker-01");
    assert.equal(findings[0].estimatedMonthlySavings, 320);
  });

  it("returns zero findings for mock-csv/azure-clean-optimized.csv", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "azure-clean-optimized.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "azure");
    assert.equal(records.length, 4);
    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 0);
  });

  it("scans mock-csv/aws-ml-gpu-heavy.csv accurately", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "aws-ml-gpu-heavy.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "aws");
    assert.equal(records.length, 8);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 5);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      6682.3
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      2328.65
    );
    assert.equal(findings[0].resourceName, "gpu-train-node-01");
    assert.equal(findings[0].estimatedMonthlySavings, 1250);
  });

  it("scans mock-csv/azure-dev-staging-sprawl.csv with ResourceName fallback", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "azure-dev-staging-sprawl.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "azure");
    assert.equal(records.length, 11);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 9);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      1422.5
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      657.5
    );
    assert.equal(findings[0].resourceName, "staging-worker-vm");
    assert.equal(findings[0].estimatedMonthlySavings, 190);
  });

  it("returns zero findings for mock-csv/aws-clean-optimized.csv", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "aws-clean-optimized.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "aws");
    assert.equal(records.length, 5);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      740.65
    );
    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 0);
  });

  it("handles edge cases in mock-csv/azure-edge-cases-billing.csv", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "azure-edge-cases-billing.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "azure");
    assert.equal(records.length, 5);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 3);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      2144.2
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      724.2
    );
    assert.equal(findings[0].resourceName, "fin-ledger-vm");
    assert.equal(findings[0].estimatedMonthlySavings, 620);
    assert.equal(findings[1].resourceName, "tri-split-disk");
    assert.equal(findings[1].estimatedMonthlySavings, 100);
    assert.equal(findings[2].resourceName, "orphan-edge-pip");
  });

  it("scans mock-csv/aws-startup-saas-mixed.csv accurately", () => {
    const csv = readFileSync(
      path.join(process.cwd(), "mock-csv", "aws-startup-saas-mixed.csv"),
      "utf8"
    );
    const { provider, records } = parseCostCsv(csv);
    assert.equal(provider, "aws");
    assert.equal(records.length, 14);

    const findings = evaluateWasteRules(records);
    assert.equal(findings.length, 8);
    assert.equal(
      roundCurrency(records.reduce((sum, r) => sum + r.monthlyCost, 0)),
      3028.45
    );
    assert.equal(
      roundCurrency(findings.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)),
      993.8
    );
    assert.equal(findings[0].resourceName, "data-etl-spark-01");
    assert.equal(findings[0].estimatedMonthlySavings, 360);
  });

  it("enforces 24h TTL constants and formats remaining TTL cleanly", () => {
    assert.equal(SCAN_RETENTION_HOURS, 24);
    assert.equal(SCAN_TTL_MS, 24 * 60 * 60 * 1000);

    const now = Date.UTC(2026, 11, 7, 12, 0, 0);
    const future = new Date(now + (5 * 60 + 30) * 60_000).toISOString();
    assert.equal(formatRemainingTtlAz(future, now), "5 saat 30 dəq qalıb");

    const expired = new Date(now - 1000).toISOString();
    assert.equal(formatRemainingTtlAz(expired, now), "Müddəti bitib");
  });
});

describe("AiChatService", () => {
  it("sanitizes chat messages, enforces max length/count, and validates final user role", () => {
    const valid = sanitizeChatMessages([
      { role: "user", content: "  Salam\u0000  " },
      { role: "assistant", content: " Buyurun " },
      { role: "user", content: " Ən böyük qənaət? " },
    ]);
    assert.equal(valid.length, 3);
    assert.equal(valid[0].content, "Salam");
    assert.equal(valid[2].content, "Ən böyük qənaət?");

    // Truncates history to MAX_CHAT_MESSAGES
    const longHistory = Array.from({ length: MAX_CHAT_MESSAGES + 4 }, (_, i) => ({
      role: i % 2 === 0 ? ("assistant" as const) : ("user" as const),
      content: `msg-${i}`,
    }));
    // Ensure last element is user
    longHistory.push({ role: "user", content: "last-msg" });
    const capped = sanitizeChatMessages(longHistory);
    assert.equal(capped.length, MAX_CHAT_MESSAGES);
    assert.equal(capped[capped.length - 1].content, "last-msg");

    // Rejects empty array
    assert.throws(
      () => sanitizeChatMessages([]),
      (err: unknown) => err instanceof ChatValidationError && err.status === 400
    );

    // Rejects non-user last message
    assert.throws(
      () =>
        sanitizeChatMessages([
          { role: "user", content: "hello" },
          { role: "assistant", content: "hi" },
        ]),
      (err: unknown) => err instanceof ChatValidationError && err.status === 400
    );

    // Rejects message exceeding MAX_MESSAGE_LENGTH
    assert.throws(
      () =>
        sanitizeChatMessages([
          { role: "user", content: "a".repeat(MAX_MESSAGE_LENGTH + 1) },
        ]),
      (err: unknown) => err instanceof ChatValidationError && err.status === 400
    );
  });

  it("enforces sliding-window rate limits per user key and resets after window", () => {
    const limiter = new SlidingWindowRateLimiter(10_000, 2);
    const t0 = 1_000_000;

    assert.equal(limiter.check("u1", t0).allowed, true);
    assert.equal(limiter.check("u1", t0 + 1000).allowed, true);

    const blocked = limiter.check("u1", t0 + 2000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);

    // Different user is unaffected
    assert.equal(limiter.check("u2", t0 + 2000).allowed, true);

    // Allowed again once window expires
    assert.equal(limiter.check("u1", t0 + 10_500).allowed, true);
  });

  it("builds FinOps system prompt and deterministic fallback replies across categories", async () => {
    const prevKey = process.env.AI_API_KEY;
    delete process.env.AI_API_KEY;

    try {
      const emptyReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Salam" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [],
          focusedScan: null,
        }
      );
      assert.equal(emptyReply.mode, "fallback");
      assert.equal(emptyReply.contextSummary.scanCount, 0);
      assert.ok(emptyReply.reply.includes("Aysel"));

      const sampleScan = {
        id: "11111111-1111-4111-8111-111111111111",
        organizationId: "org-1",
        organizationName: "FinOps Az",
        fileName: "azure-prod.csv",
        provider: "azure" as const,
        createdAt: "2026-12-08T08:00:00.000Z",
        expiresAt: "2026-12-09T08:00:00.000Z",
        totalMonthlyCost: 1200,
        totalMonthlySavings: 425,
        findingCount: 3,
        aiSummary: null,
      };
      const focusedScan = {
        scan: sampleScan,
        findings: [
          {
            id: "f1",
            resourceId: "vm-1",
            resourceName: "analytics-worker-01",
            resourceType: "Virtual Machine",
            category: "OversizedVm" as const,
            reason: "CPU 6%",
            recommendation: "Ölçünü Standard_D4s_v5-ə endirin",
            monthlyCost: 600,
            estimatedMonthlySavings: 300,
          },
          {
            id: "f2",
            resourceId: "disk-1",
            resourceName: "orphan-disk-01",
            resourceType: "Managed Disk",
            category: "UnattachedDisk" as const,
            reason: "Qoşulmayıb",
            recommendation: "Snapshot alıb silin",
            monthlyCost: 120,
            estimatedMonthlySavings: 120,
          },
          {
            id: "f3",
            resourceId: "ip-1",
            resourceName: "idle-pip-01",
            resourceType: "Public IP",
            category: "IdlePublicIp" as const,
            reason: "Boşdur",
            recommendation: "IP-ni sərbəst buraxın",
            monthlyCost: 5,
            estimatedMonthlySavings: 5,
          },
        ],
      };

      const prompt = buildFinOpsSystemPrompt({
        userName: "Aysel",
        activeOrganizationName: "FinOps Az",
        scans: [sampleScan],
        focusedScan,
      });
      assert.ok(prompt.includes("azure-prod.csv"));
      assert.ok(prompt.includes("analytics-worker-01"));
      assert.ok(prompt.includes("$300.00/ay"));

      const topSavingsReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Ən böyük qənaət haradadır?" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [sampleScan],
          focusedScan,
        }
      );
      assert.equal(topSavingsReply.mode, "fallback");
      assert.ok(topSavingsReply.reply.includes("analytics-worker-01"));

      const vmReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Böyük VM-ləri göstər" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [sampleScan],
          focusedScan,
        }
      );
      assert.ok(vmReply.reply.includes("analytics-worker-01"));

      const diskReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Qoşulmamış diskləri yoxla" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [sampleScan],
          focusedScan,
        }
      );
      assert.ok(diskReply.reply.includes("orphan-disk-01"));

      const ipReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Boş Public IP-lər hansılardır?" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [sampleScan],
          focusedScan,
        }
      );
      assert.ok(ipReply.reply.includes("idle-pip-01"));

      const safetyReply = await generateFinOpsChatReply(
        [{ role: "user", content: "Silməzdən əvvəl nəyi yoxlayım?" }],
        {
          userName: "Aysel",
          activeOrganizationName: "FinOps Az",
          scans: [sampleScan],
          focusedScan,
        }
      );
      assert.ok(safetyReply.reply.includes("Snapshot"));
    } finally {
      if (prevKey !== undefined) {
        process.env.AI_API_KEY = prevKey;
      }
    }
  });
});
