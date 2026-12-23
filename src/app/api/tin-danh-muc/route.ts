import type { NextRequest } from "next/server";
import { layTinDanhMuc } from "@/lib/tin-danh-muc";

// Bản tin riêng cho các mã người dùng giữ hoặc theo dõi: /api/tin-danh-muc?ma=FPT,VNM. Chỉ nhận tên mã, không nhận khối lượng hay giá vốn.
export async function GET(req: NextRequest) {
  const ma = [...new Set((req.nextUrl.searchParams.get("ma") ?? "").toUpperCase().split(","))].filter((x) => /^[A-Z0-9]{3,10}$/.test(x)).slice(0, 40);
  if (!ma.length) return Response.json({ loi: "Thiếu mã" }, { status: 400 });
  try {
    return Response.json(await layTinDanhMuc(ma), { headers: { "Cache-Control": "private, max-age=60" } });
  } catch {
    return Response.json({ loi: "Chưa lấy được dữ liệu" }, { status: 502 });
  }
}
