import { connection } from "next/server";
import { layGoiBangGia } from "@/lib/bang-gia-luu";
import { layBangGia } from "@/lib/mofi";

// Trình duyệt gọi route này mỗi phút để làm mới bảng giá.
// Trang Bảng giá gọi ?gon=1 (mỗi mã một mảng, xem moGoiBangGia); không có thì trả đủ tên cột cho các trang khác và MCP.
export async function GET(req: Request) {
  // Không dựng sẵn lúc build: server build của Vercel tải dữ liệu Mofi rất chậm
  await connection();
  const dau = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" };
  try {
    if (new URL(req.url).searchParams.has("gon"))
      return new Response(await layGoiBangGia(), { headers: { ...dau, "Content-Type": "application/json; charset=utf-8" } });
    return Response.json(await layBangGia(), { headers: dau });
  } catch {
    return Response.json({ loi: "Không lấy được dữ liệu" }, { status: 502 });
  }
}
