// Bản tin riêng cho danh mục: gom giá, khối ngoại, tín hiệu, tin tức, ngày chốt quyền của vài mã. Máy chủ chỉ biết tên mã.
import duLieuNgoai from "@/data/dong-tien-ngoai.json";
import duLieuTinHieu from "@/data/quet-tin-hieu.json";
import { chuoiLienTiep } from "@/lib/cuoi-phien";
import { docKho } from "@/lib/kho-ngay";
import { homNayVN, ngayVN } from "@/lib/lich-nghi";
import { layChiSo, layQuyen, type Phien, type QuyenCp } from "@/lib/mofi";
import { LOAI } from "@/lib/quet-tin-hieu";
import { suKienLich, type SuKien } from "@/lib/su-kien";
import { layBaoChiMa, layMaTomTat, layTinMa } from "@/lib/trang-ma";

export type TinMaDanhMuc = {
  ma: string;
  ten: string;
  gia: number;
  thayDoi: number;
  phanTram: number;
  nnRong: number | null; // triệu đồng, phiên này
  nnChuoi: number; // số phiên ngoại mua (dương) hoặc bán (âm) ròng liên tiếp
  tinHieu: { ten: string; huong: "tang" | "giam" | "trung"; chiTiet: string }[];
  tin: { tieuDe: string; ngay: string; link?: string; nguon: string }[];
  quyen: QuyenCp[]; // ngày đăng ký cuối cùng từ hôm nay trở đi
};

export type TinDanhMuc = {
  phien: Phien | null;
  vnindex: number | null; // %
  ngayTinHieu: string;
  ds: TinMaDanhMuc[];
  lich: Pick<SuKien, "ngay" | "tieuDe" | "duKien">[];
};

const congNgay = (ymd: string, n: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const TEN_LOAI = new Map<string, (typeof LOAI)[number]>(LOAI.map((l) => [l.k, l]));

export async function layTinDanhMuc(dsMa: string[]): Promise<TinDanhMuc> {
  const homNay = homNayVN();
  const tuNgay = congNgay(homNay, -7);
  const quet = docKho("quet-tin-hieu", duLieuTinHieu);
  const ngoai = docKho("dong-tien-ngoai", duLieuNgoai);
  const quetTheoMa = new Map(quet.ds.map((d) => [d.ma, d]));
  const ngoaiTheoMa = new Map(ngoai.ma.map((d) => [d.ma, d]));

  const [chiSo, ...ket] = await Promise.all([
    layChiSo().catch(() => []),
    ...dsMa.map(async (ma) => {
      const [t, congBo, bao, quyen] = await Promise.all([layMaTomTat(ma).catch(() => null), layTinMa(ma).catch(() => []), layBaoChiMa(ma).catch(() => []), layQuyen(ma)]);
      if (!t) return null;
      const { cp } = t;
      const nnRong = cp.nnMua != null && cp.nnBan != null ? cp.nnMua - cp.nnBan : null;
      // Kho dòng tiền chốt sau phiên; phiên đang chạy chưa có trong đó thì nối thêm để đếm chuỗi cho đúng
      const rong = [...(ngoaiTheoMa.get(ma)?.rong ?? [])];
      if (nnRong != null && t.phien && (ngoai.cacNgay.at(-1) ?? "") < t.phien.ngay) rong.push(nnRong);
      const dong: TinMaDanhMuc = {
        ma,
        ten: cp.ten,
        gia: cp.gia,
        thayDoi: cp.thayDoi,
        phanTram: cp.phanTram,
        nnRong,
        nnChuoi: chuoiLienTiep(rong),
        tinHieu: Object.entries(quetTheoMa.get(ma)?.chiTiet ?? {}).flatMap(([k, chiTiet]) => {
          const l = TEN_LOAI.get(k);
          return l ? [{ ten: l.ten, huong: l.huong, chiTiet }] : [];
        }),
        tin: [
          ...bao.map((b) => ({ tieuDe: b.tieuDe, ngay: b.luc ? ngayVN(Date.parse(b.luc) / 1000) : homNay, link: b.link, nguon: b.nguon })),
          ...congBo.map((c) => ({ tieuDe: c.tieuDe, ngay: c.ngay.slice(0, 10), nguon: "Công bố" })),
        ]
          .filter((x) => x.ngay >= tuNgay)
          .sort((a, b) => b.ngay.localeCompare(a.ngay))
          .slice(0, 4),
        quyen: quyen.filter((q) => q.ngayDKCC >= homNay).sort((a, b) => a.ngayDKCC.localeCompare(b.ngayDKCC)),
      };
      return { dong, phien: t.phien };
    }),
  ]);
  const co = ket.filter((x) => x != null);
  return {
    phien: co[0]?.phien ?? null,
    vnindex: chiSo.find((c) => c.ma === "VNINDEX")?.phanTram ?? null,
    ngayTinHieu: ngayVN(quet.ngay),
    ds: co.map((x) => x.dong),
    lich: suKienLich(homNay, congNgay(homNay, 14)).map(({ ngay, tieuDe, duKien }) => ({ ngay, tieuDe, duKien })).sort((a, b) => a.ngay.localeCompare(b.ngay)).slice(0, 5),
  };
}
