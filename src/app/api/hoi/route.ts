import type { NextRequest } from "next/server";
import { hoiFinlo } from "@/lib/hoi-finlo";

// Khung Hỏi Finlo gọi vào đây: /api/hoi?q=FPT. Trả lời từ số liệu tổng hợp đã lưu đệm, không gọi AI.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    const kq = await hoiFinlo(q);
    return Response.json(kq, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } });
  } catch {
    return Response.json({ loi: "Chưa lấy được dữ liệu, thử lại sau ít phút." }, { status: 502 });
  }
}
