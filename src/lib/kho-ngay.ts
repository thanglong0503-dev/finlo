// Kho dữ liệu đổi mỗi ngày (bản tin, quét tín hiệu, khuyến nghị…) giữ trong bộ nhớ máy chủ.
// File trong src/data chỉ là bản dự phòng đóng gói lúc dựng web. Bản mới hơn được nạp vào đây lúc web đang chạy
// (kho-ngay-dong-bo.ts lấy từ nhánh du-lieu trên GitHub, quet-dung-gio.ts tự tính sau phiên) nên không phải dựng lại web.
// Trang dùng docKho phải chạy lúc có người xem (await connection() hoặc hàm "use cache"), đừng gọi ở đầu file.

import type { KetQuaBanTin, KetQuaDongTien } from "@/lib/cuoi-phien";
import type { DuLieuKhuyenNghi } from "@/lib/khuyen-nghi";
import type { KetQuaBatDay } from "@/lib/quet-bat-day";
import type { KetQuaQuetTinHieu } from "@/lib/quet-tin-hieu";

export type KhoVang = {
  ngay: string[];
  gia: Record<string, Record<string, { mua: (number | null)[]; ban: (number | null)[] }>>;
  theGioi: { vndLuong: (number | null)[] };
};

export type Kho = {
  "ban-tin": KetQuaBanTin;
  "bat-day": KetQuaBatDay;
  "dong-tien-ngoai": KetQuaDongTien;
  "quet-tin-hieu": KetQuaQuetTinHieu;
  "khuyen-nghi": DuLieuKhuyenNghi;
  "vang-trong-nuoc": KhoVang;
};
export type TenKho = keyof Kho;

// globalThis: phần khởi động máy chủ và các trang là những gói mã khác nhau, chỉ gặp nhau ở đây
const g = globalThis as typeof globalThis & { __khoNgay?: Partial<Kho> };
const kho = (g.__khoNgay ??= {});

// goc: file đóng gói sẵn, dùng khi chưa có bản mới hơn
export const docKho = <T extends TenKho>(ten: T, goc: unknown): Kho[T] => (kho[ten] as Kho[T] | undefined) ?? (goc as Kho[T]);

export function ghiKho<T extends TenKho>(ten: T, duLieu: Kho[T]) {
  kho[ten] = duLieu;
}

// Bảng tra dựng từ dữ liệu trong kho: chỉ tính lại khi kho có bản mới
export function nhoTheo<A extends object, B>(tinh: (a: A) => B) {
  const nho = new WeakMap<A, B>();
  return (a: A): B => {
    if (!nho.has(a)) nho.set(a, tinh(a));
    return nho.get(a)!;
  };
}

// Ít mã hơn nghĩa là nguồn dữ liệu đang lỗi, không ghi đè kết quả cũ
export const SO_MA_TOI_THIEU = 100;
// Làm tròn để file gọn và không đổi vì những chữ số lẻ vô nghĩa
export const lamTron = (_: string, v: unknown) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v);
