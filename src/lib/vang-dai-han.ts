// Tính toán trên chuỗi giá vàng dài hạn (trung bình tháng, Ngân hàng Thế giới) và vĩ mô Mỹ (FRED).
// Dữ liệu sinh bởi scripts/vang-dai-han.py vào src/data/vang-dai-han.json.
import duLieu from "@/data/vang-dai-han.json";

export type Diem = { time: string; value: number };

type Khoa = "vang" | "bac" | "bachKim" | "dau" | "cpiMy" | "laiSuatFed" | "loiSuatThuc" | "chiSoUsd";

export const NGUON_DAI_HAN = duLieu.nguon;
export const THANG = duLieu.thang;
export const OZ_MOI_LUONG = 1.2057;

const ngay = (thang: string) => `${thang}-01`;

// Chuỗi theo tháng, bỏ tháng trống, có thể bắt đầu từ một tháng
export function chuoi(khoa: Khoa, tu = "1960-01"): Diem[] {
  const a = duLieu[khoa] as (number | null)[];
  const out: Diem[] = [];
  THANG.forEach((t, i) => {
    const v = a[i];
    if (v != null && t >= tu) out.push({ time: ngay(t), value: v });
  });
  return out;
}

export const vangCuoi = () => ({ thang: THANG[THANG.length - 1], gia: duLieu.vang[duLieu.vang.length - 1] });

// Giá vàng theo sức mua của tháng gần nhất (điều chỉnh lạm phát Mỹ bằng CPI)
export function vangThuc(tu = "1960-01"): Diem[] {
  const cpi = duLieu.cpiMy as (number | null)[];
  let iCuoi = cpi.length - 1;
  while (iCuoi > 0 && cpi[iCuoi] == null) iCuoi--;
  const goc = cpi[iCuoi] as number;
  const out: Diem[] = [];
  THANG.forEach((t, i) => {
    const c = cpi[i];
    if (c != null && t >= tu) out.push({ time: ngay(t), value: Math.round((duLieu.vang[i] * goc) / c) });
  });
  return out;
}

// Tỷ lệ giữa hai chuỗi: vàng/bạc (bao nhiêu oz bạc đổi 1 oz vàng), vàng/dầu (bao nhiêu thùng dầu)
export function tyLe(mau: "bac" | "dau", tu = "1960-01"): Diem[] {
  const b = duLieu[mau] as (number | null)[];
  const out: Diem[] = [];
  THANG.forEach((t, i) => {
    const x = b[i];
    if (x && t >= tu) out.push({ time: ngay(t), value: Math.round((duLieu.vang[i] / x) * 10) / 10 });
  });
  return out;
}

export function giaThang(thang: string): number | null {
  const i = THANG.indexOf(thang);
  return i < 0 ? null : duLieu.vang[i];
}

// Thay đổi giá sau n tháng tính từ tháng của sự kiện (null nếu chưa đủ dữ liệu)
export function thayDoiSau(thang: string, n: number): number | null {
  const i = THANG.indexOf(thang);
  if (i < 0 || i + n >= THANG.length) return null;
  return (duLieu.vang[i + n] / duLieu.vang[i] - 1) * 100;
}

// ---- Chu kỳ tăng/giảm: đảo chiều khi giá đi ngược từ đỉnh/đáy gần nhất từ NGUONG % trở lên ----
export type ChuKy = {
  loai: "tang" | "giam";
  tu: string;
  den: string;
  giaTu: number;
  giaDen: number;
  phanTram: number;
  soThang: number;
  dangDienRa: boolean;
};

