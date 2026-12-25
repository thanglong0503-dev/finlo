// Làm mới sẵn các bảng dùng chung, không đợi có người vào mới tải. Đồng hồ máy chủ (lib/dong-ho.ts) gọi mỗi phút.
// Bảng nào còn mới thì luuChung bỏ qua, nên gọi đều không tốn thêm lượt hỏi nguồn.

import { layBaoChi } from "@/lib/bao-chi";
import { layBoLocDau, layGoiBoLoc } from "@/lib/bo-loc-luu";
import { layCaMapBtc } from "@/lib/ca-map";
import { laNgayGiaoDich, ngayVN } from "@/lib/lich-nghi";
import { choSoMoi } from "@/lib/luu-chung";
import { layBangGia, layBangTienSo, layBangVang, layChiSo, layLogo, layNganh, layTienSo, layTin } from "@/lib/mofi";
import { layDanhSachKhac } from "@/lib/ro-ma";
import { layTheGioi } from "@/lib/the-gioi";
import { layMuaAltcoin, layTamLy, layThiTruongTienSo } from "@/lib/tien-so";

// Giá trong phiên đổi mỗi phút (Mofi có ảnh chụp 09:00–15:30)
const TRONG_PHIEN = [layBangGia, layChiSo];
// Còn lại năm phút một lần là đủ: số hết hạn chưa quá 6 phút vẫn đưa ngay cho người xem
const TAT_CA = [
  ...TRONG_PHIEN,
  layDanhSachKhac,
  layNganh,
  layTin,
  layLogo,
  layBoLocDau,
  layGoiBoLoc,
  layBangVang,
  layTienSo,
  layBangTienSo,
  layThiTruongTienSo,
  layTamLy,
  layTheGioi,
  () => layBaoChi([]),
  layCaMapBtc,
  layMuaAltcoin,
];

function gioCoGiaMoi() {
  const giay = Date.now() / 1000;
  const phut = Math.floor(((giay + 7 * 3600) % 86400) / 60);
  return laNgayGiaoDich(ngayVN(giay)) && phut >= 8 * 60 + 55 && phut <= 15 * 60 + 40;
}

// Làm lần lượt để không giành CPU với người đang xem; nguồn nào hỏng thì bỏ qua nguồn đó
export async function giuAm(du: boolean) {
  if (!du && !gioCoGiaMoi()) return;
  await choSoMoi(async () => {
    for (const lay of du ? TAT_CA : TRONG_PHIEN) await lay().catch(() => null);
  });
}
