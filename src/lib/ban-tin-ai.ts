// AI tóm tắt bản tin cuối phiên: mỗi phiên chỉ gọi Gemini một lần rồi lưu đệm, ai đọc cũng dùng chung.
import { cacheLife } from "next/cache";
import duLieu from "@/data/ban-tin.json";
import { coGemini, goiGemini } from "@/lib/gemini";
import { docKho } from "@/lib/kho-ngay";

const dsBanTin = () => docKho("ban-tin", duLieu).ds;
const ty = (dong: number) => `${Math.round(dong / 1e9).toLocaleString("vi-VN")} tỷ`;
const pt = (x: number) => `${x > 0 ? "+" : ""}${x.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

export const banTinMoiNhat = () => dsBanTin()[0] ?? null;

function duLieuPhien(ngay: string) {
  const ds = dsBanTin();
  const b = ds.find((x) => x.ngay === ngay);
  if (!b) return null;
  const truoc = ds[ds.indexOf(b) + 1];
  return [
    `Phiên ${b.ngay}. ${b.tieuDe}.`,
    ...b.doan,
    `Chỉ số: ${b.chiSo.map((c) => `${c.ten} ${c.diem.toLocaleString("vi-VN")} (${pt(c.phanTram)})`).join(", ")}.`,
    truoc ? `Phiên trước (${truoc.ngay}): ${truoc.tieuDe}.` : "",
    `Mã giao dịch nhiều nhất: ${b.maGiaTri.map((m) => `${m.ma} ${pt(m.phanTram)} (${ty(m.giaTri)})`).join(", ")}.`,
    `Khối ngoại mua ròng nhiều: ${b.ngoai.muaRong.map((m) => m.ma).join(", ")}; bán ròng nhiều: ${b.ngoai.banRong.map((m) => m.ma).join(", ")}.`,
    `Tín hiệu kỹ thuật: ${(b.tinHieu ?? []).map((t) => `${t.ten} ${t.so} mã`).join(", ")}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function tomTatBanTinLuu(ngay: string): Promise<string> {
  "use cache: remote";
  cacheLife({ stale: 86400, revalidate: 86400 * 30, expire: 86400 * 60 });
  const d = duLieuPhien(ngay);
  const t = d
    ? await goiGemini<string>({
        heThong: `Bạn là biên tập viên thị trường của Finlo. Viết nhận định ngắn 3-4 câu bằng tiếng Việt về phiên giao dịch từ DỮ LIỆU, nêu điều đáng chú ý nhất (diễn biến chỉ số, thanh khoản so với bình quân, nhóm ngành dẫn dắt, khối ngoại), so với phiên trước nếu có.
Chỉ dùng số liệu trong DỮ LIỆU, không thêm tin tức, nguyên nhân hay dự đoán. Không khuyên mua bán. Không markdown, không gạch đầu dòng, không emoji.`,
        cauHoi: `DỮ LIỆU:\n${d}`,
        nhietDo: 0.3,
        toiDaChu: 400,
      })
    : null;
  // Không lưu đệm lỗi: lần sau thử lại
  if (!t) throw new Error("Gemini không trả lời");
  return t;
}

export async function tomTatBanTin(ngay: string): Promise<string | null> {
  if (!coGemini()) return null;
  return tomTatBanTinLuu(ngay).catch(() => null);
}
