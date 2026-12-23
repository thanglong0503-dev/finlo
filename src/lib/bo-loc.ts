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

// Điều kiện lọc: ô trống = không lọc. Vốn hoá, giá trị GD theo tỷ đồng; tỷ lệ theo %
export type DieuKien = {
  san: string;
  nganh: string;
  vonHoaMin: string;
  giaTriMin: string;
  peMax: string;
  pbMax: string;
  roeMin: string;
  tangLNMin: string;
  coTucMin: string;
  noVonMax: string;
  nnMua: boolean;
};

export const TRONG: DieuKien = {
  san: "",
  nganh: "",
  vonHoaMin: "",
  giaTriMin: "",
  peMax: "",
  pbMax: "",
  roeMin: "",
  tangLNMin: "",
  coTucMin: "",
  noVonMax: "",
  nnMua: false,
};

// Bộ lọc mẫu theo các trường phái đầu tư phổ biến
export const MAU: { ten: string; moTa: string; dk: Partial<DieuKien> }[] = [
  { ten: "Tất cả", moTa: "Bỏ mọi điều kiện", dk: {} },
  {
    ten: "Giá trị",
    moTa: "P/E dưới 10, P/B dưới 1,5, ROE từ 12%, thanh khoản từ 5 tỷ/phiên",
    dk: { peMax: "10", pbMax: "1.5", roeMin: "12", giaTriMin: "5" },
  },
  {
    ten: "Tăng trưởng",
    moTa: "Lợi nhuận 4 quý tăng từ 20%, ROE từ 15%, thanh khoản từ 5 tỷ/phiên",
    dk: { tangLNMin: "20", roeMin: "15", giaTriMin: "5" },
  },
  {
    ten: "Cổ tức cao",
    moTa: "Tỷ suất cổ tức tiền mặt từ 6%, vốn hoá từ 1.000 tỷ",
    dk: { coTucMin: "6", vonHoaMin: "1000" },
  },
  {
    ten: "Vốn hoá lớn",
    moTa: "Vốn hoá từ 20.000 tỷ, thanh khoản từ 20 tỷ/phiên",
    dk: { vonHoaMin: "20000", giaTriMin: "20" },
  },
  {
    ten: "Khối ngoại mua",
    moTa: "Nước ngoài mua ròng trong phiên, thanh khoản từ 5 tỷ/phiên",
    dk: { nnMua: true, giaTriMin: "5" },
  },
];

// Bộ lọc chọn sẵn khi mở trang
export const MAU_DAU = MAU[1];

export function locDong(dong: DongLoc[], dk: DieuKien): DongLoc[] {
  const n = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
  const vhMin = n(dk.vonHoaMin);
  const gtMin = n(dk.giaTriMin);
  const peMax = n(dk.peMax);
  const pbMax = n(dk.pbMax);
  const roeMin = n(dk.roeMin);
  const lnMin = n(dk.tangLNMin);
  const ctMin = n(dk.coTucMin);
  const nvMax = n(dk.noVonMax);
  return dong.filter(
    (d) =>
      (!dk.san || d.san === dk.san) &&
      (!dk.nganh || d.nganh === dk.nganh) &&
      (vhMin == null || (d.vonHoa ?? 0) >= vhMin * 1e9) &&
      (gtMin == null || d.giaTri >= gtMin * 1e9) &&
      (peMax == null || (d.pe != null && d.pe <= peMax)) &&
      (pbMax == null || (d.pb != null && d.pb <= pbMax)) &&
      (roeMin == null || (d.roe != null && d.roe >= roeMin)) &&
      (lnMin == null || (d.tangLN != null && d.tangLN >= lnMin)) &&
      (ctMin == null || (d.coTuc != null && d.coTuc >= ctMin)) &&
      (nvMax == null || (d.noVon != null && d.noVon <= nvMax)) &&
      (!dk.nnMua || (d.nnRong ?? 0) > 0),
  );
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
