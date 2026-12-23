import { connection } from "next/server";
import { type GoiBoLoc, moGoi } from "@/lib/bo-loc";
import { layGoiBoLoc } from "@/lib/bo-loc-luu";

// Dữ liệu bộ lọc (giá trong phiên + chỉ số tài chính) để trang bộ lọc làm mới mỗi phút
// Trang bộ lọc gọi ?gon=1 (mỗi mã một mảng, xem moGoi); không có thì trả đủ tên cột cho MCP của Finlo
export async function GET(req: Request) {
  await connection();
  try {
    const chuoi = await layGoiBoLoc();
    if (!new URL(req.url).searchParams.has("gon")) {
      const g = JSON.parse(chuoi) as GoiBoLoc;
      return Response.json({ phien: g.phien, dong: moGoi(g) }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
    }
    return new Response(chuoi, {
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
    });
  } catch {
    return Response.json({ loi: "Không lấy được dữ liệu" }, { status: 502 });
  }
}
