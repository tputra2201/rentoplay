/**
 * Urutkan entri riwayat kartu dari yang paling baru (tanggal & waktu terkecil di bawah).
 * Array aslinya tidak diubah.
 */
export function newestCardEntriesFirst<T extends { createdAt: number }>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((a, b) => b.createdAt - a.createdAt);
}
