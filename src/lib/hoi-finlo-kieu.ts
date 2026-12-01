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
  | { loai: "ai"; noiDung: string; link?: { nhan: string; href: string } };

export type KetQuaHoi = { traLoi: TraLoi[]; goiY: string[]; capNhat: string };
