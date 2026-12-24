// Dữ liệu trang Bộ lọc tính một lần mỗi phút rồi dùng chung cho mọi người xem.
// Trước đây mỗi lượt mở đều ghép lại hơn 1.500 mã, đông người là chậm.
import { dongGoi, lamGon, locDong, MAU_DAU, taoDongLoc, TRONG } from "@/lib/bo-loc";
import { luuChung } from "@/lib/luu-chung";
import { layBangGia, layNganh, layTaiChinhToanThiTruong } from "@/lib/mofi";

const NUA_PHUT = 30_000;

// Toàn thị trường, để sẵn dạng chuỗi JSON: trả thẳng cho trình duyệt, không phải tạo lại mỗi lượt gọi
export const layGoiBoLoc = luuChung("gói bộ lọc", NUA_PHUT, async (): Promise<string> => {
  const [bangGia, tc, nganh] = await Promise.all([layBangGia(), layTaiChinhToanThiTruong(), layNganh()]);
  return JSON.stringify(dongGoi(bangGia.phien, taoDongLoc(bangGia.coPhieu, tc, nganh)));
});

// Phần gửi kèm trang: chỉ các mã thoả bộ lọc mẫu ban đầu
export const layBoLocDau = luuChung("bộ lọc ban đầu", NUA_PHUT, async () => {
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
});
