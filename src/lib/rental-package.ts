type PackageOption = {
  id: string;
  name: string;
  durationMin: number;
  price: number;
  active: boolean;
};

/** Only an active, unchanged package selection supplies a price snapshot. */
export function rentalPackageSnapshot(packages: PackageOption[], packageId: string | undefined, durationMin: number) {
  const item = packages.find((row) => row.id === packageId && row.active && row.durationMin === durationMin);
  // Existing/default packages use zero to mean no special price.
  if (!item || !Number.isFinite(item.price) || item.price <= 0 || item.durationMin <= 0) return {};
  return { packageId: item.id, packageName: item.name, packagePrice: item.price, packageDurationMin: item.durationMin };
}

/** Additional paid minutes use the console rate; bonus minutes never enter here. */
export function packageRentalTotal(session: {
  mode: string;
  rate: number;
  packagePrice?: number;
  packageDurationMin?: number;
}, billedMinutes: number) {
  if (session.mode === "prepaid" && typeof session.packagePrice === "number" && Number.isFinite(session.packagePrice) && session.packagePrice > 0 &&
      typeof session.packageDurationMin === "number" && Number.isFinite(session.packageDurationMin) && session.packageDurationMin > 0) {
    return session.packagePrice + session.rate * Math.max(0, billedMinutes - session.packageDurationMin) / 60;
  }
  return session.rate * billedMinutes / 60;
}