export function canViewStoreModules(role: string | null | undefined): boolean {
  return role === "installer" || role === "manager" || role === "admin";
}

export function canEditStoreModules(role: string | null | undefined): boolean {
  return role === "installer";
}

/** Keep operational profile edits available without letting store managers self-enable modules. */
export function businessProfilePatchForRole<T extends { modules?: unknown }>(
  patch: T,
  role: string | null | undefined,
): T {
  if (canEditStoreModules(role) || patch.modules === undefined) return patch;
  const allowed = { ...patch };
  delete allowed.modules;
  return allowed;
}
