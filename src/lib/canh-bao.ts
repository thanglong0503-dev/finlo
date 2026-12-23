"use client";

import { useSyncExternalStore } from "react";

// Báo giá: các mức giá người dùng đặt. Chỉ lưu trong localStorage; trình duyệt tự so giá, máy chủ không giữ gì.

export type LoaiBao = "ck" | "ts" | "vang";
// muc và giaBao theo đơn vị gốc của từng loại: đồng (cổ phiếu), USD (tiền số, vàng thế giới), đồng/lượng (vàng miếng SJC)
export type MucBao = { id: string; loai: LoaiBao; ma: string; huong: "len" | "xuong"; muc: number; tao: number; bao?: { luc: number; gia: number } };

export const VANG_BAO = [
  { ma: "SJC", ten: "Vàng miếng SJC (tiệm bán ra)", donVi: "triệu đồng/lượng" },
  { ma: "THE-GIOI", ten: "Vàng thế giới", donVi: "USD/oz" },
];

export const TOI_DA_BAO = 40;

const KHOA = "finlo-canh-bao";
const SU_KIEN = "finlo-canh-bao";
const RONG: MucBao[] = [];

let chuoiTruoc: string | null = null;
let mangTruoc: MucBao[] = RONG;

export function locHopLe(x: unknown): MucBao[] {
  if (!Array.isArray(x)) return RONG;
  return x.flatMap((d: Partial<MucBao> | null) => {
    if (!d || typeof d.id !== "string" || typeof d.ma !== "string" || !/^[A-Z0-9-]{1,12}$/.test(d.ma)) return [];
    if (d.loai !== "ck" && d.loai !== "ts" && d.loai !== "vang") return [];
    if (d.huong !== "len" && d.huong !== "xuong") return [];
    if (typeof d.muc !== "number" || !(d.muc > 0)) return [];
    const bao = d.bao && typeof d.bao.luc === "number" && typeof d.bao.gia === "number" ? { luc: d.bao.luc, gia: d.bao.gia } : undefined;
    return [{ id: d.id.slice(0, 40), loai: d.loai, ma: d.ma, huong: d.huong, muc: d.muc, tao: typeof d.tao === "number" ? d.tao : 0, ...(bao ? { bao } : {}) }];
  }).slice(0, TOI_DA_BAO);
}

export function docBao(): MucBao[] {
  let chuoi: string | null = null;
  try {
    chuoi = localStorage.getItem(KHOA);
  } catch {
    return RONG;
  }
  if (chuoi !== chuoiTruoc) {
    chuoiTruoc = chuoi;
    try {
      mangTruoc = chuoi ? locHopLe(JSON.parse(chuoi)) : RONG;
    } catch {
      mangTruoc = RONG;
    }
  }
  return mangTruoc;
}

function dangKy(goiLai: () => void) {
  window.addEventListener(SU_KIEN, goiLai);
  window.addEventListener("storage", goiLai);
  return () => {
    window.removeEventListener(SU_KIEN, goiLai);
    window.removeEventListener("storage", goiLai);
  };
}

export const useBao = (): MucBao[] => useSyncExternalStore(dangKy, docBao, () => RONG);

// Trả về false khi trình duyệt không cho lưu (chế độ riêng tư, hết dung lượng)
export function ghiBao(ds: MucBao[]) {
  try {
    localStorage.setItem(KHOA, JSON.stringify(ds));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(SU_KIEN));
  return true;
}

export const khoaGia = (b: Pick<MucBao, "loai" | "ma">) => `${b.loai}:${b.ma}`;

const so = (x: number, le: number) => x.toLocaleString("vi-VN", { maximumFractionDigits: le });
export function chuGia(b: Pick<MucBao, "loai" | "ma">, gia: number) {
  if (b.loai === "ck") return so(gia / 1000, 2);
  if (b.loai === "vang" && b.ma === "SJC") return `${so(gia / 1e6, 2)} triệu`;
  return `$${so(gia, gia >= 100 ? 2 : gia >= 1 ? 4 : 8)}`;
}
export const tenBao = (b: Pick<MucBao, "loai" | "ma">) => (b.loai === "vang" ? (b.ma === "SJC" ? "Vàng miếng SJC" : "Vàng thế giới") : b.ma);
export const linkBao = (b: Pick<MucBao, "loai" | "ma">) => (b.loai === "ck" ? `/co-phieu/${b.ma}` : b.loai === "ts" ? `/tai-san-so/${b.ma}` : "/kim-loai-quy");

// Lấy giá hiện tại của các mã đang đặt. Tiền số trình duyệt hỏi thẳng Binance; cổ phiếu và vàng hỏi Finlo, chỉ gửi tên mã.
export async function layGiaBao(ds: Pick<MucBao, "loai" | "ma">[]): Promise<Map<string, number>> {
  const kq = new Map<string, number>();
  const ck = [...new Set(ds.filter((d) => d.loai === "ck").map((d) => d.ma))];
  const ts = [...new Set(ds.filter((d) => d.loai === "ts").map((d) => d.ma))];
  const vang = ds.some((d) => d.loai === "vang");
  await Promise.all([
    (async () => {
      if (!ck.length && !vang) return;
      const r = await fetch(`/api/gia-ma?ma=${ck.join(",")}${vang ? "&vang=1" : ""}`);
      if (!r.ok) return;
      const x = (await r.json()) as { gia: Record<string, number>; vang?: Record<string, number> };
      for (const [ma, g] of Object.entries(x.gia)) kq.set(`ck:${ma}`, g);
      for (const [ma, g] of Object.entries(x.vang ?? {})) kq.set(`vang:${ma}`, g);
    })().catch(() => {}),
    // Mỗi mã một câu hỏi: gộp chung thì một mã sai làm hỏng cả lượt
    ...ts.map(async (ma) => {
      const r = await fetch(`https://data-api.binance.vision/api/v3/ticker/price?symbol=${encodeURIComponent(`${ma}USDT`)}`);
      if (!r.ok) return;
      const g = Number(((await r.json()) as { price: string }).price);
      if (g > 0) kq.set(`ts:${ma}`, g);
    }).map((p) => p.catch(() => {})),
  ]);
  return kq;
}

// ---- Thông báo của trình duyệt ----

export type QuyenBao = "granted" | "denied" | "default" | "khong-ho-tro";
export const quyenBao = (): QuyenBao => (typeof Notification === "undefined" || !("serviceWorker" in navigator) ? "khong-ho-tro" : Notification.permission);

export async function xinQuyen(): Promise<QuyenBao> {
  if (quyenBao() === "khong-ho-tro") return "khong-ho-tro";
  const q = await Notification.requestPermission();
  if (q === "granted") await navigator.serviceWorker.register("/sw.js").catch(() => null);
  return q;
}

// Android chỉ cho hiện thông báo qua service worker, nên mọi máy đều đi đường này. tag trùng thì chỉ hiện một thông báo.
export async function hienThongBao(tieuDe: string, noiDung: string, link: string, tag: string) {
  if (quyenBao() !== "granted") return false;
  try {
    const dk = (await navigator.serviceWorker.getRegistration("/sw.js")) ?? (await navigator.serviceWorker.register("/sw.js"));
    if (!dk.active) await navigator.serviceWorker.ready;
    await dk.showNotification(tieuDe, { body: noiDung, icon: "/app/finlo-192.png", badge: "/app/finlo-192.png", tag, data: { link } });
    return true;
  } catch {
    return false;
  }
}
