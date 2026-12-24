// Đồng hồ chạy suốt cùng máy chủ (Vibe Host giữ máy chủ luôn mở): lấy dữ liệu mới từ GitHub, quét sau phiên đúng giờ,
// và mở sẵn vài trang nặng sau khi khởi động để người đầu tiên không phải chờ.

import { randomUUID } from "node:crypto";
import { dongBoKho } from "@/lib/kho-ngay-dong-bo";

const NHIP = 5 * 60_000;
const TRANG_MO_SAN = ["/", "/tai-san-so", "/bo-loc", "/bang-gia", "/vi-mo"];

const g = globalThis as typeof globalThis & { __khoaNoiBo?: string; __dongHo?: ReturnType<typeof setInterval> };
const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));
const goc = () => `http://127.0.0.1:${process.env.PORT || 3000}`;

let nhip = 0;
// Nửa tiếng ghi một dòng vào log của máy chủ, để có số mà xem khi web chậm
function ghiSucKhoe() {
  if (nhip++ % 6) return;
  const m = process.memoryUsage();
  console.log(`[sức khoẻ] chạy ${Math.round(process.uptime() / 60)} phút, RAM ${m.rss >> 20} MB, heap ${m.heapUsed >> 20} MB, node ${process.version}`);
}

async function mot() {
  ghiSucKhoe();
  await dongBoKho();
  await fetch(`${goc()}/noi-bo/quet`, { method: "POST", cache: "no-store", headers: { "x-noi-bo": g.__khoaNoiBo! }, signal: AbortSignal.timeout(60_000) });
}

export async function chayDongHo() {
  if (g.__dongHo) return;
  g.__khoaNoiBo = randomUUID();
  g.__dongHo = setInterval(() => void mot().catch(() => {}), NHIP);
  // Nạp dữ liệu mới trước khi nhận khách, nhưng không để GitHub chậm giữ chân máy chủ
  await Promise.race([dongBoKho(), cho(5000)]);
  setTimeout(async () => {
    for (const t of TRANG_MO_SAN) await fetch(goc() + t, { cache: "no-store", signal: AbortSignal.timeout(30_000) }).then((r) => r.text()).catch(() => {});
    await mot().catch(() => {});
  }, 3000);
}
