// Gọi Google Gemini cho khung Hỏi Finlo. Khoá đọc từ biến môi trường GEMINI_API_KEY (đặt trên máy chủ, không bao giờ để trong mã
// hay gửi xuống trình duyệt). Không có khoá, lỗi hoặc quá giới hạn thì trả null để Hỏi Finlo dùng cách trả lời theo quy tắc.

const MO_HINH = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const TOI_DA_MOI_PHUT = Number(process.env.GEMINI_TOI_DA_MOI_PHUT || 30);

// Giới hạn số lần gọi mỗi phút trên một máy chủ, tránh vượt hạn mức miễn phí của Google khi bị gọi dồn dập
let phut = 0;
let dem = 0;
function conLuot() {
  const p = Math.floor(Date.now() / 60000);
  if (p !== phut) {
    phut = p;
    dem = 0;
  }
  return ++dem <= TOI_DA_MOI_PHUT;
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
          temperature: opt.nhietDo ?? 0.2,
          maxOutputTokens: opt.toiDaChu ?? 600,
          // Không cần suy luận dài cho việc phân loại câu hỏi và tóm tắt ngắn: nhanh và rẻ hơn
          thinkingConfig: { thinkingBudget: 0 },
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
