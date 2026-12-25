// Mofi nối hai nguồn giá tại ngày này: phần trước chưa điều chỉnh các lần chia tách, cổ tức về sau, nên giá rơi giả
// (TCB −35%, FPT −9,5%). Nhân lại phần trước cho liền mạch, coi như phiên đó mở cửa bằng giá đóng cửa phiên trước.
const NGAY_NOI = Date.parse("2023-05-04T00:00:00+07:00") / 1000;
const CACH_TOI_DA = 365 * 86400;
const NGUONG = 0.98;

type Gia = { time: number; open: number; high: number; low: number; close: number };

export function noiMachGia<T extends Gia>(nen: T[]): T[] {
  const j = nen.findIndex((x) => x.time >= NGAY_NOI);
  // Cách nhau hàng năm là mã cũ đã huỷ niêm yết được cấp lại cho công ty khác, không phải chỗ nối
  const lienKe = j > 0 && nen[j].time - nen[j - 1].time < CACH_TOI_DA;
  const k = lienKe ? nen[j].open / nen[j - 1].close : 1;
  // Chia tách, cổ tức chỉ kéo giá cũ xuống, nên mở cửa tăng là tăng thật. Giảm dưới 2% cũng gần như luôn là giảm thật:
  // đo trên 150 mã so với giá VPS, ngưỡng này cho sai số trung bình thấp (0,5%), nắn hết thì sai 1%.
  const nhan = k > 0 && k <= NGUONG ? k : 1;
  return nen.map((x, i) => {
    const h = i < j ? nhan : 1;
    // Nguồn làm tròn lệch nên có nến giá cao nhất lại thấp hơn giá đóng cửa
    return { ...x, open: x.open * h, close: x.close * h, high: Math.max(x.open, x.high, x.low, x.close) * h, low: Math.min(x.open, x.high, x.low, x.close) * h };
  });
}
