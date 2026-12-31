import type { CoPhieu, DuLieuNganh, Phien, TaiChinhMa } from "@/lib/mofi";

// Một dòng của bộ lọc: giá trong phiên + chỉ số tài chính 4 quý gần nhất
export type DongLoc = {
  ma: string;
  ten: string;
  san: string;
  nganh: string | null; // khoá ngành Mofi
  gia: number;
  phanTram: number;
  giaTri: number;
  vonHoa: number | null;
  pe: number | null;
  pb: number | null;
  roe: number | null; // %
  roa: number | null; // %
  tangLN: number | null; // % so với 4 quý cùng kỳ năm trước
  tangDT: number | null;
  bienGop: number | null; // %
  bienRong: number | null; // %
  noVon: number | null; // lần
  coTuc: number | null; // tỷ suất cổ tức tiền mặt 4 quý, %
  nnRong: number | null; // nước ngoài mua ròng trong phiên, triệu đồng
};

const chia = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : a / b);
const tangTruong = (nay: number | null, truoc: number | null) =>
  nay == null || truoc == null || truoc <= 0 ? null : (nay / truoc - 1) * 100;

export function taoDongLoc(ds: CoPhieu[], tc: Record<string, TaiChinhMa>, nganh: DuLieuNganh): DongLoc[] {
  return ds.map((cp) => {
    const t = tc[cp.ma];
    // Vốn hoá theo đồng, báo cáo theo triệu đồng
    const vh = cp.vonHoa;
    const lnst = t?.lnst ?? null;
    const pe = vh != null && lnst != null && lnst > 0 ? vh / (lnst * 1e6) : null;
    const pb = vh != null && t?.vonChu != null && t.vonChu > 0 ? vh / (t.vonChu * 1e6) : null;
    const phanTram = (x: number | null) => (x == null ? null : x * 100);
    return {
      ma: cp.ma,
      ten: cp.ten,
      san: cp.san,
      nganh: nganh.maNganh[cp.ma] ?? null,
      gia: cp.gia,
      phanTram: cp.phanTram,
      giaTri: cp.giaTri,
      vonHoa: vh,
      pe,
      pb,
      roe: t?.vonChu && t.vonChu > 0 ? phanTram(chia(lnst, t.vonChu)) : null,
      roa: phanTram(chia(lnst, t?.tongTaiSan ?? null)),
      tangLN: tangTruong(lnst, t?.lnstTruoc ?? null),
      tangDT: tangTruong(t?.doanhThu ?? null, t?.doanhThuTruoc ?? null),
      bienGop: t?.loai === "thuong" ? phanTram(chia(t.lnGop, t.doanhThu)) : null,
      bienRong: phanTram(chia(lnst, t?.doanhThu ?? null)),
      noVon: t?.vonChu && t.vonChu > 0 ? chia(t.noPhaiTra, t.vonChu) : null,
      coTuc: vh && t?.coTuc != null ? ((t.coTuc * 1e6) / vh) * 100 : null,
      nnRong: cp.nnMua != null && cp.nnBan != null ? cp.nnMua - cp.nnBan : null,
    };
  });
}

