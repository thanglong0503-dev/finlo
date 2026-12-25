// Gói gọn của trang Bảng giá, dùng chung cho máy chủ và trình duyệt: mỗi mã một mảng ngắn thay vì lặp lại tên cột.

import { apDungGoi, maHoaDong, type DongGia } from "@/lib/gia-truc-tiep-chung";
import type { BangGia, CoPhieu, Phien } from "@/lib/mofi";

export type GoiBangGia = { phien: Phien | null; capNhat: string; ds: [ten: string, san: string, dong: DongGia][]; logo: Record<string, string> };

export const dongGoiBangGia = (b: BangGia, logo: Record<string, string>): GoiBangGia => ({
  phien: b.phien,
  capNhat: b.capNhat,
  ds: b.coPhieu.map((cp) => [cp.ten, cp.san, maHoaDong(cp)]),
  logo,
});

export function moGoiBangGia(g: GoiBangGia): BangGia {
  const khung = g.ds.map(([ten, san, d]) => ({ ma: d[0], ten, san, nganh: null }) as CoPhieu);
  return { ...apDungGoi({ phien: null, capNhat: g.capNhat, coPhieu: khung }, { phien: g.phien as Phien, capNhat: g.capNhat, toanBo: true, doi: g.ds.map((x) => x[2]) }), phien: g.phien };
}
