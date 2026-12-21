// Vàng giấy so với vàng thật: hợp đồng COMEX đọc thẳng từ CFTC (tự cập nhật mỗi tuần), các số còn lại nhập tay kèm ngày.
import { cacheLife } from "next/cache";
import duLieu from "@/data/vang-dai-han.json";

export const OZ_MOI_TAN = 32150.7466;

// ---- Số nhập tay: cập nhật khoảng mỗi quý, nhớ sửa cả ngày ----
export const KHO = {
  // Kho COMEX, triệu ounce. CME không cho máy đọc nên lấy qua trang tổng hợp MetalCharts
  comexSanSang: 13.3,
  comexTong: 21.9,
  comexNgay: "18/12/2026",
  londonTan: 9771,
  londonNgay: "cuối 11/2026",
  etfTan: 4254,
  etfNgay: "30/11/2026",
  daKhaiThacTan: 224200,
  daKhaiThacNgay: "cuối quý 3/2026",
  // Phái sinh vàng OTC: giá trị danh nghĩa (tỷ USD), quy ra ounce theo giá LBMA 26/06/2026
  otcTyUsd: 1293.2,
  otcGia: 4072,
  otcNgay: "cuối 6/2026",
};

export const GDP_THE_GIOI = 118.62e12; // World Bank, 2025

// Con số trong bức hình lan truyền
export const HINH = { tyLe: 131, gia: 360713 };

export type HopDongComex = { ngay: string; tuongLai: number; caQuyenChon: number; tuDong: boolean };

// Số đọc được lúc viết trang, dùng khi CFTC không trả lời
const DU_PHONG: HopDongComex = { ngay: "16/12/2026", tuongLai: 37.19, caQuyenChon: 54.14, tuDong: false };

// Báo cáo COT dạng chữ: lấy khối lượng mở của hợp đồng 100 oz và 10 oz, đổi ra triệu ounce
export function docCot(txt: string): { ngay: string; trieuOz: number } | null {
  let trieuOz = 0;
  let ngay = "";
  for (const [ma, co] of [["088691", 100], ["088695", 10]] as const) {
    const i = txt.indexOf(`Code-${ma}`);
    if (i < 0) return null;
    const khoi = txt.slice(i, i + 1500);
    const oi = /OPEN INTEREST:\s*([\d,]+)/.exec(khoi);
    const n = /AS OF (\d\d)\/(\d\d)\/(\d\d)/.exec(khoi);
    if (!oi || !n) return null;
    trieuOz += (Number(oi[1].replace(/,/g, "")) * co) / 1e6;
    ngay = `${n[2]}/${n[1]}/20${n[3]}`;
  }
  // Ngoài vùng này gần như chắc chắn là đọc nhầm
  return trieuOz > 10 && trieuOz < 300 ? { ngay, trieuOz } : null;
}

async function taiCot(duong: string) {
  const res = await fetch(`https://www.cftc.gov/dea/${duong}`, {
    headers: { "User-Agent": "FinloBot/1.0 (+https://www.finlo.id.vn)" },
    signal: AbortSignal.timeout(10000),
  });
  return res.ok ? docCot(await res.text()) : null;
}

export async function layHopDongComex(): Promise<HopDongComex> {
  "use cache: remote";
  try {
    const [a, b] = await Promise.all([taiCot("futures/deacmxsf.htm"), taiCot("options/deacmxsof.htm")]);
    if (a && b && a.ngay === b.ngay) {
      cacheLife("days");
      return { ngay: a.ngay, tuongLai: a.trieuOz, caQuyenChon: b.trieuOz, tuDong: true };
    }
  } catch {
    // rơi xuống số dự phòng
  }
  cacheLife("hours");
  return DU_PHONG;
}