export function chuKy(nguong = 20, tu = "1971-01"): { chuKy: ChuKy[]; moc: { time: string; loai: "dinh" | "day"; gia: number }[] } {
  const v = duLieu.vang;
  const s = THANG.indexOf(tu);
  const diemXoay: { i: number; loai: "dinh" | "day" }[] = [{ i: s, loai: "day" }];
  let huong = 1;
  let cucTri = s;
  for (let i = s + 1; i < v.length; i++) {
    if (huong === 1) {
      if (v[i] > v[cucTri]) cucTri = i;
      else if (v[i] <= v[cucTri] * (1 - nguong / 100)) {
        diemXoay.push({ i: cucTri, loai: "dinh" });
        huong = -1;
        cucTri = i;
      }
    } else {
      if (v[i] < v[cucTri]) cucTri = i;
      else if (v[i] >= v[cucTri] * (1 + nguong / 100)) {
        diemXoay.push({ i: cucTri, loai: "day" });
        huong = 1;
        cucTri = i;
      }
    }
  }
  // Đoạn cuối chưa xác nhận đảo chiều: tính tới tháng mới nhất
  const ds: ChuKy[] = [];
  for (let k = 0; k < diemXoay.length; k++) {
    const a = diemXoay[k];
    const cuoi = k === diemXoay.length - 1;
    const bI = cuoi ? v.length - 1 : diemXoay[k + 1].i;
    if (bI <= a.i) continue;
    ds.push({
      loai: a.loai === "day" ? "tang" : "giam",
      tu: THANG[a.i],
      den: THANG[bI],
      giaTu: v[a.i],
      giaDen: v[bI],
      phanTram: (v[bI] / v[a.i] - 1) * 100,
      soThang: bI - a.i,
      dangDienRa: cuoi,
    });
  }
  const moc = diemXoay.slice(1).map((d) => ({ time: ngay(THANG[d.i]), loai: d.loai, gia: v[d.i] }));
  return { chuKy: ds, moc };
}

// ---- Thống kê theo năm ----
export type NamVang = { nam: number; mo: number; dong: number; cao: number; thangCao: string; thap: number; phanTram: number | null; thucCao: number };

export function theoNam(): NamVang[] {
  const thuc = new Map(vangThuc().map((d) => [d.time.slice(0, 7), d.value]));
  const nhom = new Map<number, { t: string; v: number }[]>();
  THANG.forEach((t, i) => {
    const n = Number(t.slice(0, 4));
    if (!nhom.has(n)) nhom.set(n, []);
    nhom.get(n)!.push({ t, v: duLieu.vang[i] });
  });
  const out: NamVang[] = [];
  let dongTruoc: number | null = null;
  for (const [nam, ds] of nhom) {
    const cao = ds.reduce((a, b) => (b.v > a.v ? b : a));
    out.push({
      nam,
      mo: ds[0].v,
      dong: ds[ds.length - 1].v,
      cao: cao.v,
      thangCao: cao.t,
      thap: Math.min(...ds.map((d) => d.v)),
      phanTram: dongTruoc ? (ds[ds.length - 1].v / dongTruoc - 1) * 100 : null,
      thucCao: thuc.get(cao.t) ?? cao.v,
    });
    dongTruoc = ds[ds.length - 1].v;
  }
  return out;
}

// Lợi nhuận kép mỗi năm giữa hai tháng
export function loiNhuanKep(tu: string, den = THANG[THANG.length - 1]): number | null {
  const a = giaThang(tu);
  const b = giaThang(den);
  const i = THANG.indexOf(tu);
  const j = THANG.indexOf(den);
  if (a == null || b == null || j <= i) return null;
  return (Math.pow(b / a, 12 / (j - i)) - 1) * 100;
}

// Thay đổi so với cùng kỳ năm trước (%), dùng cho lạm phát Mỹ và giá vàng
export function soCungKy(khoa: Khoa, tu = "1961-01"): Diem[] {
  const a = duLieu[khoa] as (number | null)[];
  const out: Diem[] = [];
  THANG.forEach((t, i) => {
    const x = a[i];
    const y = i >= 12 ? a[i - 12] : null;
    if (x != null && y != null && t >= tu) out.push({ time: ngay(t), value: Math.round((x / y - 1) * 1000) / 10 });
  });
  return out;
}

