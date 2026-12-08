export type FindingCategory =
  | "UnattachedDisk"
  | "IdlePublicIp"
  | "OversizedVm";

export type CloudProvider = "azure" | "aws";

export const SCAN_RETENTION_HOURS = 24;
export const SCAN_TTL_MS = SCAN_RETENTION_HOURS * 60 * 60 * 1000;

export type OrganizationRole = "owner" | "member";

export interface UserDocument {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface SessionDocument {
  id: string;
  tokenHash: string;
  userId: string;
  activeOrganizationId: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface OrganizationMember {
  email: string;
  userId: string | null;
  role: OrganizationRole;
  addedByUserId: string;
  addedAt: Date;
}

export interface OrganizationMemberDto {
  email: string;
  userId: string | null;
  role: OrganizationRole;
  status: "active" | "pending";
  addedAt: string;
}

export interface OrganizationDocument {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  members: OrganizationMember[];
  createdAt: Date;
}

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  role: OrganizationRole;
  memberCount: number;
  members: OrganizationMemberDto[];
  createdAt: string;
}

export interface AuthContextDto {
  user: UserDto;
  organizations: OrganizationDto[];
  activeOrganizationId: string | null;
}

export interface FindingDto {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: string;
  category: FindingCategory;
  reason: string;
  recommendation: string;
  monthlyCost: number;
  estimatedMonthlySavings: number;
}

export interface ScanSummaryDto {
  id: string;
  organizationId: string;
  organizationName: string;
  fileName: string;
  provider: CloudProvider;
  createdAt: string;
  expiresAt: string;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  findingCount: number;
  aiSummary: string | null;
}

export interface ScanDetailDto {
  scan: ScanSummaryDto;
  findings: FindingDto[];
}

/** Normalized representation of a single aggregated CSV resource record (Azure & AWS). */
export interface CostRecord {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  skuOrSize: string | null;
  attachedTo: string | null;
  monthlyCost: number;
  avgCpuPercent: number | null;
}

export interface ScanDocument {
  id: string;
  userId: string;
  organizationId: string;
  organizationName: string;
  fileName: string;
  provider: CloudProvider;
  createdAt: Date;
  expiresAt: Date;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  aiSummary: string | null;
  findings: FindingDto[];
}

export interface WasteRule {
  /** Returns a FindingDto when the rule triggers, or null otherwise. */
  evaluate(record: CostRecord): FindingDto | null;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

export function sanitizeUser(doc: UserDocument): UserDto {
  return {
    id: doc.id,
    email: doc.email,
    name: doc.name,
    createdAt: toIsoString(doc.createdAt),
  };
}

export function toOrganizationDto(
  doc: OrganizationDocument,
  currentUserId: string,
  currentEmail: string
): OrganizationDto {
  const normalizedEmail = currentEmail.trim().toLowerCase();
  const currentMember = doc.members.find(
    (m) =>
      m.userId === currentUserId ||
      m.email.trim().toLowerCase() === normalizedEmail
  );
  const role: OrganizationRole =
    doc.ownerId === currentUserId
      ? "owner"
      : currentMember?.role ?? "member";

  return {
    id: doc.id,
    name: doc.name,
    slug: doc.slug,
    ownerId: doc.ownerId,
    role,
    memberCount: doc.members.length,
    members: doc.members.map((m) => ({
      email: m.email,
      userId: m.userId ?? null,
      role: m.role,
      status: m.userId ? "active" : "pending",
      addedAt: toIsoString(m.addedAt),
    })),
    createdAt: toIsoString(doc.createdAt),
  };
}

export function toScanSummary(doc: ScanDocument): ScanSummaryDto {
  const created = doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt);
  const expires =
    doc.expiresAt instanceof Date
      ? doc.expiresAt
      : doc.expiresAt
        ? new Date(doc.expiresAt)
        : new Date(created.getTime() + SCAN_TTL_MS);

  return {
    id: doc.id,
    organizationId: doc.organizationId,
    organizationName: doc.organizationName,
    fileName: doc.fileName,
    provider: doc.provider,
    createdAt: created.toISOString(),
    expiresAt: expires.toISOString(),
    totalMonthlyCost: roundCurrency(doc.totalMonthlyCost),
    totalMonthlySavings: roundCurrency(doc.totalMonthlySavings),
    findingCount: doc.findings.length,
    aiSummary: doc.aiSummary ?? null,
  };
}

export function toScanDetail(
  doc: ScanDocument,
  findingsOverride?: FindingDto[]
): ScanDetailDto {
  return {
    scan: toScanSummary(doc),
    findings: findingsOverride ?? doc.findings,
  };
}

export type ChatRole = "user" | "assistant";

export interface ChatMessageDto {
  role: ChatRole;
  content: string;
}

export interface ChatRequestDto {
  messages: ChatMessageDto[];
  scanId?: string | null;
  organizationId?: string | null;
}

export interface ChatContextSummaryDto {
  scanCount: number;
  totalMonthlySavings: number;
  focusedScanFileName: string | null;
}

export interface ChatResponseDto {
  reply: string;
  mode: "ai" | "fallback";
  provider?: "gemini" | "anthropic";
  model?: string;
  contextSummary: ChatContextSummaryDto;
}
