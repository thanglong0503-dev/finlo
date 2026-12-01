// Gọi Google Gemini cho khung Hỏi Finlo. Khoá đọc từ biến môi trường GEMINI_API_KEY (đặt trên máy chủ, không bao giờ để trong mã
// hay gửi xuống trình duyệt). Không có khoá, lỗi hoặc quá giới hạn thì trả null để Hỏi Finlo dùng cách trả lời theo quy tắc.

// Gemini 3.5 Flash-Lite: gói miễn phí cho 15 lượt/phút, 500 lượt/ngày (đủ rộng cho Hỏi Finlo)
const MO_HINH = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const TOI_DA_MOI_PHUT = Number(process.env.GEMINI_TOI_DA_MOI_PHUT || 15);
const TOI_DA_MOI_NGAY = Number(process.env.GEMINI_TOI_DA_MOI_NGAY || 500);
// Dòng 2.x cần tắt suy luận bằng thinkingBudget; dòng 3.x mặc định suy luận tối thiểu và bỏ qua temperature
const DONG_CU = /^gemini-2/.test(MO_HINH);

// Đếm lượt trên máy chủ để dừng trước khi Google từ chối. Hạn mức ngày của Google tính lại lúc 0 giờ giờ Thái Bình Dương.
const NGAY_GOOGLE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" });
let phut = 0;
let demPhut = 0;
let ngay = "";
let demNgay = 0;
function conLuot() {
  const bayGio = Date.now();
  const p = Math.floor(bayGio / 60000);
  if (p !== phut) {
    phut = p;
    demPhut = 0;
  }
  const n = NGAY_GOOGLE.format(bayGio);
  if (n !== ngay) {
    ngay = n;
    demNgay = 0;
  }
  if (demPhut >= TOI_DA_MOI_PHUT || demNgay >= TOI_DA_MOI_NGAY) return false;
  demPhut++;
  demNgay++;
  return true;
}

export const coGemini = () => Boolean(process.env.GEMINI_API_KEY);

export async function goiGemini<T = string>(opt: {
  heThong: string;
  cauHoi: string;
  json?: object; // responseSchema: có thì trả về object đã parse
  nhietDo?: number;
  toiDaChu?: number;
}): Promise<T | null> {
  const khoa = process.env.GEMINI_API_KEY;
  if (!khoa || !conLuot()) return null;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MO_HINH}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": khoa },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opt.heThong }] },
        contents: [{ role: "user", parts: [{ text: opt.cauHoi }] }],
        generationConfig: {
          maxOutputTokens: opt.toiDaChu ?? 600,
          // Không cần suy luận dài cho việc phân loại câu hỏi và tóm tắt ngắn: nhanh và rẻ hơn
          ...(DONG_CU ? { temperature: opt.nhietDo ?? 0.2, thinkingConfig: { thinkingBudget: 0 } } : {}),
          ...(opt.json ? { responseMimeType: "application/json", responseSchema: opt.json } : {}),
        },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) {
      console.error("Gemini lỗi", r.status, (await r.text()).slice(0, 300));
      return null;
    }
    const d = await r.json();
    const chu: string = d?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (!chu) return null;
    return (opt.json ? JSON.parse(chu) : chu.trim()) as T;
  } catch (e) {
    console.error("Gemini không gọi được", String(e).slice(0, 200));
    return null;
  }
}
