import { connection } from "next/server";
import { giuAm } from "@/lib/giu-am";

// Chỉ để đồng hồ trong máy chủ (src/lib/dong-ho.ts) tự gọi, khoá như route noi-bo/quet
export async function POST(req: Request) {
  await connection();
  const khoa = (globalThis as typeof globalThis & { __khoaNoiBo?: string }).__khoaNoiBo;
  if (!khoa || req.headers.get("x-noi-bo") !== khoa) return new Response(null, { status: 404 });
  await giuAm(new URL(req.url).searchParams.has("du"));
  return new Response(null, { status: 204 });
}
