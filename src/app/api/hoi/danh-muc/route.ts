import type { NextRequest } from "next/server";
import { chamDanhMuc, type MucDanhMucGui } from "@/lib/hoi-finlo";

// Hỏi Finlo chấm danh mục cá nhân. Danh mục nằm trong trình duyệt người dùng, chỉ gửi lên lúc hỏi; máy chủ không lưu, không ghi log.
export async function POST(req: NextRequest) {
  let than: { ds?: unknown; cau?: unknown };
  try {
    than = await req.json();
  } catch {
    return Response.json({ loi: "Dữ liệu danh mục không hợp lệ." }, { status: 400 });
  }
  const ds: MucDanhMucGui[] = (Array.isArray(than.ds) ? than.ds : []).slice(0, 50).flatMap((d: Partial<MucDanhMucGui> | null) =>
    d && typeof d.ma === "string" && /^[A-Z0-9]{1,10}$/.test(d.ma) && Number.isFinite(d.kl) && d.kl! > 0 && Number.isFinite(d.giaVon) && d.giaVon! > 0 ? [{ ma: d.ma, kl: d.kl!, giaVon: d.giaVon! }] : [],
  );
  if (!ds.length) return Response.json({ loi: "Danh mục đang trống." }, { status: 400 });
  const cau = typeof than.cau === "string" ? than.cau.trim().slice(0, 200) : undefined;
  try {
    const kq = await chamDanhMuc(ds, cau || undefined);
    return Response.json(kq, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ loi: "Chưa lấy được dữ liệu, thử lại sau ít phút." }, { status: 502 });
  }
}
