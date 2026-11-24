import type { FindingDto } from "../core/types";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export type CacheStatus = "HIT" | "MISS";

export class TtlMemoryCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;

  constructor(ttlMs = 60_000) {
    this.ttlMs = ttlMs;
  }

  async getOrCreate(
    key: string,
    loader: () => Promise<T>,
    now = Date.now()
  ): Promise<{ value: T; cacheStatus: CacheStatus }> {
    const existing = this.store.get(key);
    if (existing && existing.expiresAt > now) {
      return { value: existing.value, cacheStatus: "HIT" };
    }

    const value = await loader();
    this.store.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });
    return { value, cacheStatus: "MISS" };
  }

  invalidate(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

declare global {
  var __overcastFindingsCache: TtlMemoryCache<FindingDto[] | null> | undefined;
}

export function getFindingsCache(): TtlMemoryCache<FindingDto[] | null> {
  if (!globalThis.__overcastFindingsCache) {
    globalThis.__overcastFindingsCache = new TtlMemoryCache<FindingDto[] | null>(
      60_000
    );
  }
  return globalThis.__overcastFindingsCache;
}
