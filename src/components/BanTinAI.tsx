import { connection } from "next/server";
import { tomTatBanTin } from "@/lib/ban-tin-ai";

// Chạy lúc có người xem (không chạy lúc build) để không tốn lượt Gemini mỗi lần triển khai
export async function BanTinAI({ ngay }: { ngay: string }) {
  await connection();
  const t = await tomTatBanTin(ngay);
  if (!t) return null;
  return (
    <div className="mt-4 max-w-3xl rounded-2xl border border-nhan/40 bg-nen-phu px-4 py-3">
      <p className="mb-1 text-[11px] font-semibold tracking-wide text-nhan uppercase">AI nhận định từ số liệu phiên</p>
      <p className="text-[15px] leading-relaxed">{t}</p>
    </div>
  );
}
