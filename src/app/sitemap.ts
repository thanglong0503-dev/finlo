import type { MetadataRoute } from "next";
import finRating from "@/data/fin-rating.json";
import { MENU } from "@/lib/menu";
import { DS_NGOAI } from "@/lib/nuoc-ngoai";
import { THUAT_NGU } from "@/lib/thuat-ngu";

// Sơ đồ trang cho Google: các trang trong menu, trang của từng mã cổ phiếu và từ điển thuật ngữ.
// Danh sách mã lấy từ kết quả Fin Rating (quét mỗi tuần), không gọi Mofi lúc tạo sitemap.
export const GOC = "https://www.finlo.id.vn";

export default function sitemap(): MetadataRoute.Sitemap {
  const capNhat = new Date(finRating.ngay * 1000);
  const trang = ["/", ...new Set(MENU.map((m) => m.href).filter((h) => h.startsWith("/") && !h.includes("?") && !h.includes("#")))];
  const ma = [...new Set((finRating.ds as { ma: string }[]).map((d) => d.ma))].sort();
  return [
    ...trang.map((h) => ({ url: GOC + (h === "/" ? "" : h), changeFrequency: "daily" as const, priority: h === "/" ? 1 : 0.8 })),
    ...ma.flatMap((m) => [
      { url: `${GOC}/co-phieu/${m}`, lastModified: capNhat, changeFrequency: "daily" as const, priority: 0.7 },
      { url: `${GOC}/co-phieu/${m}/phan-tich`, lastModified: capNhat, changeFrequency: "weekly" as const, priority: 0.5 },
      { url: `${GOC}/co-phieu/${m}/fin-rating`, lastModified: capNhat, changeFrequency: "weekly" as const, priority: 0.5 },
    ]),
    ...DS_NGOAI.map((x) => ({ url: `${GOC}/co-phieu-nuoc-ngoai/${x.ma}`, changeFrequency: "weekly" as const, priority: 0.4 })),
    ...THUAT_NGU.map((t) => ({ url: `${GOC}/thuat-ngu/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
