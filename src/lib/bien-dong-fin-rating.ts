// Biến động Fin Rating giữa hai lần chấm liền nhau (mỗi tuần một lần).
// fin-rating-tuan-truoc.json do scripts/quet-fin-rating.ts ghi lại trước khi đè điểm mới: mã -> [điểm, hạng, 7 trục].
import moiTho from "@/data/fin-rating.json";
import cuTho from "@/data/fin-rating-tuan-truoc.json";
import { TRUC, type KetQuaFinRating } from "@/lib/fin-rating";

const moi = moiTho as unknown as KetQuaFinRating;
const cu = cuTho as unknown as { ngay: number; ds: Record<string, (number | null)[]> };

export type DongBienDong = {
  ma: string;
  ten: string;
  san: string;
  nganh: string | null;
  tenNganh: string | null;
  gia: number;
  giaTri20: number;
  diemCu: number;
  diemMoi: number;
  chenh: number;
  hangCu: number;
  hangMoi: number;
  // Trục đổi nhiều nhất, để biết vì sao điểm đổi
  truc: { ten: string; cu: number; moi: number } | null;
  // Điểm từng trục [cũ, mới] theo thứ tự TRUC; null khi một trong hai lần thiếu số liệu
  trucDayDu: ([number, number] | null)[];
};

export type KetQuaBienDong = { ngayCu: number; ngayMoi: number; tang: DongBienDong[]; giam: DongBienDong[] };

const lamTron = (x: number) => Math.round(x * 100) / 100;

let luu: DongBienDong[] | null = null;
function tatCa(): DongBienDong[] {
  if (luu) return luu;
  const kq: DongBienDong[] = [];
  for (const d of moi.ds) {
    const c = cu.ds[d.ma];
    if (!c || c[0] == null || c[1] == null) continue;
    const chenh = lamTron(d.diem - c[0]);
    let truc: DongBienDong["truc"] = null;
    TRUC.forEach((t, i) => {
      const a = c[2 + i];
      const b = d.truc[i];
      if (a == null || b == null) return;
      if (!truc || Math.abs(b - a) > Math.abs(truc.moi - truc.cu)) truc = { ten: t.ten, cu: a, moi: b };
    });
    kq.push({
      ma: d.ma,
      ten: d.ten,
      san: d.san,
      nganh: d.nganh,
      tenNganh: d.nganh ? (moi.nganh[d.nganh]?.ten ?? null) : null,
      gia: d.gia,
      giaTri20: d.giaTri20,
      diemCu: c[0],
      diemMoi: d.diem,
      chenh,
      hangCu: c[1],
      hangMoi: d.hang,
      truc,
      trucDayDu: TRUC.map((_, i) => {
        const a = c[2 + i];
        const b = d.truc[i];
        return a != null && b != null ? [a, b] : null;
      }),
    });
  }
  luu = kq;
  return kq;
}

// Mã giao dịch ít dễ có điểm nhảy vì số liệu méo, nên mặc định chỉ tính mã từ 1 tỷ đồng/phiên
export function bienDongFinRating(opt: { thanhKhoan?: number; soMa?: number; nganh?: string[] } = {}): KetQuaBienDong {
  const { thanhKhoan = 1e9, soMa = 10, nganh } = opt;
  const ds = tatCa().filter((d) => d.giaTri20 >= thanhKhoan && d.chenh !== 0 && (!nganh?.length || (d.nganh && nganh.includes(d.nganh))));
  const theoChenh = (a: DongBienDong, b: DongBienDong) => b.chenh - a.chenh || a.hangMoi - a.hangCu - (b.hangMoi - b.hangCu);
  return {
    ngayCu: cu.ngay,
    ngayMoi: moi.ngay,
    tang: ds.filter((d) => d.chenh > 0).sort(theoChenh).slice(0, soMa),
    giam: ds.filter((d) => d.chenh < 0).sort((a, b) => theoChenh(b, a)).slice(0, soMa),
  };
}

// Biến động của từng mã (dùng cho danh mục cá nhân); null khi mã chưa có điểm ở một trong hai lần chấm
export function bienDongMa(ma: string): DongBienDong | null {
  return tatCa().find((d) => d.ma === ma) ?? null;
}
