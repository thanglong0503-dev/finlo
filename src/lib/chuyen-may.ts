"use client";

// Chuyển dữ liệu cá nhân sang máy khác bằng một link. Dữ liệu nằm ngay trong link, sau dấu #: trình duyệt không gửi phần đó
// lên máy chủ, nên Finlo không nhận và không lưu gì.

import { docBao, ghiBao, locHopLe as locBao, type MucBao } from "@/lib/canh-bao";
import { docDanhMuc, ghiDanhMuc, locHopLe as locDanhMuc, type MucDanhMuc } from "@/lib/danh-muc";
import { docSoVang, ghiSoVang, locHopLe as locSoVang, type LanMua } from "@/lib/so-vang";
import { docTheoDoi, ghiTheoDoi } from "@/lib/theo-doi";

export type GoiChuyen = { danhMuc: MucDanhMuc[]; theoDoi: string[]; soVang: LanMua[]; bao: MucBao[] };
export const DAU_HASH = "#nhan=";
const DAI_TOI_DA = 60_000;

const sangChu = (b: Uint8Array) => {
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const sangByte = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const qua = async (b: Uint8Array<ArrayBuffer>, dong: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(dong)).arrayBuffer());

export const docGoi = (): GoiChuyen => ({ danhMuc: docDanhMuc(), theoDoi: docTheoDoi(), soVang: docSoVang(), bao: docBao().filter((b) => !b.bao) });

// "1" là có nén, "0" là không (trình duyệt cũ chưa có CompressionStream)
export async function taoLink(g: GoiChuyen): Promise<string> {
  const tho = new TextEncoder().encode(JSON.stringify([1, g.danhMuc.map((d) => [d.ma, d.kl, d.giaVon]), g.theoDoi, g.soVang, g.bao]));
  const nen = typeof CompressionStream === "undefined" ? null : await qua(tho, new CompressionStream("deflate-raw")).catch(() => null);
  return `${location.origin}/danh-muc${DAU_HASH}${nen ? `1${sangChu(nen)}` : `0${sangChu(tho)}`}`;
}

// Nhận cả link đầy đủ lẫn phần mã; sai dạng thì trả null. Từng dòng đều qua bộ lọc như khi nhập tệp.
export async function docLink(t: string): Promise<GoiChuyen | null> {
  const i = t.indexOf(DAU_HASH);
  const ma = (i >= 0 ? t.slice(i + DAU_HASH.length) : t).trim();
  if (!/^[01][A-Za-z0-9_-]+$/.test(ma) || ma.length > DAI_TOI_DA) return null;
  try {
    const byte = sangByte(ma.slice(1));
    const x: unknown = JSON.parse(new TextDecoder().decode(ma[0] === "1" ? await qua(byte, new DecompressionStream("deflate-raw")) : byte));
    if (!Array.isArray(x) || x[0] !== 1) return null;
    const dm = Array.isArray(x[1]) ? x[1].map((d) => (Array.isArray(d) ? { ma: d[0], kl: d[1], giaVon: d[2] } : null)) : [];
    const td = Array.isArray(x[2]) ? x[2].filter((m): m is string => typeof m === "string" && /^[A-Z0-9]{1,10}$/.test(m)) : [];
    const g = { danhMuc: locDanhMuc(dm), theoDoi: [...new Set(td)], soVang: locSoVang(x[3]), bao: locBao(x[4]) };
    return g.danhMuc.length + g.theoDoi.length + g.soVang.length + g.bao.length ? g : null;
  } catch {
    return null;
  }
}

// thay: phần nào gói có thì thay phần đó, phần gói không có giữ nguyên. Ngược lại chỉ thêm những dòng máy này chưa có.
export function nhanGoi(g: GoiChuyen, thay: boolean): boolean {
  const them = <T,>(cu: T[], moi: T[], khoa: (x: T) => string) => {
    if (thay) return moi;
    const co = new Set(cu.map(khoa));
    return [...cu, ...moi.filter((x) => !co.has(khoa(x)))];
  };
  return [
    !g.danhMuc.length || ghiDanhMuc(them(docDanhMuc(), g.danhMuc, (d) => d.ma)),
    !g.theoDoi.length || ghiTheoDoi(them(docTheoDoi(), g.theoDoi, (m) => m)),
    !g.soVang.length || ghiSoVang(them(docSoVang(), g.soVang, (d) => d.id)),
    !g.bao.length || ghiBao(them(docBao(), g.bao, (d) => d.id)),
  ].every(Boolean);
}