// Các chỉ số lọc theo khoảng từ - đến. moc: các nấc của thanh kéo; nấc đầu và nấc cuối nghĩa là không giới hạn.
// chia: đổi từ đơn vị gốc (đồng) sang đơn vị hiển thị (tỷ đồng)
export const THUOC = {
  vonHoa: { nhan: "Vốn hoá", donVi: " tỷ", chia: 1e9, moc: [0, 20, 50, 100, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10000, 15000, 20000, 30000, 50000, 70000, 100000, 200000, 300000, 500000] },
  giaTri: { nhan: "Giá trị giao dịch phiên", donVi: " tỷ", chia: 1e9, moc: [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100, 150, 200, 300, 500, 1000] },
  pe: { nhan: "P/E", donVi: "", chia: 1, moc: Array.from({ length: 31 }, (_, i) => i) },
  pb: { nhan: "P/B", donVi: "", chia: 1, moc: Array.from({ length: 26 }, (_, i) => i / 5) },
  roe: { nhan: "ROE", donVi: "%", chia: 1, moc: Array.from({ length: 31 }, (_, i) => i * 2 - 20) },
  tangLN: { nhan: "Lợi nhuận 4 quý tăng", donVi: "%", chia: 1, moc: Array.from({ length: 31 }, (_, i) => i * 10 - 100) },
  coTuc: { nhan: "Cổ tức tiền mặt", donVi: "%", chia: 1, moc: Array.from({ length: 25 }, (_, i) => i / 2) },
  noVon: { nhan: "Nợ / Vốn chủ", donVi: " lần", chia: 1, moc: Array.from({ length: 26 }, (_, i) => i / 5) },
} as const satisfies Record<string, { nhan: string; donVi: string; chia: number; moc: readonly number[] }>;

export type KhoaSo = keyof typeof THUOC;
export const KHOA_SO = Object.keys(THUOC) as KhoaSo[];
export type Khoang = { tu: string; den: string }; // chữ người dùng gõ; trống = không giới hạn

export type DieuKien = { san: string; nganh: string; nnMua: boolean; khoang: Record<KhoaSo, Khoang> };

const HET = { tu: "", den: "" };
export const TRONG: DieuKien = {
  san: "",
  nganh: "",
  nnMua: false,
  khoang: Object.fromEntries(KHOA_SO.map((k) => [k, HET])) as Record<KhoaSo, Khoang>,
};

const dat = (khoang: Partial<Record<KhoaSo, Partial<Khoang>>>, nnMua = false): DieuKien => ({
  ...TRONG,
  nnMua,
  khoang: Object.fromEntries(KHOA_SO.map((k) => [k, { ...HET, ...khoang[k] }])) as Record<KhoaSo, Khoang>,
});

// Bộ lọc mẫu theo các trường phái đầu tư phổ biến
export const MAU: { ten: string; moTa: string; dk: DieuKien }[] = [
  { ten: "Tất cả", moTa: "Bỏ mọi điều kiện", dk: TRONG },
  {
    ten: "Giá trị",
    moTa: "P/E dưới 10, P/B dưới 1,5, ROE từ 12%, thanh khoản từ 5 tỷ/phiên",
    dk: dat({ pe: { den: "10" }, pb: { den: "1,5" }, roe: { tu: "12" }, giaTri: { tu: "5" } }),
  },
  {
    ten: "Tăng trưởng",
    moTa: "Lợi nhuận 4 quý tăng từ 20%, ROE từ 15%, thanh khoản từ 5 tỷ/phiên",
    dk: dat({ tangLN: { tu: "20" }, roe: { tu: "15" }, giaTri: { tu: "5" } }),
  },
  {
    ten: "Cổ tức cao",
    moTa: "Tỷ suất cổ tức tiền mặt từ 6%, vốn hoá từ 1.000 tỷ",
    dk: dat({ coTuc: { tu: "6" }, vonHoa: { tu: "1.000" } }),
  },
  {
    ten: "Vốn hoá lớn",
    moTa: "Vốn hoá từ 20.000 tỷ, thanh khoản từ 20 tỷ/phiên",
    dk: dat({ vonHoa: { tu: "20.000" }, giaTri: { tu: "20" } }),
  },
  {
    ten: "Khối ngoại mua",
    moTa: "Nước ngoài mua ròng trong phiên, thanh khoản từ 5 tỷ/phiên",
    dk: dat({ giaTri: { tu: "5" } }, true),
  },
];

// Bộ lọc chọn sẵn khi mở trang
export const MAU_DAU = MAU[1];

// Đọc số người dùng gõ: "1.000" là một nghìn, "1,5" và "1.5" đều là một phẩy năm; gõ dở hoặc sai thì coi như trống
export function docSo(chu: string): number | null {
  const s = chu.trim().replace("−", "-");
  if (!s) return null;
  const x = Number(/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s) ? s.replaceAll(".", "").replace(",", ".") : s.replace(",", "."));
  return Number.isFinite(x) ? x : null;
}
export const vietSo = (x: number) => x.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

