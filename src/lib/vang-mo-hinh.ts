// Các mô hình trên chuỗi giá vàng theo tháng: nón xác suất, giá hợp lý theo vĩ mô, giá thực so với lịch sử.
// Hàm thuần, dùng được cả phía máy chủ và trình duyệt.
import duLieu from "@/data/vang-dai-han.json";
import type { Diem } from "@/lib/vang-dai-han";

const THANG = duLieu.thang;

// Phân vị p (0–1) của mảng đã sắp xếp tăng dần, nội suy tuyến tính
export function phanVi(xep: number[], p: number): number {
  if (!xep.length) return NaN;
  const vt = (xep.length - 1) * p;
  const a = Math.floor(vt);
  const b = Math.min(a + 1, xep.length - 1);
  return xep[a] + (xep[b] - xep[a]) * (vt - a);
}

// Tháng sau tháng t (YYYY-MM) k tháng
export function congThang(t: string, k: number): string {
  const n = Number(t.slice(0, 4)) * 12 + Number(t.slice(5, 7)) - 1 + k;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
}

// ---- Nón xác suất ----

// Lợi nhuận (%) nếu mua ở tháng i và giữ h tháng, xét mọi tháng i có đủ dữ liệu, chỉ lấy i thoả điều kiện
export function loiNhuanToi(v: number[], h: number, dieuKien: (i: number) => boolean = () => true, tu = 0): number[] {
  const out: number[] = [];
  for (let i = tu; i + h < v.length; i++) if (dieuKien(i)) out.push((v[i + h] / v[i] - 1) * 100);
  return out;
}

export type ThongKeKyHan = { h: number; soLan: number; tyLeLo: number; p10: number; p25: number; p50: number; p75: number; p90: number };

export function thongKe(v: number[], h: number, dieuKien?: (i: number) => boolean, tu = 0): ThongKeKyHan {
  const ds = loiNhuanToi(v, h, dieuKien, tu).sort((a, b) => a - b);
  return {
    h,
    soLan: ds.length,
    tyLeLo: ds.length ? (ds.filter((x) => x < 0).length / ds.length) * 100 : NaN,
    p10: phanVi(ds, 0.1),
    p25: phanVi(ds, 0.25),
    p50: phanVi(ds, 0.5),
    p75: phanVi(ds, 0.75),
    p90: phanVi(ds, 0.9),
  };
}

// Điều kiện lúc mua, xét trên chuỗi v (index i)
export type MaDieuKien = "tatCa" | "dinhMoi" | "tangNong" | "giamSau" | "binhThuong";

export function boDieuKien(v: number[]): Record<MaDieuKien, { ten: string; mo: string; dung: (i: number) => boolean }> {
  // Đỉnh cao nhất tính tới mỗi tháng
  const dinh: number[] = [];
  v.forEach((x, i) => dinh.push(Math.max(x, i ? dinh[i - 1] : x)));
  const tang12 = (i: number) => (i >= 12 ? v[i] / v[i - 12] - 1 : 0);
  const dinhMoi = (i: number) => i > 0 && v[i] >= dinh[i - 1];
  const tangNong = (i: number) => tang12(i) >= 0.3;
  const giamSau = (i: number) => v[i] <= dinh[i] * 0.8;
  return {
    tatCa: { ten: "Mọi thời điểm", mo: "Mua vào bất kỳ tháng nào", dung: () => true },
    dinhMoi: { ten: "Ngay lúc lập đỉnh mới", mo: "Giá tháng đó cao nhất từ trước tới giờ", dung: dinhMoi },
    tangNong: { ten: "Sau khi tăng nóng", mo: "Giá đã tăng từ 30% trở lên trong 12 tháng", dung: tangNong },
    giamSau: { ten: "Sau khi giảm sâu", mo: "Giá thấp hơn đỉnh cũ từ 20% trở lên", dung: giamSau },
    binhThuong: { ten: "Lúc bình thường", mo: "Không thuộc ba trường hợp trên", dung: (i) => !dinhMoi(i) && !tangNong(i) && !giamSau(i) },
  };
}

// Nón: từ giá cuối, vẽ các đường phân vị lợi nhuận cho 1..soThang tháng tới
export function nonXacSuat(v: number[], thang: string[], soThang = 60, dieuKien?: (i: number) => boolean, tu = 0) {
  const cuoi = v[v.length - 1];
  const tCuoi = thang[thang.length - 1];
  const duong = { p10: [] as Diem[], p25: [] as Diem[], p50: [] as Diem[], p75: [] as Diem[], p90: [] as Diem[] };
  for (const k of Object.keys(duong) as (keyof typeof duong)[]) duong[k].push({ time: `${tCuoi}-01`, value: cuoi });
  for (let h = 1; h <= soThang; h++) {
    const tk = thongKe(v, h, dieuKien, tu);
    if (!tk.soLan) break;
    const time = `${congThang(tCuoi, h)}-01`;
    for (const k of Object.keys(duong) as (keyof typeof duong)[]) duong[k].push({ time, value: Math.round(cuoi * (1 + tk[k] / 100)) });
  }
  return duong;
}

