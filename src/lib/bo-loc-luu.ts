// Dữ liệu trang Bộ lọc tính một lần mỗi phút rồi dùng chung cho mọi người xem.
// Trước đây mỗi lượt mở đều ghép lại hơn 1.500 mã, đông người là chậm.
import { cacheLife } from "next/cache";
import { dongGoi, lamGon, locDong, MAU_DAU, taoDongLoc, TRONG } from "@/lib/bo-loc";
import { layBangGia, layNganh, layTaiChinhToanThiTruong, MOT_PHUT } from "@/lib/mofi";

// Toàn thị trường, để sẵn dạng chuỗi JSON: trả thẳng cho trình duyệt, không phải tạo lại mỗi lượt gọi
export async function layGoiBoLoc(): Promise<string> {
  "use cache: remote";
  cacheLife(MOT_PHUT);
  const [bangGia, tc, nganh] = await Promise.all([layBangGia(), layTaiChinhToanThiTruong(), layNganh()]);
  return JSON.stringify(dongGoi(bangGia.phien, taoDongLoc(bangGia.coPhieu, tc, nganh)));
}

// Phần gửi kèm trang: chỉ các mã thoả bộ lọc mẫu ban đầu
export async function layBoLocDau() {
  "use cache: remote";
  cacheLife(MOT_PHUT);
  const [bangGia, tc, nganh] = await Promise.all([layBangGia(), layTaiChinhToanThiTruong(), layNganh()]);
  const tatCa = taoDongLoc(bangGia.coPhieu, tc, nganh);
  return {
    phien: bangGia.phien,
    tong: tatCa.length,
    dong: locDong(tatCa, { ...TRONG, ...MAU_DAU.dk }).map(lamGon),
    dsNganh: Object.entries(nganh.ten)
      .map(([khoa, ten]) => ({ khoa, ten }))
      .sort((a, b) => a.ten.localeCompare(b.ten, "vi")),
  };
}
