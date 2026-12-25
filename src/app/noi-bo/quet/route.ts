import { connection } from "next/server";
import { choSoMoi } from "@/lib/luu-chung";
import { quetNeuDenGio } from "@/lib/quet-dung-gio";

// Chỉ để đồng hồ trong máy chủ (src/lib/dong-ho.ts) tự gọi: các hàm lưu đệm của Next chỉ chạy được bên trong một lượt gọi.
// Mã khoá sinh ngẫu nhiên mỗi lần khởi động và chỉ nằm trong bộ nhớ nên bên ngoài không gọi được.
export async function POST(req: Request) {
  await connection();
  const khoa = (globalThis as typeof globalThis & { __khoaNoiBo?: string }).__khoaNoiBo;
  if (!khoa || req.headers.get("x-noi-bo") !== khoa) return new Response(null, { status: 404 });
  return Response.json({ ketQua: await choSoMoi(() => quetNeuDenGio()) });
}
