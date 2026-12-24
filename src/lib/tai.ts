// Giới hạn thời gian cứng cho mọi lượt gọi ra ngoài: quá hạn là chắc chắn trả lỗi, kể cả khi kết nối đứt lửng giữa chừng.
// Ngày 24/12/2026 máy chủ mất mạng một lúc, vài lượt gọi không bao giờ kết thúc nên mọi trang chờ chung lượt đó treo mãi.

export const UA_FINLO = "FinloBot/1.0 (+https://www.finlo.id.vn)";

export async function voiHan<T>(ms: number, ten: string, viec: (tinHieu: AbortSignal) => Promise<T>): Promise<T> {
  const huy = new AbortController();
  let hen: ReturnType<typeof setTimeout> | undefined;
  const het = new Promise<never>((_, loi) => {
    hen = setTimeout(() => {
      const e = new Error(`Quá ${ms} ms: ${ten}`);
      loi(e);
      huy.abort(e);
    }, ms);
  });
  try {
    return await Promise.race([viec(huy.signal), het]);
  } finally {
    clearTimeout(hen);
  }
}

// doc: đọc nội dung ngay trong hạn, vì kết nối có thể đứt sau khi đã nhận tiêu đề
export function tai<T>(url: string, ms: number, doc: (r: Response) => T | Promise<T>, tuyChon: RequestInit = {}): Promise<T> {
  return voiHan(ms, url.split("?")[0], async (signal) => doc(await fetch(url, { ...tuyChon, signal })));
}
