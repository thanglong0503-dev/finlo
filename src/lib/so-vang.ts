"use client";

import { useSyncExternalStore } from "react";

// Sổ vàng cá nhân: các lần mua vàng. Chỉ lưu trong localStorage của trình duyệt, không gửi lên máy chủ.

export type LoaiVang = "mieng" | "nhan";
export type LanMua = { id: string; ngay: string; th: string; loai: LoaiVang; chi: number; tien: number; ghiChu?: string };

const KHOA = "finlo-so-vang";
const SU_KIEN = "finlo-so-vang";
const RONG: LanMua[] = [];

let chuoiTruoc: string | null = null;
let mangTruoc: LanMua[] = RONG;

// Dữ liệu trong máy hoặc tệp nhập vào có thể sai dạng: chỉ giữ các dòng hợp lệ
export function locHopLe(x: unknown): LanMua[] {
  if (!Array.isArray(x)) return RONG;
  return x.flatMap((d: Partial<LanMua> | null) => {
    if (!d || typeof d.id !== "string" || typeof d.ngay !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.ngay)) return [];
    if (typeof d.th !== "string" || (d.loai !== "mieng" && d.loai !== "nhan")) return [];
    if (typeof d.chi !== "number" || !(d.chi > 0) || typeof d.tien !== "number" || !(d.tien > 0)) return [];
    return [{ id: d.id, ngay: d.ngay, th: d.th.slice(0, 40), loai: d.loai, chi: d.chi, tien: d.tien, ghiChu: typeof d.ghiChu === "string" ? d.ghiChu.slice(0, 120) : undefined }];
  });
}

export function docSoVang(): LanMua[] {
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

export function useSoVang(): LanMua[] {
  return useSyncExternalStore(dangKy, docSoVang, () => RONG);
}

// Trả về false khi trình duyệt không cho lưu (chế độ riêng tư, hết dung lượng)
export function ghiSoVang(ds: LanMua[]) {
  try {
    localStorage.setItem(KHOA, JSON.stringify(ds));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(SU_KIEN));
  return true;
}