export function locDong(dong: DongLoc[], dk: DieuKien): DongLoc[] {
  const gioiHan = KHOA_SO.flatMap((khoa) => {
    const tu = docSo(dk.khoang[khoa].tu);
    const den = docSo(dk.khoang[khoa].den);
    const { chia } = THUOC[khoa];
    return tu == null && den == null ? [] : [{ khoa, tu: tu == null ? -Infinity : tu * chia, den: den == null ? Infinity : den * chia }];
  });
  return dong.filter(
    (d) =>
      (!dk.san || d.san === dk.san) &&
      (!dk.nganh || d.nganh === dk.nganh) &&
      (!dk.nnMua || (d.nnRong ?? 0) > 0) &&
      gioiHan.every(({ khoa, tu, den }) => {
        const x = d[khoa];
        return x != null && x >= tu && x <= den;
      }),
  );
}

// Các điều kiện đang bật, kèm bộ điều kiện sau khi bỏ riêng nó: dùng cho thẻ gỡ nhanh và gợi ý nới lọc
export type DieuKienBat = { khoa: string; nhan: string; sauKhiBo: DieuKien };
export function dieuKienBat(dk: DieuKien, tenNganh: (khoa: string) => string): DieuKienBat[] {
  const kq: DieuKienBat[] = [];
  if (dk.san) kq.push({ khoa: "san", nhan: `Sàn ${dk.san}`, sauKhiBo: { ...dk, san: "" } });
  if (dk.nganh) kq.push({ khoa: "nganh", nhan: tenNganh(dk.nganh), sauKhiBo: { ...dk, nganh: "" } });
  for (const khoa of KHOA_SO) {
    const tu = docSo(dk.khoang[khoa].tu);
    const den = docSo(dk.khoang[khoa].den);
    if (tu == null && den == null) continue;
    const { nhan, donVi } = THUOC[khoa];
    const khoang = tu == null ? `tối đa ${vietSo(den!)}` : den == null ? `từ ${vietSo(tu)}` : `${vietSo(tu)} đến ${vietSo(den)}`;
    kq.push({ khoa, nhan: `${nhan} ${khoang}${donVi}`, sauKhiBo: { ...dk, khoang: { ...dk.khoang, [khoa]: HET } } });
  }
  if (dk.nnMua) kq.push({ khoa: "nnMua", nhan: "Khối ngoại mua ròng", sauKhiBo: { ...dk, nnMua: false } });
  return kq;
}

// Gói gửi về trình duyệt: mỗi mã là một mảng theo đúng thứ tự COT_GOI, không lặp tên cột 1.500 lần
const COT_GOI = [
  "ma", "ten", "san", "nganh", "gia", "phanTram", "giaTri", "vonHoa", "pe", "pb", "roe", "roa",
  "tangLN", "tangDT", "bienGop", "bienRong", "noVon", "coTuc", "nnRong",
] as const satisfies readonly (keyof DongLoc)[];

export type GoiBoLoc = { phien: Phien | null; dong: (string | number | null)[][] };

// Bỏ phần lẻ vô nghĩa (P/E 12,345678901…): bảng chỉ hiện tới 2 chữ số
const gon = (x: string | number | null) => (typeof x === "number" ? Math.round(x * 1000) / 1000 : x);
export const lamGon = (d: DongLoc) => Object.fromEntries(COT_GOI.map((c) => [c, gon(d[c])])) as DongLoc;
export const dongGoi = (phien: Phien | null, ds: DongLoc[]): GoiBoLoc => ({ phien, dong: ds.map((d) => COT_GOI.map((c) => gon(d[c]))) });
export const moGoi = (g: GoiBoLoc) => g.dong.map((x) => Object.fromEntries(COT_GOI.map((c, i) => [c, x[i]])) as DongLoc);
