// Kiểu dữ liệu câu trả lời của khung Hỏi Finlo, dùng chung cho máy chủ (lib/hoi-finlo.ts) và giao diện (components/HoiFinlo.tsx)
import type { NhanDinh } from "@/lib/ket-luan";

export type TheMaHoi = {
  ma: string;
  ten: string;
  san: string;
  nganh: string | null;
  tenNganh: string | null;
  gia: number;
  phanTram: number | null;
  finRating: number;
  diemTichSan: number;
  diemDauCo: number;
  // Vị trí trong hai danh sách của trang Kết luận (null: chưa đủ điều kiện)
  hangTichSan: number | null;
  hangDauCo: number | null;
  dongThuan: { tot: number; xau: number };
  nhanDinh: NhanDinh[];
};

export type DongDanhSach = { ma: string; ten: string; gia: number; phanTram: number | null; chiSo: string; finRating: number; tot: number; xau: number };

export type TraLoi =
  | { loai: "the"; the: TheMaHoi; loiDan?: string }
  | { loai: "so-sanh"; the: TheMaHoi[] }
  | { loai: "danh-sach"; tieuDe: string; moTa: string; tenChiSo: string; ds: DongDanhSach[]; xemThem?: { nhan: string; href: string } }
  | { loai: "gia"; ma: string; ten: string; san: string; gia: number; phanTram: number | null; loiDan: string }
  | { loai: "chu"; noiDung: string; link?: { nhan: string; href: string } }
  // Đoạn do Gemini viết từ số liệu Finlo (chỉ có khi máy chủ đặt GEMINI_API_KEY)
  | { loai: "ai"; noiDung: string; link?: { nhan: string; href: string } }
  // Chấm danh mục cá nhân (danh mục chỉ gửi lên khi người dùng hỏi, máy chủ không lưu)
  | { loai: "danh-muc"; tong: TongDanhMuc; dong: DongDanhMucHoi[]; nganh: { ten: string; tyTrong: number }[]; luuY: LuuYDanhMuc[]; canBang?: { lyDo: string; ds: DongDanhSach[] } }
  // Danh sách bài báo / tin doanh nghiệp tìm theo mã, tên người, công ty hoặc chủ đề
  | { loai: "tin"; tieuDe: string; moTa: string; ds: TinHoi[]; xemThem?: { nhan: string; href: string } }
  | { loai: "giai-thich-diem"; g: GiaiThichDiem }
  | { loai: "tai-chinh"; t: TaiChinhHoi };

export type TinHoi = { tieuDe: string; link: string | null; nguon: string; luc: string; ma: string[] };

export type GiaiThichDiem = {
  ma: string;
  diemCu: number;
  diemMoi: number;
  hangCu: number;
  hangMoi: number;
  truc: { ten: string; trongSo: number; cu: number; moi: number }[];
  chiTieuDoi: { ten: string; truc: string; cu: string; moi: string; diemCu: number; diemMoi: number }[];
  manh: { ten: string; giaTri: string; diem: number }[];
  yeu: { ten: string; giaTri: string; diem: number }[];
};

// Kết quả kinh doanh các quý gần nhất (tỷ đồng) và vài chỉ số 4 quý
export type TaiChinhHoi = {
  ma: string;
  ten: string;
  quy: { ky: string; doanhThu: number | null; loiNhuan: number | null; dtCungKy: number | null; lnCungKy: number | null }[];
  chiSo: { ten: string; giaTri: string }[];
  nhanDoanhThu: string; // ngân hàng: "Tổng thu nhập hoạt động"
};

export type DongDanhMucHoi = {
  ma: string;
  ten: string;
  tyTrong: number; // % giá trị danh mục theo giá hiện tại
  laiLo: number | null; // % so với giá vốn
  gia: number;
  phanTram: number | null;
  finRating: number | null; // null: mã chưa được chấm
  chenhTuan: number | null; // Fin Rating đổi so với lần chấm trước
  hangTichSan: number | null;
  hangDauCo: number | null;
  tot: number;
  xau: number;
  dinhGia: number | null; // % giá trị ước tính cao hơn giá (âm: giá đang cao hơn)
};

export type TongDanhMuc = { soMa: number; laiLo: number | null; finRatingTb: number | null; soTot: number; soCanhBao: number };
export type LuuYDanhMuc = { muc: "tot" | "xau" | "trung"; cau: string };

export type KetQuaHoi = { traLoi: TraLoi[]; goiY: string[]; capNhat: string };
