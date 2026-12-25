// Tin báo chí tài chính từ nguồn RSS công khai (CafeF, Vietstock, VnEconomy).
// Chỉ lấy tiêu đề, thời gian, ảnh đại diện và liên kết về bài gốc; tự gắn mã cổ phiếu được nhắc tới.

import { cacheLife } from "next/cache";
import { luuChung } from "@/lib/luu-chung";
import { tai, UA_FINLO } from "@/lib/tai";

export type ChuyenMuc = "thi-truong" | "doanh-nghiep" | "phan-tich";

const NGUON: { url: string; ten: string; muc: ChuyenMuc }[] = [
  { url: "https://cafef.vn/thi-truong-chung-khoan.rss", ten: "CafeF", muc: "thi-truong" },
  { url: "https://vneconomy.vn/chung-khoan.rss", ten: "VnEconomy", muc: "thi-truong" },
  { url: "https://cafef.vn/doanh-nghiep.rss", ten: "CafeF", muc: "doanh-nghiep" },
  { url: "https://vietstock.vn/739/chung-khoan/giao-dich-noi-bo.rss", ten: "Vietstock", muc: "doanh-nghiep" },
  { url: "https://vietstock.vn/830/chung-khoan/co-phieu.rss", ten: "Vietstock", muc: "phan-tich" },
  { url: "https://vietstock.vn/582/nhan-dinh-phan-tich/phan-tich-co-ban.rss", ten: "Vietstock", muc: "phan-tich" },
  { url: "https://vietstock.vn/585/nhan-dinh-phan-tich/phan-tich-ky-thuat.rss", ten: "Vietstock", muc: "phan-tich" },
];

export type BaiBao = { tieuDe: string; link: string; luc: string; nguon: string; muc: ChuyenMuc; anh: string | null; ma: string[] };

const giai = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
// Nội dung của thẻ XML đầu tiên có tên này (tìm bằng vị trí chuỗi, không cần biểu thức chính quy)
const the = (item: string, ten: string) => {
  const dau = item.indexOf(`<${ten}`);
  if (dau < 0) return "";
  const mo = item.indexOf(">", dau);
  const dong = item.indexOf(`</${ten}>`, mo);
  return mo < 0 || dong < 0 ? "" : giai(item.slice(mo + 1, dong));
};

// Chữ viết tắt hay gặp trong tin nhưng trùng mã cổ phiếu: không gắn mã
const BO_QUA = new Set(["CEO", "HCM", "VND", "USD", "GDP", "CPI", "ETF", "IPO", "FDI", "VAT", "NHNN", "HOSE", "HNX", "TTCK", "CTCK", "BĐS", "KCN", "ESG", "AGM", "EPS", "ROE", "TOP", "SJC", "API", "APP", "VIP", "SME", "TCT", "UBND", "QĐ", "HĐQT", "NĐT", "VNI", "PGS", "IMF", "FED", "OPEC"]);

export async function layBaoChi(dsMa: string[]): Promise<BaiBao[]> {
  const coMa = new Set(dsMa);
  return (await layBaiBao()).map((b) => ({ ...b, ma: b.ma.filter((m) => coMa.has(m)).slice(0, 5) }));
}

const tinCu = new Map<string, BaiBao[]>(); // báo nào chập chờn thì dùng tin lần trước của báo đó

// Ở đây ma là mọi cụm 3 chữ in hoa; layBaoChi mới lọc theo danh sách mã
const layBaiBao = luuChung("tin báo chí", 15 * 60_000, async (): Promise<BaiBao[]> => {
  const ketQua = await Promise.all(
    NGUON.map(async (n) => {
      try {
        const xml = await tai(n.url, 8000, (r) => (r.ok ? r.text() : ""), { headers: { "user-agent": UA_FINLO } });
        const bai = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 30).map(([, item]): BaiBao => {
          const tieuDe = the(item, "title");
          const moTa = the(item, "description");
          const anh = moTa.match(/<img[^>]+src="([^"]+)"/)?.[1] ?? item.match(/<enclosure[^>]+url="([^"]+)"/)?.[1] ?? null;
          const chu = `${tieuDe} ${moTa.replace(/<[^>]+>/g, " ")}`;
          const ma = [...new Set(chu.match(/\b[A-Z][A-Z0-9]{2}\b/g) ?? [])].filter((m) => !BO_QUA.has(m));
          // Một số báo ghi năm 2 chữ số ("29 Oct 26"): đổi thành 4 chữ số để đọc đúng
          const luc = new Date(the(item, "pubDate").replace(/(\d{1,2} [A-Za-z]{3}) (\d{2}) /, "$1 20$2 "));
          return { tieuDe, link: the(item, "link"), luc: Number.isNaN(luc.getTime()) ? "" : luc.toISOString(), nguon: n.ten, muc: n.muc, anh, ma };
        });
        if (bai.length) tinCu.set(n.url, bai);
        return bai.length ? bai : (tinCu.get(n.url) ?? []);
      } catch {
        return tinCu.get(n.url) ?? [];
      }
    }),
  );
  const daCo = new Set<string>();
  const tatCa = ketQua
    .flat()
    .filter((b) => b.tieuDe && b.link && !daCo.has(b.link) && daCo.add(b.link))
    .sort((a, b) => b.luc.localeCompare(a.luc));
  if (!tatCa.length) throw new Error("không báo nào trả lời"); // để lượt sau thử lại
  return tatCa;
});

// Tìm tin theo từ khoá (tên người, công ty, chủ đề) qua RSS tìm kiếm công khai của Google News, dùng cho Hỏi Finlo.
// RSS chuyên mục ở trên chỉ có vài chục bài mới nhất nên thường không có tin về một người hay sự kiện cụ thể.
export type TinTimKiem = { tieuDe: string; link: string; luc: string; nguon: string };

export async function timTinTheoTuKhoa(tuKhoa: string): Promise<TinTimKiem[]> {
  "use cache: remote";
  cacheLife({ stale: 600, revalidate: 1800, expire: 7200 });
  const q = encodeURIComponent(`${tuKhoa} when:30d`);
  const doc = (r: Response) => {
    if (!r.ok) throw new Error(`Google News ${r.status}`);
    return r.text();
  };
  const xml = await tai(`https://news.google.com/rss/search?q=${q}&hl=vi&gl=VN&ceid=VN:vi`, 8000, doc, { headers: { "user-agent": UA_FINLO } });
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(([, item]) => {
    const nguon = the(item, "source");
    // Tiêu đề Google News có đuôi " - Tên báo": bỏ đi vì đã có cột nguồn
    const tieuDe = the(item, "title").replace(new RegExp(`\\s+-\\s+${nguon.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
    const luc = new Date(the(item, "pubDate"));
    return { tieuDe, link: the(item, "link"), luc: Number.isNaN(luc.getTime()) ? "" : luc.toISOString(), nguon: nguon || "Google News" };
  });
}
