// Lấy dữ liệu mới từ nhánh du-lieu trên GitHub (các lịch chạy tự động đẩy vào đó) rồi nạp vào kho trong bộ nhớ.
// Chỉ nhận bản đúng cấu trúc và không cũ hơn bản đang dùng. Hỏng mạng hay GitHub lỗi thì web vẫn chạy với bản đang có.

import banTin from "@/data/ban-tin.json";
import batDay from "@/data/bat-day.json";
import dongTien from "@/data/dong-tien-ngoai.json";
import khuyenNghi from "@/data/khuyen-nghi.json";
import tinHieu from "@/data/quet-tin-hieu.json";
import vang from "@/data/vang-trong-nuoc.json";
import { docKho, ghiKho, type Kho, type TenKho } from "@/lib/kho-ngay";

const GOC = "https://raw.githubusercontent.com/thanglong0503-dev/finlo/du-lieu";
export const BAN_GOC: Record<TenKho, unknown> = {
  "ban-tin": banTin,
  "bat-day": batDay,
  "dong-tien-ngoai": dongTien,
  "quet-tin-hieu": tinHieu,
  "khuyen-nghi": khuyenNghi,
  "vang-trong-nuoc": vang,
};

// Mốc thời gian của từng loại, dạng so sánh được bằng < và >; dữ liệu sai cấu trúc trả ""
const MOC: { [T in TenKho]: (d: Kho[T]) => string } = {
  "ban-tin": (d) => d.ds[0].ngay,
  "bat-day": (d) => (d.ds.length && d.tinBan ? String(d.ngay).padStart(12, "0") : ""),
  "dong-tien-ngoai": (d) => (d.ma.length && d.nganh.length ? d.ngay : ""),
  "quet-tin-hieu": (d) => (d.ds.length ? String(d.ngay).padStart(12, "0") : ""),
  "khuyen-nghi": (d) => (d.bao.length ? d.capNhat : ""),
  "vang-trong-nuoc": (d) => (d.gia && d.theGioi.vndLuong.length === d.ngay.length ? d.ngay[d.ngay.length - 1] : ""),
};

export function mocCua<T extends TenKho>(ten: T, d: Kho[T]) {
  try {
    return MOC[ten](d) || "";
  } catch {
    return "";
  }
}

const etag = new Map<TenKho, string>();

async function dongBoMot<T extends TenKho>(ten: T) {
  const the = etag.get(ten);
  const r = await fetch(`${GOC}/${ten}.json`, {
    cache: "no-store",
    headers: { "User-Agent": "FinloBot/1.0 (+https://www.finlo.id.vn)", ...(the ? { "If-None-Match": the } : {}) },
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) return; // 304: chưa đổi; 404: nhánh chưa có file này
  const moi = (await r.json()) as Kho[T];
  const moc = mocCua(ten, moi);
  if (moc && moc >= mocCua(ten, docKho(ten, BAN_GOC[ten]))) ghiKho(ten, moi);
  const theMoi = r.headers.get("etag");
  if (theMoi) etag.set(ten, theMoi);
}

export async function dongBoKho() {
  await Promise.allSettled((Object.keys(BAN_GOC) as TenKho[]).map(dongBoMot));
}