// Phân bố lợi nhuận 12 tháng thành các nhóm
export function phanBo(ds: number[], moc = [-30, -20, -10, 0, 10, 20, 30, 50]) {
  const nhom = [`Dưới ${moc[0]}%`, ...moc.slice(0, -1).map((a, i) => `${a > 0 ? "+" : ""}${a}% đến ${moc[i + 1] > 0 ? "+" : ""}${moc[i + 1]}%`), `Trên +${moc.at(-1)}%`];
  const dem = new Array(nhom.length).fill(0);
  for (const x of ds) {
    let k = moc.findIndex((m) => x < m);
    if (k < 0) k = moc.length;
    dem[k]++;
  }
  return nhom.map((ten, i) => ({ ten, soLan: dem[i], pt: ds.length ? (dem[i] / ds.length) * 100 : 0, lo: i <= moc.indexOf(0) }));
}

// ---- Giá hợp lý theo vĩ mô: hồi quy ln(vàng) theo lợi suất thực, ln(chỉ số USD), ln(CPI Mỹ) ----

// Giải hệ Ax = b bằng khử Gauss (ma trận nhỏ)
function giaiHe(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((dong, i) => [...dong, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((dong, i) => dong[n] / dong[i]);
}

export const MO_HINH_TU = "2006-01";
export const MO_HINH_DEN = "2021-12";

export function giaHopLy(den = MO_HINH_DEN) {
  const v = duLieu.vang;
  const ls = duLieu.loiSuatThuc as (number | null)[];
  const usd = duLieu.chiSoUsd as (number | null)[];
  const cpi = duLieu.cpiMy as (number | null)[];
  const hang: { t: string; x: number[]; y: number }[] = [];
  THANG.forEach((t, i) => {
    if (t < MO_HINH_TU || ls[i] == null || usd[i] == null || cpi[i] == null) return;
    hang.push({ t, x: [1, ls[i] as number, Math.log(usd[i] as number), Math.log(cpi[i] as number)], y: Math.log(v[i]) });
  });
  const hoc = hang.filter((h) => h.t <= den);
  const k = 4;
  const XtX = Array.from({ length: k }, () => new Array(k).fill(0));
  const Xty = new Array(k).fill(0);
  for (const h of hoc) {
    for (let a = 0; a < k; a++) {
      Xty[a] += h.x[a] * h.y;
      for (let b = 0; b < k; b++) XtX[a][b] += h.x[a] * h.x[b];
    }
  }
  const he = giaiHe(XtX, Xty);
  const duBao = (x: number[]) => x.reduce((s, xi, j) => s + xi * he[j], 0);
  const phanDu = hoc.map((h) => h.y - duBao(h.x));
  const sigma = Math.sqrt(phanDu.reduce((s, e) => s + e * e, 0) / (phanDu.length - k));
  const tb = hoc.reduce((s, h) => s + h.y, 0) / hoc.length;
  const r2 = 1 - phanDu.reduce((s, e) => s + e * e, 0) / hoc.reduce((s, h) => s + (h.y - tb) ** 2, 0);

  const thuc: Diem[] = [];
  const hopLy: Diem[] = [];
  const tren: Diem[] = [];
  const duoi: Diem[] = [];
  const lech: Diem[] = [];
  for (const h of hang) {
    const f = duBao(h.x);
    const time = `${h.t}-01`;
    thuc.push({ time, value: Math.round(Math.exp(h.y)) });
    hopLy.push({ time, value: Math.round(Math.exp(f)) });
    tren.push({ time, value: Math.round(Math.exp(f + sigma)) });
    duoi.push({ time, value: Math.round(Math.exp(f - sigma)) });
    lech.push({ time, value: Math.round((Math.exp(h.y - f) - 1) * 1000) / 10 });
  }
  return {
    he,
    sigma,
    r2,
    soThangHoc: hoc.length,
    thuc,
    hopLy,
    tren,
    duoi,
    lech,
    cuoi: { thang: hang.at(-1)!.t, thuc: thuc.at(-1)!.value, hopLy: hopLy.at(-1)!.value, lech: lech.at(-1)!.value },
    // Độ nhạy: lợi suất thực +1 điểm %, USD +10%, CPI +10%
    nhay: { loiSuat: (Math.exp(he[1]) - 1) * 100, usd: (Math.pow(1.1, he[2]) - 1) * 100, cpi: (Math.pow(1.1, he[3]) - 1) * 100 },
  };
}

// Giá thực (theo sức mua hôm nay) hiện tại nằm ở phân vị bao nhiêu so với lịch sử từ khi thả nổi
export function viTriGiaThuc(thuc: Diem[]) {
  const ds = thuc.map((d) => d.value);
  const cuoi = ds[ds.length - 1];
  const xep = [...ds].sort((a, b) => a - b);
  return {
    cuoi,
    phanViHienTai: (xep.filter((x) => x < cuoi).length / xep.length) * 100,
    trungVi: phanVi(xep, 0.5),
    p25: phanVi(xep, 0.25),
    p75: phanVi(xep, 0.75),
  };
}
