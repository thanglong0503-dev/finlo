import type { NextRequest } from "next/server";
import { layBangGia, layBangVang } from "@/lib/mofi";

// Giá gọn của vài mã cho phần Báo giá: /api/gia-ma?ma=FPT,VNM&vang=1
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const ma = new Set((q.get("ma") ?? "").toUpperCase().split(",").filter((x) => /^[A-Z0-9]{1,10}$/.test(x)).slice(0, 60));
  try {
    const [bang, vang] = await Promise.all([ma.size ? layBangGia() : null, q.get("vang") ? layBangVang() : null]);
    const sjc = vang?.thuongHieu.map((t) => t.gia["mieng-luong"]?.ban).filter((x): x is number => !!x && x > 0) ?? [];
    return Response.json(
      {
        gia: Object.fromEntries((bang?.coPhieu ?? []).filter((c) => ma.has(c.ma) && c.gia > 0).map((c) => [c.ma, c.gia])),
        // Vàng miếng: tiệm đang bán rẻ nhất
        ...(vang ? { vang: { "THE-GIOI": vang.theGioi.usdOz, ...(sjc.length ? { SJC: Math.min(...sjc) } : {}) } } : {}),
      },
      { headers: { "Cache-Control": "private, max-age=20" } },
    );
  } catch {
    return Response.json({ loi: "Chưa lấy được giá" }, { status: 502 });
  }
}
