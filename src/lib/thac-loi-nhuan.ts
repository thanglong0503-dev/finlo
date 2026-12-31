import type { BaoCao } from "@/lib/mofi";
import { tim } from "@/lib/tai-chinh";

// Thác lợi nhuận: từ doanh thu, mỗi loại chi phí lấy đi bao nhiêu, cuối cùng cổ đông còn lại bao nhiêu.
// Mỗi bậc là hiệu của hai mốc có sẵn trong báo cáo (doanh thu, lợi nhuận gộp, trước thuế, sau thuế, công ty mẹ)
// nên tổng các bậc luôn khớp số cuối, không phụ thuộc dấu âm dương mà từng mẫu báo cáo ghi chi phí.

export type BacThac = {
  ten: string;
  gt: number; // tỷ đồng; bậc cộng trừ mang dấu, mốc là số luỹ kế
  loai: "moc" | "doi"; // moc: cột đứng từ 0; doi: phần tăng hoặc giảm
};
export type Thac = { ky: string; goc: number; tenGoc: string; bac: BacThac[]; laiVay: number | null };

type Ky = { ky: string; lay: (...ten: string[]) => number | null };

function cacKy(bc: BaoCao): Ky[] {
  const cong = (ds: (number | null)[] | undefined, can: number) => {
    if (!ds || ds.length < can || ds.some((x) => x == null)) return null;
    return (ds as number[]).reduce((s, x) => s + x, 0) / 1000; // triệu -> tỷ
  };
  const theo = (ky: string, cot: "q" | "n", so: number): Ky => ({
    ky,
    lay: (...ten) => cong(tim(bc, "kqkd", ...ten)?.[cot].slice(-so), so),
  });
  return [
    ...(bc.quy.length >= 4 ? [theo("4 quý gần nhất", "q", 4)] : []),
    ...(bc.quy.length ? [theo(bc.quy[bc.quy.length - 1], "q", 1)] : []),
    ...(bc.nam.length ? [theo(`Năm ${bc.nam[bc.nam.length - 1]}`, "n", 1)] : []),
  ];
}

const TEN_GIA_VON: Record<string, string> = {
  chung_khoan: "Chi phí hoạt động",
  bao_hiem: "Bồi thường và chi phí bảo hiểm",
};

function mot(bc: BaoCao, { ky, lay }: Ky): Thac | null {
  const truocThue = lay("lợi nhuận kế toán trước thuế");
  const sauThue = lay("lợi nhuận sau thuế thu nhập doanh nghiệp");
  const me = lay("lợi nhuận sau thuế của công ty mẹ") ?? sauThue;
  if (truocThue == null || sauThue == null || me == null) return null;

  const dau: BacThac[] = [];
  let goc: number;
  let tenGoc: string;
  let dangCo: number; // luỹ kế ngay trước bậc "phần còn lại"

  if (bc.loai === "ngan_hang") {
    const lai = lay("thu nhập lãi thuần");
    const tong = lay("tổng thu nhập hoạt động");
    const truocDP = lay("lợi nhuận thuần từ hoạt động kinh doanh trước chi phí dự phòng rủi ro tín dụng");
    if (lai == null || tong == null || truocDP == null) return null;
    const dichVu = lay("thu nhập thuần từ hoạt động dịch vụ") ?? 0;
    goc = tong;
    tenGoc = "thu nhập";
    dau.push(
      { ten: "Lãi cho vay trừ lãi huy động", gt: lai, loai: "moc" },
      { ten: "Phí dịch vụ", gt: dichVu, loai: "doi" },
      { ten: "Ngoại hối, chứng khoán, khác", gt: tong - lai - dichVu, loai: "doi" },
      { ten: "Tổng thu nhập", gt: tong, loai: "moc" },
      { ten: "Chi phí hoạt động", gt: truocDP - tong, loai: "doi" },
      { ten: "Dự phòng nợ xấu", gt: truocThue - truocDP, loai: "doi" },
    );
    dangCo = truocThue;
  } else {
    const dt = lay("doanh thu thuần");
    const gop = lay("lợi nhuận gộp");
    if (dt == null || gop == null) return null;
    const banQL = Math.abs(lay("chi phí bán hàng") ?? 0) + Math.abs(lay("chi phí quản lý doanh nghiệp") ?? 0);
    const taiChinh = (lay("doanh thu hoạt động tài chính") ?? 0) - Math.abs(lay("chi phí tài chính") ?? 0);
    goc = dt;
    tenGoc = "doanh thu";
    dau.push(
      { ten: "Doanh thu", gt: dt, loai: "moc" },
      { ten: TEN_GIA_VON[bc.loai] ?? "Giá vốn", gt: gop - dt, loai: "doi" },
      { ten: "Lợi nhuận gộp", gt: gop, loai: "moc" },
      { ten: "Bán hàng, quản lý", gt: -banQL, loai: "doi" },
      { ten: "Hoạt động tài chính", gt: taiChinh, loai: "doi" },
    );
    dangCo = gop - banQL + taiChinh;
  }
  if (goc <= 0) return null;

  const nhoNhat = goc * 0.0005; // bậc dưới 0,05% không thấy được trên hình
  const bac = [
    ...dau,
    { ten: "Công ty liên kết, khoản khác", gt: truocThue - dangCo, loai: "doi" as const },
    { ten: "Thuế", gt: sauThue - truocThue, loai: "doi" as const },
    { ten: "Phần của cổ đông thiểu số", gt: me - sauThue, loai: "doi" as const },
    { ten: me < 0 ? "Lỗ của công ty mẹ" : "Lợi nhuận còn lại", gt: me, loai: "moc" as const },
  ].filter((b) => b.loai === "moc" || Math.abs(b.gt) >= nhoNhat);

  return { ky, goc, tenGoc, bac, laiVay: lay("trong đó: chi phí lãi vay") };
}

export const thacLoiNhuan = (bc: BaoCao): Thac[] => cacKy(bc).flatMap((k) => mot(bc, k) ?? []);
