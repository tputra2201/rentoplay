import type { BillingSnapshot } from './billing-store';

export const RECENT_RECEIPTS = 300;
export const RECENT_LOGS = 200;

/** Active shifts and sessions must never lose the receipts needed for billing. */
export function operationalReceiptFloor(state: Pick<BillingSnapshot, 'shifts' | 'stations'> & Partial<Pick<BillingSnapshot, 'cafeTables'>>): number {
  const starts = [
    ...state.shifts.filter(s => !s.closedAt).map(s => s.openedAt),
    ...state.stations.flatMap(s => s.session ? [s.session.startAt] : []),
    ...(state.cafeTables ?? []).flatMap(t => t.openedAt ? [t.openedAt] : []),
  ].filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  return starts.length ? Math.min(...starts) : Date.now();
}

/** Cache eviction is a read-only operation, never a deletion intent. */
export function operationalSnapshot<T extends BillingSnapshot>(state: T): T {
  const floor = operationalReceiptFloor(state);
  const owned = new Set(state.stations.flatMap(s => s.session?.historyId ? [s.session.historyId] : []));
  const recent = new Set([...state.history].sort((a, b) => b.endAt - a.endAt).slice(0, RECENT_RECEIPTS).map(h => h.id));
  return {
    ...state,
    history: state.history.filter(h => recent.has(h.id) || owned.has(h.id) || h.ongoing || h.endAt >= floor || (h.paidAt ?? 0) >= floor),
    logEntries: [...state.logEntries].sort((a, b) => b.at - a.at).slice(0, RECENT_LOGS),
  };
}

export function shouldRecordLog(action: string): boolean {
  return action !== 'Masuk aplikasi' && action !== 'Keluar aplikasi';
}