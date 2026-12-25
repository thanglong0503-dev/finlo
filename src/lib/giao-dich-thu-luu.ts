"use client";

import { useSyncExternalStore } from "react";
import { capGiaoDich, REST } from "@/lib/binance";
import { docTaiKhoan, taoTaiKhoan, xetNen, type NenDo, type TaiKhoan } from "@/lib/giao-dich-thu";

// Tài khoản tiền ảo chỉ lưu trong trình duyệt của người dùng, không gửi lên máy chủ
const KHOA = "finlo-giao-dich-thu";
const SU_KIEN = "finlo-giao-dich-thu";
export const VON_DAU = 10_000;
const GOC: TaiKhoan = taoTaiKhoan(VON_DAU, 0);

let chuoiTruoc: string | null = null;
let tkTruoc: TaiKhoan = GOC;

export function docTk(): TaiKhoan {
  let chuoi: string | null = null;
  try {
    chuoi = localStorage.getItem(KHOA);
  } catch {
    return tkTruoc;
  }
  if (chuoi !== chuoiTruoc) {
    chuoiTruoc = chuoi;
    try {
      tkTruoc = (chuoi && docTaiKhoan(JSON.parse(chuoi))) || GOC;
    } catch {
      tkTruoc = GOC;
    }
  }
  return tkTruoc;
}

function dangKy(goiLai: () => void) {
  window.addEventListener(SU_KIEN, goiLai);
  window.addEventListener("storage", goiLai);
  return () => {
    window.removeEventListener(SU_KIEN, goiLai);
    window.removeEventListener("storage", goiLai);
  };
}

export const useTaiKhoan = () => useSyncExternalStore(dangKy, docTk, () => GOC);

// Luôn đọc bản mới nhất rồi mới sửa, để mở hai tab cùng lúc không ghi đè nhau
export function suaTk(doi: (tk: TaiKhoan, nay: number) => TaiKhoan) {
  const cu = docTk();
  const moi = doi(cu, Date.now());
  if (moi === cu) return;
  const chuoi = JSON.stringify(moi);
  try {
    localStorage.setItem(KHOA, chuoi);
    chuoiTruoc = chuoi;
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn dùng được tới khi đóng trang
  }
  tkTruoc = moi;
  window.dispatchEvent(new Event(SU_KIEN));
}

export const dangCoLenh = (tk: TaiKhoan) => [...new Set([...tk.viThe, ...tk.cho].map((x) => x.ma))];

const PHUT = 60_000;
const GIO = 3600_000;

// Nến từ lúc `tu` tới `den`, chỉ lấy nến mở sau `tu`: từng giây cho tới đầu phút, từng phút trong 8 ngày, xa hơn thì từng giờ
async function taiNen(ma: string, tu: number, den: number): Promise<NenDo[]> {
  const dauPhut = Math.ceil(tu / PHUT) * PHUT;
  const doiGio = den - tu > 8 * 24 * GIO ? Math.ceil((tu + 8 * 24 * GIO) / GIO) * GIO : den;
  const kq: NenDo[] = [];
  for (const [khung, a, b] of [["1s", tu + 1, Math.min(dauPhut - 1, den)], ["1m", dauPhut, Math.min(doiGio - 1, den)], ["1h", doiGio, den]] as const) {
    let bat: number = a;
    while (bat < b) {
      const r = await fetch(`${REST}/klines?symbol=${capGiaoDich(ma)}&interval=${khung}&startTime=${bat}&endTime=${b}&limit=1000`);
      if (!r.ok) throw new Error(String(r.status));
      const ds = (await r.json()) as [number, string, string, string][];
      kq.push(...ds.map((x) => ({ luc: x[0], mo: Number(x[1]), cao: Number(x[2]), thap: Number(x[3]) })));
      if (ds.length < 1000) break;
      bat = ds[ds.length - 1][0] + 1;
    }
  }
  return kq;
}

// Khớp bù những gì đáng lẽ đã xảy ra lúc trang đóng hoặc mất mạng. Trả về số lệnh đã đóng trong lúc đó.
export async function doBu(): Promise<number> {
  const tk = docTk();
  const ds = dangCoLenh(tk);
  const nay = Date.now();
  if (!ds.length || nay - tk.xet < 1500) return 0;
  const nen = await Promise.all(ds.map((ma) => taiNen(ma, tk.xet, nay)));
  let them = 0;
  suaTk((t) => {
    // Tab khác đã dò rồi, hoặc vừa có lệnh mới, thì để lần sau
    if (t.xet !== tk.xet) return t;
    const moi = ds.reduce((s, ma, i) => xetNen(s, ma, nen[i]), t);
    them = t.viThe.length + t.cho.length - moi.viThe.length - moi.cho.length;
    return { ...moi, xet: nay };
  });
  return them;
}
