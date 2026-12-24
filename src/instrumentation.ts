// Next.js gọi register một lần khi máy chủ khởi động
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { ghiNhoNgoaiLuotXem } = await import("@/lib/luu-chung");
  ghiNhoNgoaiLuotXem();
  const { chayDongHo } = await import("@/lib/dong-ho");
  await chayDongHo();
}