export function tinhTyLe(c: HopDongComex) {
  const otc = (KHO.otcTyUsd * 1e3) / KHO.otcGia; // triệu ounce
  const etf = (KHO.etfTan * OZ_MOI_TAN) / 1e6;
  const giay = otc + etf + c.caQuyenChon;
  const kho = (KHO.londonTan * OZ_MOI_TAN) / 1e6 + KHO.comexTong;
  const daKhaiThac = (KHO.daKhaiThacTan * OZ_MOI_TAN) / 1e6;
  return {
    giay,
    kho,
    daKhaiThac,
    comex: c.caQuyenChon / KHO.comexSanSang,
    comexTuongLai: c.tuongLai / KHO.comexSanSang,
    tatCaKho: giay / kho,
    tatCaDaKhaiThac: giay / daKhaiThac,
    leChuDich: giay / KHO.comexSanSang,
  };
}

// ---- So với năm 1980, quy về sức mua của tháng có CPI mới nhất ----
export function so1980() {
  const cpi = duLieu.cpiMy as (number | null)[];
  let iCuoi = cpi.length - 1;
  while (iCuoi > 0 && cpi[iCuoi] == null) iCuoi--;
  const nay = cpi[iCuoi]!;
  const i0 = duLieu.thang.indexOf("1980-01");
  const cpi80 = cpi.slice(i0, i0 + 12) as number[];
  const tb = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const gia80 = tb(duLieu.vang.slice(i0, i0 + 12));
  const i01 = duLieu.thang.indexOf("2001-04");
  return {
    thang: duLieu.thang[iCuoi],
    dinh: (850 * nay) / cpi80[0],
    dinhTheoNam: (850 * nay) / tb(cpi80),
    trungBinhGoc: gia80,
    trungBinh: (gia80 * nay) / tb(cpi80),
    day: (481.5 * nay) / cpi80[2],
    day2001: (255.95 * nay) / cpi[i01]!,
  };
}

// ---- Các thước đo giá trị nhập tay (USD/ounce) ----
const VANG_MY_OZ = 261.499e6; // Bộ Tài chính Mỹ, 30/11/2026
const TIEN_CO_SO = 5460.2e9; // FRED BOGMBASE, 10/2026

export const THUOC_DO: { ten: string; tu: number; den?: number; yeu: string; nhom: "lich-su" | "du-bao" | "gia-dinh" }[] = [
  { ten: "Chi phí khai thác trung bình (quý 2/2026)", tu: 1930, yeu: "Chỉ là sàn mềm: sản lượng mỏ nhỏ so với lượng vàng đã có, chi phí cũng tăng theo giá vàng.", nhom: "lich-su" },
  { ten: "Theo lượng tiền M2 của Mỹ, tỷ lệ trung vị từ 1971", tu: 2586, yeu: "Lượng tiền tăng và giá vàng tăng gần như không đi cùng nhau theo từng năm.", nhom: "lich-su" },
  { ten: "Kịch bản 2027 của Hội đồng Vàng Thế giới", tu: 3105, den: 4384, yeu: "Là giả định, không phải dự báo. Tổ chức này do ngành mỏ vàng tài trợ.", nhom: "du-bao" },
  { ten: "Mục tiêu 2027 của các ngân hàng", tu: 4100, den: 5400, yeu: "Số tổng hợp lại, chưa đối chiếu báo cáo gốc. Mục tiêu thường được sửa theo giá.", nhom: "du-bao" },
  { ten: "Vàng của Mỹ bảo chứng 20% tiền cơ sở", tu: (TIEN_CO_SO * 0.2) / VANG_MY_OZ, yeu: "Tỷ lệ 20% là tự chọn, đô la không còn đổi được ra vàng.", nhom: "gia-dinh" },
  { ten: "Vàng của Mỹ bảo chứng 40% tiền cơ sở", tu: (TIEN_CO_SO * 0.4) / VANG_MY_OZ, yeu: "Như trên, chỉ khác tỷ lệ.", nhom: "gia-dinh" },
  { ten: "Vàng của Mỹ bảo chứng 100% tiền cơ sở", tu: TIEN_CO_SO / VANG_MY_OZ, yeu: "Trả lời câu “cần giá nào nếu…”, không phải “vàng đáng giá bao nhiêu”.", nhom: "gia-dinh" },
];
