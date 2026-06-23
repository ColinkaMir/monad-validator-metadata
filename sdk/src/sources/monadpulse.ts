// MonadPulse observed source (contributed by ShadowOfTime1 / MonadPulse): provider/asn/
// region derived from operator-signed peer IPs, observed-only (declared overrides are
// excluded and the IP itself is not published), in the same ObservedInfra shape.
// Feeds: https://monadpulse.xyz/observed/observed_testnet.json (mainnet: observed_mainnet.json)
//
// A second vantage beside ProofLineSource so an ObservedRegistry cross-confirms rather
// than trusting one map. Where the two overlap they already agree (asn/region).
import type { ObservedSource, ObservedInfra } from "../observed.js";

const DEFAULT_URL = "https://monadpulse.xyz/observed/observed_testnet.json";

export interface MonadPulseSourceOptions {
  url?: string;
  cacheTtlMs?: number;
  fetchImpl?: typeof fetch;
}

export class MonadPulseSource implements ObservedSource {
  readonly id = "monadpulse";
  readonly coverage = "active-set" as const;

  private readonly url: string;
  private readonly cacheTtlMs: number;
  private readonly fetchImpl: typeof fetch;
  private cache: { at: number; data: ObservedInfra[] } | null = null;

  constructor(opts: MonadPulseSourceOptions = {}) {
    this.url = opts.url ?? DEFAULT_URL;
    this.cacheTtlMs = opts.cacheTtlMs ?? 60_000;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  async getAll(): Promise<ObservedInfra[]> {
    const now = Date.now();
    if (this.cache && now - this.cache.at < this.cacheTtlMs) return this.cache.data;
    const res = await this.fetchImpl(this.url);
    if (!res.ok) throw new Error(`MonadPulse feed ${res.status} from ${this.url}`);
    const feed = (await res.json()) as { validators?: ObservedInfra[] };
    const data = Array.isArray(feed.validators) ? feed.validators : [];
    this.cache = { at: now, data };
    return data;
  }

  async get(validatorId: number): Promise<ObservedInfra | null> {
    const all = await this.getAll();
    return all.find((v) => v.validatorId === validatorId) ?? null;
  }
}
