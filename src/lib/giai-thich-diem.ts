// Giải thích vì sao Fin Rating của một mã đổi giữa hai lần chấm: trục nào đổi, chỉ tiêu nào kéo lên hoặc kéo xuống.
// Chỉ dùng phía máy chủ (Hỏi Finlo) vì tệp chi tiết khá nặng.
import chiTietMoiTho from "@/data/fin-rating-chi-tiet.json";
import chiTietCuTho from "@/data/fin-rating-chi-tiet-tuan-truoc.json";
import { CHI_TIEU, TRUC, type ChiTietFinRating } from "@/lib/fin-rating";
import { bienDongMa } from "@/lib/bien-dong-fin-rating";
import type { GiaiThichDiem } from "@/lib/hoi-finlo-kieu";

const moi = chiTietMoiTho as unknown as ChiTietFinRating;
const cu = chiTietCuTho as unknown as ChiTietFinRating;

const so = (x: number, le = 2) => x.toLocaleString("vi-VN", { maximumFractionDigits: le });

// Hiển thị giá trị thô theo đơn vị của chỉ tiêu (giống trang thuật ngữ)
export function hienGiaTri(donVi: string, x: number) {
  if (donVi === "%") return `${so(x, 1)}%`;
  if (donVi === "x") return `${so(x, 2)} lần`;
  if (donVi === "diem") return `${so(x, 0)}/9`;
  if (donVi === "pv") return `${x > 0 ? "+" : ""}${so(x, 1)} điểm %`;
  if (donVi === "nam") return `${so(x, 0)} năm`;
  if (donVi === "quy") return `${so(x, 0)}/4 quý`;
  return so(x);
}

export function giaiThichDiem(ma: string): GiaiThichDiem | null {
  const bd = bienDongMa(ma);
  const m = moi[ma];
  if (!bd || !m) return null;
  const c = cu[ma] ?? {};
  const tenTruc = Object.fromEntries(TRUC.map((t) => [t.ma, t.ten]));

  // Chỉ tiêu đổi thứ hạng nhiều nhất (điểm 0..100 trong nhóm so sánh)
  const doi = CHI_TIEU.flatMap((ct) => {
    const a = c[ct.k];
    const b = m[ct.k];
    if (!a || !b || a[1] == null || b[1] == null || a[1] === b[1]) return [];
    return [{ ten: ct.ten, truc: tenTruc[ct.truc], cu: hienGiaTri(ct.donVi, a[0]), moi: hienGiaTri(ct.donVi, b[0]), diemCu: a[1], diemMoi: b[1] }];
  })
    .sort((x, y) => Math.abs(y.diemMoi - y.diemCu) - Math.abs(x.diemMoi - x.diemCu))
    .slice(0, 6);

  // Điểm mạnh, điểm yếu hiện tại để người đọc hiểu cả mức điểm chứ không chỉ phần thay đổi
  const hienTai = CHI_TIEU.flatMap((ct) => {
    const b = m[ct.k];
    return b && b[1] != null ? [{ ten: ct.ten, giaTri: hienGiaTri(ct.donVi, b[0]), diem: b[1] }] : [];
  }).sort((x, y) => y.diem - x.diem);

  return {
    ma,
    diemCu: bd.diemCu,
    diemMoi: bd.diemMoi,
    hangCu: bd.hangCu,
    hangMoi: bd.hangMoi,
    truc: TRUC.flatMap((t, i) => {
      const r = bd.trucDayDu[i];
      return r ? [{ ten: t.ten, trongSo: t.trongSo, cu: r[0], moi: r[1] }] : [];
    }),
    chiTieuDoi: doi,
    manh: hienTai.slice(0, 3),
    yeu: hienTai.slice(-3).reverse(),
  };
}
