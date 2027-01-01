import { expect, test } from 'bun:test';
import { readReportPages, reportArchiveWindow, retainReportArchive } from '../src/lib/report-archive';

test('today uses the store business hours, not the entire archive', () => {
  const window = reportArchiveWindow({ mode: 'day', from: '2027-01-01', to: '2027-01-01', hours: { openHour: 10, closeHour: 2 } });
  expect(window.start).toBe(new Date(2027, 0, 1, 10).getTime());
  expect(window.end).toBe(new Date(2027, 0, 2, 2).getTime());
});
test('month selection loads only that month and cache keys include store hours', () => {
  const range = { mode: 'month', from: '2026-12', to: '2026-12', hours: { openHour: 10, closeHour: 2 } };
  const window = reportArchiveWindow(range);
  expect(window.start).toBe(new Date(2026, 11, 1, 10).getTime());
  expect(window.end).toBe(new Date(2027, 0, 1, 2).getTime());
  expect(window.key).not.toBe(reportArchiveWindow({ ...range, hours: { openHour: 9, closeHour: 2 } }).key);
});
test('short capped pages continue until empty, without skipping receipts', async () => {
  const source = Array.from({ length: 245 }, (_, id) => ({ id }));
  const offsets = [];
  const rows = await readReportPages(async from => {
    offsets.push(from);
    return { data: source.slice(from, from + 100), error: null };
  }, () => true);
  expect(rows).toEqual(source);
  expect(offsets).toEqual([0, 100, 200, 245]);
});
test('a changed period or store discards an in-flight response', async () => {
  let current = true;
  const result = await readReportPages(async () => {
    current = false;
    return { data: [{ id: 'old-store' }], error: null };
  }, () => current);
  expect(result).toBeNull();
});
test('a failed page never reports a partial archive as complete', async () => {
  await expect(readReportPages(async from => from === 0
    ? { data: [1], error: null }
    : { data: null, error: { message: 'offline' } }, () => true)).rejects.toThrow('offline');
});
test('operational audit keeps loaded history and logs while replacing core data', () => {
  const previous = { history: [{ id: 'old' }], logEntries: [{ id: 'log' }], stations: ['previous'] };
  const next = retainReportArchive({ history: [], logEntries: [], stations: ['current'] }, previous);
  expect(next.history).toBe(previous.history);
  expect(next.logEntries).toBe(previous.logEntries);
  expect(next.stations).toEqual(['current']);
});