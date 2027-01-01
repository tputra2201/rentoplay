import { rangeBounds, type ReportRange } from './report-range';
import type { BillingSnapshot } from './billing-store';

/** Operational audits must not discard an already loaded report period. */
export function retainReportArchive<T extends Pick<BillingSnapshot, 'history' | 'logEntries'>>(baseline: T, previous: T): T {
  return { ...baseline, history: previous.history, logEntries: previous.logEntries };
}

export function reportArchiveWindow(range: ReportRange) {
  const { start, end } = rangeBounds(range);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error('Pilih periode laporan yang valid.');
  }
  return { start, end, key: `${start}:${end}` };
}

/** A short Data API page is not EOF: its configured cap may be below 1000. */
export async function readReportPages<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  current: () => boolean,
): Promise<T[] | null> {
  const rows: T[] = [];
  while (current()) {
    const result = await read(rows.length, rows.length + 999);
    if (result.error) throw new Error(result.error.message);
    if (!current()) return null;
    if (!result.data?.length) return rows;
    rows.push(...result.data);
  }
  return null;
}