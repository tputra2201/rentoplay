import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useBilling, remainingSeconds } from "@/lib/billing-store";
import { useAuth } from "@/lib/auth";
import { deviceNotifyEnabled, sendDeviceNotify } from "@/lib/device-notify";
import { tvBridge, tvConfig, tvIps, tvSchedulePayload } from "@/lib/tv-notify";
import { useStoreInfo } from "@/lib/store-info";
import { tvControlSettings } from "@/lib/tv-control";

// Diurutkan dari batas terkecil: yang pertama cocok = tahap terakhir yang dilewati.
const STAGES = [
  { id: "0", at: 0 },
  { id: "2", at: 120 },
  { id: "10", at: 600 },
];

// Notifikasi yang terlambat lebih dari ini (mis. HP lama tertidur) tidak dikirim.
const MAX_LATE_MS = 10 * 60 * 1000;

function messageFor(stageId: string, left: number) {
  if (stageId === "0") return "Waktu bermain sudah habis. Terima kasih!";
  const mins = Math.max(1, Math.ceil(left / 60));
  return stageId === "2"
    ? `Sisa waktu bermain ${mins} menit. Hubungi kasir untuk tambah waktu.`
    : `Sisa waktu bermain ${mins} menit.`;
}

/**
 * Kirim notifikasi HP saat sisa waktu 10 menit, 2 menit, dan habis.
 * Setiap kali waktu selesai berubah (tambah/kurang waktu), pengingat diulang
 * dari awal. Bila timer sempat tertahan (Chrome di latar belakang), tahap
 * yang terlewat tetap dikirim begitu timer berjalan lagi.
 */
export function DeviceNotifyWatcher() {
  const { stations: allStations, now, businessProfile, storeId } = useBilling();
  const tvOn = businessProfile?.modules?.tvConnect !== false;
  const stations = tvOn ? allStations : [];
  const { session } = useAuth();
  const { store } = useStoreInfo(Boolean(session));
  const mountedAt = useRef(Date.now());
  const track = useRef(new Map<string, { end: number; sent: Set<string> }>());
  const [tvRevision, setTvRevision] = useState(0);
  useEffect(() => {
    const update = () => setTvRevision(value => value + 1);
    const error = (event: Event) => toast.error((event as CustomEvent<{ error: string }>).detail.error);
    window.addEventListener("rentoplay:tv-settings-updated", update);
    window.addEventListener("rentoplay:tv-error", error);
    return () => { window.removeEventListener("rentoplay:tv-settings-updated", update); window.removeEventListener("rentoplay:tv-error", error); };
  }, []);

  // Jadwal alarm Android ke TV: diperbarui hanya saat waktu selesai berubah.
  const tvPlan = useRef(new Map<string, string>());
  const nativeTargets = useRef("");
  useEffect(() => {
    const bridge = tvBridge();
    if (!bridge) return;
    const active = session && (!window.RenToPlayDesktop || store?.id === storeId);
    const ips = active ? tvIps() : {};
    const cfg = tvConfig();
    const cfgSig = JSON.stringify(cfg) + (store?.logo_url ?? "");
    const targetDocument = JSON.stringify({ scope: active ? store?.id ?? "" : "", targets: active && store ? stations.filter(st => ips[st.id]).map(st => ({ id: st.id, ip: ips[st.id], ...tvControlSettings(st.id) })) : [] });
    if (nativeTargets.current !== targetDocument) { bridge.setTargets?.(targetDocument); nativeTargets.current = targetDocument; }
    const want = new Map<string, string>();
    for (const station of stations) {
      const s = station.session;
      const ip = ips[station.id];
      if (!s || !ip || s.mode === "open" || s.pausedAt) continue;
      const end = now + remainingSeconds(s, now) * 1000;
      const key = `${window.RenToPlayDesktop ? `${store?.id ?? ""}:` : ""}${station.id}:${s.startAt}`;
      const sig = `${ip}|${end}|${cfgSig}${JSON.stringify(tvControlSettings(station.id))}`;
      want.set(key, sig);
      const prev = tvPlan.current.get(key);
      const prevEnd = prev ? Number(prev.split("|")[1]) : NaN;
      const prevCfg = prev ? prev.split("|").slice(2).join("|") : "";
      if (prev?.split("|")[0] !== ip || Math.abs(prevEnd - end) > 5_000 || prevCfg !== sig.split("|").slice(2).join("|")) {
        if (bridge.scheduleJson) {
          bridge.scheduleJson(
            key,
            ip,
            tvSchedulePayload(cfg, station.name, end, store?.logo_url ?? "", store?.store_name ?? ""),
          );
        } else bridge.schedule(key, ip, station.name, end);
        tvPlan.current.set(key, sig);
      }
    }
    for (const key of [...tvPlan.current.keys()]) {
      if (!want.has(key)) {
        bridge.cancel(key);
        // Sesi diakhiri kasir: lepas layar penuh di TV.
        const ip = tvPlan.current.get(key)?.split("|")[0];
        if (ip && (!window.RenToPlayDesktop || (active && key.startsWith(`${store?.id}:`)))) bridge.dismiss?.(ip);
        tvPlan.current.delete(key);
      }
    }
  }, [stations, now, session, store, storeId, tvRevision]);

  useEffect(() => {
    if (!session || !deviceNotifyEnabled()) return;
    const seen = new Set<string>();
    for (const station of stations) {
      const s = station.session;
      if (!s || s.mode === "open" || s.pausedAt) continue;
      const left = remainingSeconds(s, now);
      const end = now + left * 1000;
      const sessionKey = `${station.id}:${s.startAt}`;
      seen.add(sessionKey);

      let entry = track.current.get(sessionKey);
      if (!entry || Math.abs(entry.end - end) > 30_000) {
        // Sesi baru atau waktu selesai berubah: mulai ulang pengingat.
        entry = { end, sent: new Set() };
        track.current.set(sessionKey, entry);
      }

      const stage = STAGES.find((st) => left <= st.at);
      if (!stage || entry.sent.has(stage.id)) continue;
      const crossedAt = end - stage.at * 1000;
      // Jangan kirim tahap yang sudah lewat sebelum aplikasi dibuka.
      if (crossedAt < mountedAt.current - 60_000 || now - crossedAt > MAX_LATE_MS) {
        entry.sent.add(stage.id);
        continue;
      }
      // Tahap yang lebih awal tidak perlu dikirim lagi.
      for (const st of STAGES) if (st.at >= stage.at) entry.sent.add(st.id);
      void sendDeviceNotify(
        `RenToPlay - ${station.name}`,
        messageFor(stage.id, left),
        `${sessionKey}:${Math.round(end / 1000)}:${stage.id}`,
      );
    }
    for (const key of track.current.keys()) if (!seen.has(key)) track.current.delete(key);
  }, [stations, now, session]);

  return null;
}
