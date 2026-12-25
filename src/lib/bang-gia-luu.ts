// Bảng giá để sẵn dạng chuỗi JSON: trả thẳng cho trình duyệt, không phải tạo lại hơn 1.500 mã ở mỗi lượt mở.
// Bảng giá đổi thì mới tạo lại chuỗi, nên gói này không bao giờ cũ hơn số trên trang.
import { dongGoiBangGia } from "@/lib/bang-gia-goi";
import { choSoMoi } from "@/lib/luu-chung";
import { layBangGia, layLogo, type BangGia } from "@/lib/mofi";

let goi: { cua: BangGia; coLogo: boolean; chuoi: string } | null = null;

export async function layGoiBangGia(): Promise<string> {
  const [bangGia, logo] = await choSoMoi(() => Promise.all([layBangGia(), layLogo().catch(() => ({}) as Record<string, string>)]));
  const coLogo = Object.keys(logo).length > 0;
  if (goi?.cua !== bangGia || goi.coLogo !== coLogo) goi = { cua: bangGia, coLogo, chuoi: JSON.stringify(dongGoiBangGia(bangGia, logo)) };
  return goi.chuoi;
}