// Đưa chuỗi về chỉ số 100 tại tháng gốc để so tốc độ tăng của các kim loại
export function chiSoHoa(khoa: Khoa, tu: string): Diem[] {
  const a = duLieu[khoa] as (number | null)[];
  const i0 = THANG.indexOf(tu);
  const goc = a[i0];
  if (!goc) return [];
  return chuoi(khoa, tu).map((d) => ({ time: d.time, value: Math.round((d.value / goc) * 1000) / 10 }));
}

// Hệ số tương quan Pearson giữa hai chuỗi theo các tháng cùng có số
export function tuongQuan(a: Khoa, b: Khoa, tu = "1960-01", den = "9999-12"): { r: number; n: number } {
  const x: number[] = [];
  const y: number[] = [];
  THANG.forEach((t, i) => {
    const u = (duLieu[a] as (number | null)[])[i];
    const v = (duLieu[b] as (number | null)[])[i];
    if (u != null && v != null && t >= tu && t <= den) {
      x.push(u);
      y.push(v);
    }
  });
  const n = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return { r: sxy / Math.sqrt(sxx * syy), n };
}

export function cuoiCung(khoa: Khoa): { thang: string; gt: number } | null {
  const a = duLieu[khoa] as (number | null)[];
  for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) return { thang: THANG[i], gt: a[i] as number };
  return null;
}

// Lợi nhuận kép mỗi năm nếu giữ vàng đúng `nam` năm, xét mọi tháng bắt đầu từ `tu`
export function loiNhuanCuon(nam: number, tu = "1971-08") {
  const v = duLieu.vang;
  const n = nam * 12;
  const ds: number[] = [];
  for (let i = THANG.indexOf(tu); i + n < v.length; i++) ds.push((Math.pow(v[i + n] / v[i], 1 / nam) - 1) * 100);
  const xep = [...ds].sort((a, b) => a - b);
  return {
    nam,
    soLan: ds.length,
    thapNhat: xep[0],
    trungVi: xep[Math.floor(xep.length / 2)],
    caoNhat: xep[xep.length - 1],
    tyLeLo: (ds.filter((x) => x < 0).length / ds.length) * 100,
  };
}

// Các đợt sụt giảm sâu nhất từ đỉnh và thời gian lấy lại đỉnh (theo giá trung bình tháng)
export function dotSutGiam(soDot = 6, tu = "1971-01") {
  const v = duLieu.vang;
  const dot: { dinh: string; giaDinh: number; day: string; giaDay: number; sut: number; hoiPhuc: string | null; soThang: number | null }[] = [];
  let iDinh = THANG.indexOf(tu);
  let iDay = iDinh;
  for (let i = iDinh + 1; i <= v.length; i++) {
    if (i === v.length || v[i] > v[iDinh]) {
      if (iDay !== iDinh && v[iDay] < v[iDinh] * 0.9) {
        dot.push({
          dinh: THANG[iDinh],
          giaDinh: v[iDinh],
          day: THANG[iDay],
          giaDay: v[iDay],
          sut: (v[iDay] / v[iDinh] - 1) * 100,
          hoiPhuc: i < v.length ? THANG[i] : null,
          soThang: i < v.length ? i - iDinh : null,
        });
      }
      if (i < v.length) {
        iDinh = i;
        iDay = i;
      }
    } else if (v[i] < v[iDay]) iDay = i;
  }
  return dot.sort((a, b) => a.sut - b.sut).slice(0, soDot);
}

// Dữ liệu gọn cho công cụ tích sản phía trình duyệt
export const duLieuTichSan = () => ({ thang: THANG, vang: duLieu.vang });

// GDP bình quân đầu người Việt Nam theo giá hiện hành (đồng/năm), World Bank
export const GDP_NGUOI_VN: { nam: number[]; gt: number[] } = duLieu.gdpNguoiVn;
