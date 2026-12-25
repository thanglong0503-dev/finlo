// Đồng hồ chạy suốt cùng máy chủ (Vibe Host giữ máy chủ luôn mở): lấy dữ liệu mới từ GitHub, quét sau phiên đúng giờ,
// và mở sẵn vài trang nặng sau khi khởi động để người đầu tiên không phải chờ.

import { randomUUID } from "node:crypto";
import { dongBoKho } from "@/lib/kho-ngay-dong-bo";

const NHIP = 5 * 60_000;
const NHIP_GIU_AM = 60_000;
const TRANG_MO_SAN = ["/", "/tai-san-so", "/bo-loc", "/bang-gia", "/vi-mo"];

const g = globalThis as typeof globalThis & { __khoaNoiBo?: string; __dongHo?: ReturnType<typeof setInterval> };
let luotGiuAm = 0;
let dangGiuAm = false;
const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));
const goc = () => `http://127.0.0.1:${process.env.PORT || 3000}`;

let nhip = 0;
// Nửa tiếng ghi một dòng vào log của máy chủ, để có số mà xem khi web chậm
function ghiSucKhoe() {
  if (nhip++ % 6) return;
  const m = process.memoryUsage();
  console.log(`[sức khoẻ] chạy ${Math.round(process.uptime() / 60)} phút, RAM ${m.rss >> 20} MB, heap ${m.heapUsed >> 20} MB, node ${process.version}`);
}

// Mỗi phút làm mới giá trong phiên, mỗi 5 phút làm mới mọi bảng dùng chung (lib/giu-am.ts)
async function giuAm() {
  if (dangGiuAm) return;
  dangGiuAm = true;
  const du = luotGiuAm++ % 5 === 0 ? "?du=1" : "";
  try {
    await fetch(`${goc()}/noi-bo/giu-am${du}`, { method: "POST", cache: "no-store", headers: { "x-noi-bo": g.__khoaNoiBo! }, signal: AbortSignal.timeout(120_000) });
  } catch {
    // lượt sau làm lại
  } finally {
    dangGiuAm = false;
  }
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
  setInterval(() => void giuAm(), NHIP_GIU_AM);
  // Nạp dữ liệu mới trước khi nhận khách, nhưng không để GitHub chậm giữ chân máy chủ
  await Promise.race([dongBoKho(), cho(5000)]);
  setTimeout(async () => {
    await giuAm();
    for (const t of TRANG_MO_SAN) await fetch(goc() + t, { cache: "no-store", signal: AbortSignal.timeout(30_000) }).then((r) => r.text()).catch(() => {});
    await mot().catch(() => {});
  }, 3000);
}
