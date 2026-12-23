import type { Nen } from "@/lib/mofi";

// Hơn 1 năm một chút: đủ cho khung mặc định 1N mà trang không phải mang cả chục năm nến
const SO_NGAY = 460;

// Phần nến gửi kèm trang và đường dẫn lấy đủ lịch sử (bỏ trống nếu phần gửi kèm đã là tất cả).
// conNua: nguồn còn nến cũ hơn phần nen đưa vào.
export function nenChoBieuDo(nen: Nen[], nguonDayDu: string, conNua = false): { nenGanDay: Nen[]; nguonDayDu?: string } {
  const moc = (nen.at(-1)?.time ?? 0) - SO_NGAY * 86400;
  const nenGanDay = nen.filter((x) => x.time >= moc);
  return !conNua && nenGanDay.length === nen.length ? { nenGanDay } : { nenGanDay, nguonDayDu };
}

// Chuỗi dài nhiều năm: giữ mọi điểm của 250 phiên gần nhất, trước đó mỗi tuần một điểm.
// Màn hình không đủ rộng để thấy khác biệt nhưng dữ liệu nhẹ đi nhiều lần.
export function thuaDan<T>(ds: T[], giu = 250, buoc = 5): T[] {
  const moc = ds.length - giu;
  return ds.filter((_, i) => i >= moc || (moc - i) % buoc === 0 || i === 0);
}
