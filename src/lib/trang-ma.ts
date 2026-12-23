// Phần dữ liệu riêng của một mã cho trang cổ phiếu, cắt sẵn từ các bảng toàn thị trường.
// Lấy nguyên bảng 1.500 mã ra khỏi bộ đệm ở mỗi lượt xem rất tốn sức; bản cắt sẵn chỉ vài trăm byte.
import { cacheLife } from "next/cache";
import { layBaoChi } from "@/lib/bao-chi";
import { layBangGia, layLogo, layNganh, layTaiChinhToanThiTruong, layTin, MOT_PHUT } from "@/lib/mofi";

export async function layMaTomTat(ma: string) {
  "use cache: remote";
  cacheLife(MOT_PHUT);
  const [bangGia, nganh, logo] = await Promise.all([layBangGia(), layNganh().catch(() => null), layLogo().catch(() => ({}) as Record<string, string>)]);
  const cp = bangGia.coPhieu.find((c) => c.ma === ma);
  if (!cp) return null;
  // Ngành theo phân loại của Mofi (đầy đủ hơn nhãn ngành của Sở), kèm P/E trung vị ngành để so sánh
  const khoaNganh = nganh?.maNganh[ma] ?? null;
  return {
    cp,
    phien: bangGia.phien,
    khoaNganh,
    tenNganh: (khoaNganh ? nganh?.ten[khoaNganh] : cp.nganh) ?? null,
    peNganh: khoaNganh ? (nganh?.pe[khoaNganh] ?? null) : null,
    logo: logo[ma] ?? null,
  };
}

export async function layLnstMa(ma: string): Promise<number | null> {
  "use cache: remote";
  cacheLife("hours");
  return (await layTaiChinhToanThiTruong())[ma]?.lnst ?? null;
}

export async function layTinMa(ma: string) {
  "use cache: remote";
  cacheLife("hours");
  return (await layTin()).tin.filter((t) => t.ma === ma).slice(0, 8);
}

// Tin báo chí có nhắc tới mã (tiêu đề hoặc tóm tắt)
export async function layBaoChiMa(ma: string) {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const { coPhieu } = await layBangGia();
  return (await layBaoChi(coPhieu.map((c) => c.ma))).filter((b) => b.ma.includes(ma)).slice(0, 6);
}
