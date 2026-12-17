/** Shared defaults for local loading, Cloud sync, and Control Centre writes. */
export type BusinessProfile = {
  modules: {
    cafe: boolean;
    booking: boolean;
    playingCard: boolean;
    rental: boolean;
    finance: boolean;
    tvConnect: boolean;
  };
  salesLabels: { rental: string; fnb: string; addon: string };
  unitLabel: string;
};

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  modules: { cafe: true, booking: true, playingCard: true, rental: true, finance: true, tvConnect: true },
  salesLabels: { rental: "RENTAL", fnb: "F&B", addon: "ADDITIONAL RENTAL" },
  unitLabel: "TV",
};

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function businessUnitLabel(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "TV";
}

/** Missing fields use defaults; explicit disabled modules remain disabled. */
export function normalizeBusinessProfile(value: unknown): BusinessProfile {
  const profile = object(value);
  const modules = object(profile['modules']);
  const labels = object(profile['salesLabels']);
  const next = {
    modules: { ...DEFAULT_BUSINESS_PROFILE.modules },
    salesLabels: { ...DEFAULT_BUSINESS_PROFILE.salesLabels },
    unitLabel: businessUnitLabel(profile['unitLabel']),
  };
  for (const key of Object.keys(next.modules) as (keyof BusinessProfile['modules'])[]) {
    const flag = modules[key];
    if (typeof flag === "boolean") next.modules[key] = flag;
  }
  for (const key of Object.keys(next.salesLabels) as (keyof BusinessProfile['salesLabels'])[]) {
    const label = labels[key];
    if (typeof label === "string") next.salesLabels[key] = label;
  }
  return next;
}