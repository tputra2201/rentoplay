import { expect, test } from 'bun:test';
import { operationalSnapshot, operationalReceiptFloor, shouldRecordLog } from '../src/lib/operational-cache';
import { captureIntent } from '../src/lib/sync-intent';
const state = (extra = {}) => ({ storeId: 'a', cacheCursor: '2026-12-26T00:00:00Z', stations: [], shifts: [], history: [], logEntries: [], cardBackups: [], cashEntries: [{ id: 'cash', amount: 44000 }], ...extra });

test('working cache keeps latest 300 receipts and latest 200 logs, not array tail', () => {
  const source = state({ history: Array.from({ length: 1000 }, (_, i) => ({ id: `h${i}`, endAt: i })), logEntries: Array.from({ length: 1000 }, (_, i) => ({ id: `l${i}`, at: i })) });
  const cached = operationalSnapshot(source);
  expect(cached.history).toHaveLength(300);
  expect(cached.history[0].id).toBe('h700');
  expect(cached.logEntries).toHaveLength(200);
  expect(cached.logEntries[0].id).toBe('l999');
  expect(source.history).toHaveLength(1000);
  expect(cached.cacheCursor).toBe(source.cacheCursor);
  expect(cached.cashEntries).toBe(source.cashEntries);
});
test('active session receipt and all open-shift receipts survive beyond the limit', () => {
  const source = state({ stations: [{ session: { historyId: 'owned', startAt: 20 } }], shifts: [{ openedAt: 10 }], history: [{ id: 'owned', endAt: 1 }, { id: 'paid-later', endAt: 2, paidAt: 11 }, ...Array.from({ length: 500 }, (_, i) => ({ id: `h${i}`, endAt: i + 10 }))] });
  expect(operationalReceiptFloor(source)).toBe(10);
  expect(operationalSnapshot(source).history).toHaveLength(502);
});
test('cache pruning never creates a central deletion or modifies closed shift snapshot', () => {
  const source = state({ shifts: [{ closedAt: 5, openedAt: 1, snapshot: { cash: 44000 } }], history: Array.from({ length: 1000 }, (_, i) => ({ id: `h${i}`, endAt: i })), logEntries: Array.from({ length: 1000 }, (_, i) => ({ id: `l${i}`, at: i })) });
  const cached = operationalSnapshot(source);
  expect(captureIntent(source, cached)).toEqual([]);
  expect(cached.shifts[0].snapshot).toEqual({ cash: 44000 });
});
test('login/logout are skipped but cashier transaction logs remain', () => {
  expect(shouldRecordLog('Masuk aplikasi')).toBe(false);
  expect(shouldRecordLog('Keluar aplikasi')).toBe(false);
  expect(shouldRecordLog('Akhiri sesi')).toBe(true);
  expect(shouldRecordLog('Cash Close Out')).toBe(true);
});
test('open cafe bills keep receipts from their opening time even when shift is newer', () => {
  const source = state({ cafeTables: [{ openedAt: 5 }], shifts: [{ openedAt: 400 }], history: Array.from({ length: 500 }, (_, i) => ({ id: `h${i}`, endAt: i })) });
  expect(operationalReceiptFloor(source)).toBe(5);
  expect(operationalSnapshot(source).history).toHaveLength(495);
});
