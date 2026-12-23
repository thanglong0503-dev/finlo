// Hỏi Finlo: hiểu câu hỏi bằng quy tắc cố định (không dùng AI) và trả lời bằng chính số liệu của trang Kết luận Finlo.
// Toàn bộ 1.200 mã được chấm một lần mỗi phút rồi lưu bền; mỗi câu hỏi chỉ là tra cứu và sắp xếp trên kết quả đó.
import { cacheLife } from "next/cache";
import finRatingTho from "@/data/fin-rating.json";
import { chamTatCa } from "@/lib/ket-luan";
import type { DongDanhMucHoi, DongDanhSach, KetQuaHoi, LuuYDanhMuc, TheMaHoi, TraLoi } from "@/lib/hoi-finlo-kieu";
import { bienDongFinRating, bienDongMa, type DongBienDong } from "@/lib/bien-dong-fin-rating";
import { giaiThichDiem } from "@/lib/giai-thich-diem";
import { banTinMoiNhat, tomTatBanTin } from "@/lib/ban-tin-ai";
import { doanhThuLoiNhuan, tinhChiSo } from "@/lib/tai-chinh";
import type { GiaiThichDiem, TaiChinhHoi, TongQuanHoi } from "@/lib/hoi-finlo-kieu";
import type { KetQuaFinRating } from "@/lib/fin-rating";
import { layBangGia, layBaoCao, layChiSo } from "@/lib/mofi";
import { coGemini, goiGemini } from "@/lib/gemini";
import { layBaoChi, timTinTheoTuKhoa } from "@/lib/bao-chi";
import { layTin } from "@/lib/mofi";
import { baoCaoKN, nhomCua, type BaoCaoKN } from "@/lib/khuyen-nghi";
import type { TinHoi } from "@/lib/hoi-finlo-kieu";

const fr = finRatingTho as unknown as KetQuaFinRating;
const TEN_NGANH: Record<string, string> = Object.fromEntries(Object.entries(fr.nganh).map(([k, v]) => [k, v.ten]));

export const khongDau = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

type DongTongHop = TheMaHoi & { giaTri20: number; dinhGia: number | null; tySuatCoTuc: number; ngoai10: number | null; xuHuong: number | null };
type TongHop = { ds: DongTongHop[]; ngoaiDs: { ma: string; ten: string; san: string; gia: number; phanTram: number }[]; capNhat: string };

// Chấm mọi mã theo giá mới nhất, dùng chung cho mọi người hỏi trong 1 phút
async function layTongHop(): Promise<TongHop> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 60, expire: 900 });
  const bang = await layBangGia().catch(() => null);
  const coPhieu = bang?.coPhieu ?? [];
  const gia = new Map(coPhieu.filter((c) => c.gia > 0).map((c) => [c.ma, c.gia]));
  const phanTram = new Map(coPhieu.map((c) => [c.ma, c.phanTram]));
  const tatCa = chamTatCa(gia);

  // Thứ hạng giống hệt trang Kết luận nhưng không cắt ở 10 mã
  const hangTS = new Map<string, number>();
  const hangDC = new Map<string, number>();
  const T = { tt: 0, sl: 1, cl: 2, sk: 3, xh: 6 };
  tatCa
    .filter(({ d, k }) => {
      const t = d.truc;
      return d.giaTri20 >= 3e9 && d.diem >= 6.5 && (t[T.sl] ?? 0) >= 6 && (t[T.sk] ?? 5) >= 5 && (t[T.cl] ?? 5) >= 5 && k.nhanDinh.find((x) => x.nguon === "Định giá")?.huong !== "xau" && k.dongThuan.tot > k.dongThuan.xau;
    })
    .sort((a, b) => b.k.diemTichSan - a.k.diemTichSan)
    .forEach(({ d }, i) => hangTS.set(d.ma, i + 1));
  tatCa
    .filter(({ d, k }) => {
      const tin = [
        (d.truc[T.xh] ?? 0) >= 6.5,
        k.nhanDinh.some((x) => x.nguon === "Tín hiệu kỹ thuật" && x.huong === "tot"),
        k.nhanDinh.some((x) => x.nguon === "FL Bắt đáy" && x.huong === "tot"),
        k.nhanDinh.some((x) => x.nguon === "Khối ngoại" && x.huong === "tot"),
      ].filter(Boolean).length;
      return d.giaTri20 >= 1e10 && d.diem >= 5 && tin >= 2 && k.dongThuan.tot > k.dongThuan.xau && !hangTS.has(d.ma);
    })
    .sort((a, b) => b.k.diemDauCo - a.k.diemDauCo)
    .forEach(({ d }, i) => hangDC.set(d.ma, i + 1));

  const ds: DongTongHop[] = tatCa.map(({ d, k }) => {
    const ngoai = k.nhanDinh.find((x) => x.nguon === "Khối ngoại");
    const soTy = ngoai?.cau.match(/ròng ([\d.]+) tỷ/)?.[1];
    return {
      ma: k.ma,
      ten: k.ten,
      san: k.san,
      nganh: k.nganh,
      tenNganh: k.nganh ? (TEN_NGANH[k.nganh] ?? null) : null,
      gia: k.gia,
      phanTram: phanTram.get(k.ma) ?? null,
      finRating: k.finRating,
      diemTichSan: k.diemTichSan,
      diemDauCo: k.diemDauCo,
      hangTichSan: hangTS.get(k.ma) ?? null,
      hangDauCo: hangDC.get(k.ma) ?? null,
      dongThuan: k.dongThuan,
      nhanDinh: k.nhanDinh,
      giaTri20: k.giaTri20,
      // % giá trị ước tính cao hơn giá; bỏ khi ít phương pháp hoặc chênh bất thường (giống trang Kết luận)
      dinhGia: d.giaTri && d.soPp >= 3 && d.giaTri / k.gia <= 1.8 && d.giaTri / k.gia >= 0.25 ? (d.giaTri / k.gia - 1) * 100 : null,
      tySuatCoTuc: d.coTucCp > 0 && d.soNamTra >= 4 ? (d.coTucCp / k.gia) * 100 : 0,
      ngoai10: soTy ? Number(soTy.replace(/\./g, "")) * (ngoai!.cau.startsWith("Mua") ? 1 : -1) : null,
      xuHuong: d.truc[T.xh],
    };
  });
  const daCham = new Set(ds.map((d) => d.ma));
  const ngoaiDs = coPhieu.filter((c) => !daCham.has(c.ma) && c.gia > 0).map((c) => ({ ma: c.ma, ten: c.ten, san: c.san, gia: c.gia, phanTram: c.phanTram }));
  return { ds, ngoaiDs, capNhat: bang?.capNhat ?? "" };
}

// Từ tiếng Việt gõ thường trùng mã cổ phiếu: chỉ nhận là mã khi gõ chữ in hoa
const TU_THUONG = new Set(["thi", "tom", "tat", "sao", "gio", "sau", "tai", "vui", "noi", "ket", "phi", "lam", "duc", "the", "tot", "top", "lai", "hom", "nao", "gia", "von", "the", "cho", "mua", "ban", "nen", "hay", "cao", "dau", "tim", "xem", "hoi", "con", "lon", "sao", "vao", "mot", "hai", "nam", "bay", "tam", "tang", "giam", "rong", "nhe", "voi", "cua", "dang", "nhu", "the", "hon", "kem", "vay", "tien", "loi", "ich", "tin", "len", "ngay", "tuan", "thang"]);

// Từ gọi ngành (không dấu) -> khoá ngành
const BIET_DANH_NGANH: [RegExp, string[]][] = [
  [/\bngan hang\b|\bbank\b/, ["ngan-hang"]],
  [/\bchung khoan\b|\bctck\b/, ["chung-khoan"]],
  [/\bbat dong san\b|\bbds\b|\bdia oc\b/, ["bds-nha-o", "bds-khu-cong-nghiep", "bds-cho-thue"]],
  [/\bkhu cong nghiep\b|\bkcn\b/, ["bds-khu-cong-nghiep"]],
  [/\bthep\b|\bton\b/, ["thep"]],
  [/\bdau khi\b|\bxang dau\b/, ["dau-khi"]],
  [/\bdien\b|\bnang luong\b/, ["nhiet-dien-phan-phoi", "thuy-dien"]],
  [/\bbao hiem\b/, ["bao-hiem-phi-nhan-tho", "bao-hiem-nhan-tho"]],
  [/\bcong nghe\b|\bvien thong\b|\btech\b/, ["cong-nghe-vien-thong"]],
  [/\bban le\b/, ["ban-le-chuoi", "phan-phoi-thuong-mai"]],
  [/\bxay dung\b|\bdau tu cong\b|\bha tang\b/, ["xay-dung-ha-tang", "ha-tang-thu-phi"]],
  [/\bcang\b|\blogistics\b|\bvan tai\b|\bhang khong\b/, ["cang-bien", "van-tai"]],
  [/\bphan bon\b|\bhoa chat\b/, ["hoa-chat-phan-bon"]],
  [/\bduoc\b|\by te\b/, ["duoc-y-te"]],
  [/\bthuy san\b|\bnong nghiep\b|\bca tra\b|\btom\b/, ["nong-nghiep-thuy-san"]],
  [/\bdet may\b|\bmay mac\b/, ["det-may"]],
  [/\bxi mang\b|\bvat lieu\b|\bvlxd\b/, ["xi-mang-vlxd"]],
  [/\btieu dung\b|\bthuc pham\b|\bbia\b|\bsua\b/, ["thuong-hieu-tieu-dung"]],
  [/\bnhua\b|\bbao bi\b/, ["nhua-bao-bi"]],
  [/\bcao su\b|\bsam lop\b/, ["cao-su"]],
  [/\bthan\b|\bkhai khoang\b/, ["than-khai-khoang"]],
  [/\bco khi\b|\bthiet bi\b/, ["co-khi-thiet-bi"]],
  [/\bdu lich\b|\bgiai tri\b/, ["du-lich-giai-tri"]],
  [/\bgiao duc\b/, ["giao-duc"]],
  [/\bnuoc\b|\bmoi truong\b/, ["nuoc-moi-truong"]],
  [/\bgiay\b|\bgo\b|\blam san\b/, ["giay-lam-san"]],
  [/\btruyen thong\b|\bquang cao\b/, ["truyen-thong"]],
];

// Lời lịch sự, từ đệm không mang nghĩa ("giúp tôi", "cho mình", "nhé", "ạ"): bỏ trước khi đoán ý để "tóm tắt thị trường giúp tôi"
// không bị hiểu nhầm là lời chào
const LOI_DEM = / (giup|giup do|lam on|lam on cho|xin|hay|cho|nho) (toi|minh|em|anh|chi|tui|tao|mk|ban) | (giup|giup do|lam on|nho) | (voi|nhe|nha|nhe|a|ah|di|nhi|the|vay|ha|ban oi|finlo oi|duoc khong|dc khong|duoc ko|khong|ko|k) (?=$| )/g;
export const boLoiDem = (q: string) => {
  let r = ` ${q.trim()} `;
  for (let i = 0; i < 3; i++) r = r.replace(LOI_DEM, " ");
  return ` ${r.replace(/\s+/g, " ").trim()} `;
};
const LA_LOI_CHAO = /^ ?(xin chao|chao|chao ban|hello|hi|alo|helo|hey|giup|tro giup|help|huong dan|huong dan su dung|ban lam duoc gi|lam duoc gi|ban biet gi|biet gi|ban la ai|la ai|bat dau|menu)? ?$/;
// Hỏi diễn biến chung của thị trường: chỉ số, phiên hôm nay, tóm tắt, tổng quan
const HOI_THI_TRUONG =
  /\b(thi truong|vn ?index|vni|vn30|chi so|chung khoan (hom nay|phien nay|sang nay|chieu nay|the nao|ra sao|sao roi)|san (hom nay|phien nay)|phien (hom nay|nay|sang|chieu|giao dich hom nay)|ket phien|dong cua|cuoi phien|ban tin|tong quan|toan canh|dien bien|tinh hinh (chung|hom nay|phien))\b|\b(tom tat|diem lai|review|nhan dinh|tong ket)\b.*\b(hom nay|phien|tuan|thi truong|chung khoan|san)\b/;

const GOI_Y_MAC_DINH = ["FPT", "Danh mục của tôi", "Mã tích sản", "Mã đầu cơ", "Ngân hàng rẻ", "Fin Rating tăng hạng", "Khối ngoại mua", "Mã tăng đột biến hôm nay", "Khuyến nghị CTCK mới", "Bản tin tài chính"];
const ngayVN = (giay: number) => new Date(giay * 1000).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const dauSo = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
const ty = (x: number) => `${x.toLocaleString("vi-VN", { maximumFractionDigits: 0 })} tỷ`;
const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;
const so = (x: number) => x.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

// Bỏ các trường chỉ dùng để lọc trước khi gửi cho trình duyệt
const gon = (d: DongTongHop): TheMaHoi => ({
  ma: d.ma,
  ten: d.ten,
  san: d.san,
  nganh: d.nganh,
  tenNganh: d.nganh ? (TEN_NGANH[d.nganh] ?? null) : null,
  gia: d.gia,
  phanTram: d.phanTram,
  finRating: d.finRating,
  diemTichSan: d.diemTichSan,
  diemDauCo: d.diemDauCo,
  hangTichSan: d.hangTichSan,
  hangDauCo: d.hangDauCo,
  dongThuan: d.dongThuan,
  nhanDinh: d.nhanDinh,
});
// Tên gọn trong danh sách: bỏ phần loại hình doanh nghiệp dài
const tenGon = (t: string) =>
  t.replace(/^Ngân hàng Thương mại Cổ phần /i, "Ngân hàng ").replace(/^(Tổng )?Công ty Cổ phần /i, "").replace(/^Công ty Chứng khoán /i, "Chứng khoán ").trim();
const dong = (d: DongTongHop, chiSo: string): DongDanhSach => ({ ma: d.ma, ten: tenGon(d.ten), gia: d.gia, phanTram: d.phanTram, chiSo, finRating: d.finRating, tot: d.dongThuan.tot, xau: d.dongThuan.xau });

// Tách mã cổ phiếu trong câu: chữ in hoa luôn nhận, chữ thường bỏ các từ tiếng Việt hay gặp
function timMa(cau: string, coMa: (m: string) => boolean) {
  const ra: string[] = [];
  // Chỉ nhận cả từ đúng 3 ký tự Latin không dấu, tránh "thuật" bị cắt thành THU
  for (const tu of cau.split(/[\s,.;:!?()"'“”/+&]+/)) {
    if (!/^[A-Za-z0-9]{3}$/.test(tu)) continue;
    const M = tu.toUpperCase();
    if (!coMa(M) || ra.includes(M)) continue;
    if (tu !== M && TU_THUONG.has(tu.toLowerCase())) continue;
    ra.push(M);
  }
  return ra;
}

// Tìm theo tên công ty khi không gõ mã, ví dụ "hòa phát", "vinamilk"
const BO_TEN = /\b(cong ty|co phan|tap doan|tong cong ty|ngan hang thuong mai|thuong mai|ctcp|tmcp|viet nam|dau tu|phat trien)\b/g;
// Tên thương hiệu quen gọi không có trong tên pháp lý của công ty
const THUONG_HIEU: [RegExp, string][] = [
  [/\bvinamilk\b/, "VNM"], [/\bvietcombank\b/, "VCB"], [/\btechcombank\b/, "TCB"], [/\bvietinbank\b/, "CTG"], [/\bbidv\b/, "BID"],
  [/\bmb ?bank\b|\bquan doi\b/, "MBB"], [/\bvp ?bank\b/, "VPB"], [/\bsacombank\b/, "STB"], [/\bhd ?bank\b/, "HDB"], [/\btp ?bank\b|\btien phong\b/, "TPB"],
  [/\blp ?bank\b/, "LPB"], [/\beximbank\b/, "EIB"], [/\bvingroup\b/, "VIC"], [/\bvinhomes\b/, "VHM"], [/\bvincom retail\b/, "VRE"],
  [/\bmasan\b/, "MSN"], [/\bthe gioi di dong\b|\bdien may xanh\b|\bbach hoa xanh\b/, "MWG"], [/\bsabeco\b|\bbia sai gon\b/, "SAB"],
  [/\bpetrolimex\b/, "PLX"], [/\bpv ?gas\b/, "GAS"], [/\bvndirect\b/, "VND"], [/\bnovaland\b/, "NVL"], [/\bdat xanh\b/, "DXG"],
  [/\bkhang dien\b/, "KDH"], [/\bnam long\b/, "NLG"], [/\blong chau\b|\bfpt shop\b/, "FRT"], [/\bvietjet\b/, "VJC"],
  [/\bvietnam airlines\b/, "HVN"], [/\bgemadept\b/, "GMD"], [/\bhoa sen\b/, "HSG"], [/\bnam kim\b/, "NKG"], [/\bhoa phat\b/, "HPG"],
  [/\bdam phu my\b/, "DPM"], [/\bdam ca mau\b/, "DCM"], [/\bgelex\b/, "GEX"], [/\bkinh bac\b/, "KBC"], [/\bbecamex\b/, "BCM"],
  [/\bviettel post\b/, "VTP"], [/\bvinatex\b/, "VGT"], [/\bcao su viet nam\b/, "GVR"],
];

function timTheoTen(q: string, ds: { ma: string; ten: string; giaTri20?: number }[]) {
  const k = khongDau(q).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  if (k.length < 4) return [];
  return ds
    .filter((d) => {
      const t = khongDau(d.ten).replace(BO_TEN, " ").replace(/\s+/g, " ");
      return t.includes(k) || t.replace(/ /g, "").includes(k.replace(/ /g, ""));
    })
    .sort((a, b) => (b.giaTri20 ?? 0) - (a.giaTri20 ?? 0))
    .slice(0, 5)
    .map((d) => d.ma);
}

// ---------------- Dữ liệu thêm: mã đột biến, tin tức, khuyến nghị CTCK ----------------
// Mỗi câu trả lời loại này kèm đoạn dữ liệu dạng chữ để AI (nếu bật) viết tóm tắt đúng trên số liệu đó.
const DU_LIEU_AI = new WeakMap<KetQuaHoi, { yeuCau: string; duLieu: string; link?: { nhan: string; href: string } }>();


// Mã tăng mạnh và mã có thanh khoản gấp nhiều lần bình quân 20 phiên, theo bảng giá mới nhất
async function dotBienHoi(th: TongHop, nganh: string[], chieu: "tang" | "giam" = "tang"): Promise<{ traLoi: TraLoi[]; duLieu: string }> {
  const bang = await layBangGia().catch(() => null);
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));
  const trongNganh = (n: string | null) => !nganh.length || (!!n && nganh.includes(n));
  const cp = (bang?.coPhieu ?? []).filter((c) => c.gia > 0 && c.giaTri > 0 && trongNganh(theoMa.get(c.ma)?.nganh ?? null));
  const tenLoc = nganh.length ? ` ngành ${[...new Set(nganh.map((k) => TEN_NGANH[k]))].join(", ").toLowerCase()}` : "";
  const lucCN = th.capNhat ? ` Cập nhật ${th.capNhat}.` : "";
  const dongCP = (c: (typeof cp)[number], chiSo: string, ghi = ""): DongDanhSach => {
    const d = theoMa.get(c.ma);
    return { ma: c.ma, ten: `${tenGon(c.ten)}${ghi}`, gia: c.gia, phanTram: c.phanTram, chiSo, finRating: d?.finRating ?? 0, tot: d?.dongThuan.tot ?? 0, xau: d?.dongThuan.xau ?? 0 };
  };

  if (chieu === "giam") {
    const giam = cp.filter((c) => c.giaTri >= 3e9 && c.phanTram < 0).sort((a, b) => a.phanTram - b.phanTram).slice(0, 10);
    const banManh = cp
      .flatMap((c) => {
        const d = theoMa.get(c.ma);
        return d && d.giaTri20 > 0 && c.giaTri >= 5e9 && c.phanTram < 0 ? [{ c, lan: c.giaTri / d.giaTri20 }] : [];
      })
      .filter((x) => x.lan >= 2)
      .sort((a, b) => b.lan - a.lan)
      .slice(0, 10);
    const traLoi: TraLoi[] = [];
    if (giam.length)
      traLoi.push({
        loai: "danh-sach",
        tieuDe: `Giảm mạnh nhất hôm nay${tenLoc}`,
        moTa: `Chỉ tính mã giao dịch từ 3 tỷ đồng trong phiên.${lucCN}`,
        tenChiSo: "Thay đổi",
        ds: giam.map((c) => dongCP(c, pt(c.phanTram), c.giaSan && c.gia <= c.giaSan ? " · sàn" : "")),
        xemThem: { nhan: "Bảng giá", href: "/bang-gia" },
      });
    if (banManh.length)
      traLoi.push({
        loai: "danh-sach",
        tieuDe: `Bị bán mạnh, thanh khoản đột biến${tenLoc}`,
        moTa: `Giá giảm, giá trị khớp gấp ít nhất 2 lần bình quân 20 phiên, từ 5 tỷ đồng.${lucCN}`,
        tenChiSo: "Gấp bình quân",
        ds: banManh.map(({ c, lan }) => dongCP(c, `${lan.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} lần`)),
      });
    if (!traLoi.length) traLoi.push({ loai: "chu", noiDung: "Chưa có dữ liệu bảng giá phiên hôm nay, hoặc chưa có mã nào thoả điều kiện." });
    const duLieu = [
      `Giảm mạnh nhất: ${giam.map((c) => `${c.ma} ${pt(c.phanTram)} (${ty(c.giaTri / 1e9)})`).join(", ") || "không có"}.`,
      `Bị bán mạnh, thanh khoản đột biến: ${banManh.map(({ c, lan }) => `${c.ma} gấp ${lan.toFixed(1)} lần bình quân, ${pt(c.phanTram)}`).join(", ") || "không có"}.`,
    ].join("\n");
    return { traLoi, duLieu };
  }

  const tang = cp
    .filter((c) => c.giaTri >= 3e9 && c.phanTram > 0)
    .sort((a, b) => b.phanTram - a.phanTram)
    .slice(0, 10);
  const dotBien = cp
    .flatMap((c) => {
      const d = theoMa.get(c.ma);
      return d && d.giaTri20 > 0 && c.giaTri >= 5e9 && c.phanTram > 0 ? [{ c, lan: c.giaTri / d.giaTri20 }] : [];
    })
    .filter((x) => x.lan >= 2)
    .sort((a, b) => b.lan - a.lan)
    .slice(0, 10);

  const traLoi: TraLoi[] = [];
  if (tang.length)
    traLoi.push({
      loai: "danh-sach",
      tieuDe: `Tăng mạnh nhất hôm nay${tenLoc}`,
      moTa: `Chỉ tính mã giao dịch từ 3 tỷ đồng trong phiên.${lucCN}`,
      tenChiSo: "Thay đổi",
      ds: tang.map((c) => dongCP(c, pt(c.phanTram), c.tran && c.gia >= c.tran ? " · trần" : "")),
      xemThem: { nhan: "Bảng giá", href: "/bang-gia" },
    });
  if (dotBien.length)
    traLoi.push({
      loai: "danh-sach",
      tieuDe: `Thanh khoản đột biến, giá tăng${tenLoc}`,
      moTa: `Giá trị khớp hôm nay gấp ít nhất 2 lần bình quân 20 phiên, từ 5 tỷ đồng.${lucCN}`,
      tenChiSo: "Gấp bình quân",
      ds: dotBien.map(({ c, lan }) => dongCP(c, `${lan.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} lần`)),
    });
  if (!traLoi.length) traLoi.push({ loai: "chu", noiDung: "Chưa có dữ liệu bảng giá phiên hôm nay, hoặc chưa có mã nào thoả điều kiện." });
  const duLieu = [
    `Tăng mạnh nhất: ${tang.map((c) => `${c.ma} ${pt(c.phanTram)} (${ty(c.giaTri / 1e9)})`).join(", ") || "không có"}.`,
    `Thanh khoản đột biến: ${dotBien.map(({ c, lan }) => `${c.ma} gấp ${lan.toFixed(1)} lần bình quân, ${pt(c.phanTram)}`).join(", ") || "không có"}.`,
  ].join("\n");
  return { traLoi, duLieu };
}

// Tổng quan thị trường từ bảng giá mới nhất (ảnh chụp mỗi phút trong phiên, ngoài giờ là phiên gần nhất) và chỉ số
const THU_TU_CHI_SO = ["VNINDEX", "VN30", "HNX", "UPCOM"];
const tenChiSo = (ma: string) => (ma === "VNINDEX" ? "VN-Index" : ma === "HNX" ? "HNX-Index" : ma === "UPCOM" ? "UPCoM-Index" : ma);
async function tongQuanHoi(th: TongHop): Promise<{ t: TongQuanHoi; duLieu: string } | null> {
  const [bang, chiSoTatCa] = await Promise.all([layBangGia().catch(() => null), layChiSo().catch(() => [])]);
  const cp = (bang?.coPhieu ?? []).filter((c) => c.gia > 0);
  if (!cp.length) return null;
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));

  const chiSo = THU_TU_CHI_SO.flatMap((m) => chiSoTatCa.filter((c) => c.ma === m)).map((c) => ({ ma: c.ma, ten: tenChiSo(c.ma), diem: c.diem, thayDoi: c.thayDoi, phanTram: c.phanTram, tangGiam: c.tangGiam }));
  const coGD = cp.filter((c) => c.khoiLuong > 0);
  const doRong = {
    tang: coGD.filter((c) => c.phanTram > 0).length,
    giam: coGD.filter((c) => c.phanTram < 0).length,
    dung: coGD.filter((c) => c.phanTram === 0).length,
    tran: coGD.filter((c) => c.tran && c.gia >= c.tran).length,
    san: coGD.filter((c) => c.giaSan && c.gia <= c.giaSan).length,
  };
  const giaTri = cp.reduce((s, c) => s + c.giaTri, 0) / 1e9;
  // So thanh khoản với bình quân 20 phiên trên cùng nhóm mã đã chấm (đủ lịch sử)
  let homNay = 0;
  let binhQuan = 0;
  for (const c of cp) {
    const d = theoMa.get(c.ma);
    if (d && d.giaTri20 > 0) {
      homNay += c.giaTri;
      binhQuan += d.giaTri20;
    }
  }
  const soVoiTb = binhQuan > 0 ? (homNay / binhQuan - 1) * 100 : null;

  // Ngành: % bình quân theo vốn hoá
  const nhomNganh = new Map<string, { von: number; tong: number }>();
  for (const c of cp) {
    const ten = theoMa.get(c.ma)?.tenNganh;
    const von = c.vonHoa ?? 0;
    if (!ten || von <= 0) continue;
    const x = nhomNganh.get(ten) ?? { von: 0, tong: 0 };
    x.von += von;
    x.tong += von * c.phanTram;
    nhomNganh.set(ten, x);
  }
  const nganh = [...nhomNganh].filter(([, x]) => x.von >= 1e13).map(([ten, x]) => ({ ten, phanTram: x.tong / x.von })).sort((a, b) => b.phanTram - a.phanTram);
  const nganhTang = nganh.filter((n) => n.phanTram > 0).slice(0, 3);
  const nganhGiam = nganh.filter((n) => n.phanTram < 0).slice(-3).reverse();

  const gon = (c: (typeof cp)[number]) => ({ ma: c.ma, phanTram: c.phanTram, giaTri: c.giaTri / 1e9 });
  const duTK = cp.filter((c) => c.giaTri >= 5e9);
  const maTang = [...duTK].filter((c) => c.phanTram > 0).sort((a, b) => b.phanTram - a.phanTram).slice(0, 5).map(gon);
  const maGiam = [...duTK].filter((c) => c.phanTram < 0).sort((a, b) => a.phanTram - b.phanTram).slice(0, 5).map(gon);
  const maGiaTri = [...cp].sort((a, b) => b.giaTri - a.giaTri).slice(0, 5).map(gon);

  // Mã ảnh hưởng VN-Index: phần vốn hoá tăng/giảm của từng mã HOSE quy ra điểm (ước tính, không tính free-float)
  const vni = chiSo.find((c) => c.ma === "VNINDEX");
  const hose = cp.filter((c) => /HOSE|HSX/i.test(c.san) && (c.vonHoa ?? 0) > 0);
  const vonTruoc = hose.reduce((s, c) => s + c.vonHoa! / (1 + c.phanTram / 100), 0);
  const dongGop = vni && vonTruoc > 0 ? hose.map((c) => ({ ma: c.ma, diem: ((c.vonHoa! - c.vonHoa! / (1 + c.phanTram / 100)) / vonTruoc) * (vni.diem - vni.thayDoi) })) : [];
  const keoLen = dongGop.filter((x) => x.diem > 0.05).sort((a, b) => b.diem - a.diem).slice(0, 5);
  const keoXuong = dongGop.filter((x) => x.diem < -0.05).sort((a, b) => a.diem - b.diem).slice(0, 5);

  // Khối ngoại trong phiên (ảnh chụp có số mua, bán theo triệu đồng)
  const coNgoai = cp.filter((c) => c.nnMua != null && c.nnBan != null);
  const ngoai = coNgoai.length
    ? {
        mua: coNgoai.reduce((s, c) => s + c.nnMua!, 0) / 1000,
        ban: coNgoai.reduce((s, c) => s + c.nnBan!, 0) / 1000,
        muaRong: coNgoai.map((c) => ({ ma: c.ma, rong: (c.nnMua! - c.nnBan!) / 1000 })).filter((x) => x.rong >= 1).sort((a, b) => b.rong - a.rong).slice(0, 5),
        banRong: coNgoai.map((c) => ({ ma: c.ma, rong: (c.nnMua! - c.nnBan!) / 1000 })).filter((x) => x.rong <= -1).sort((a, b) => a.rong - b.rong).slice(0, 5),
      }
    : null;

  const phien = bang?.phien;
  const ngay = phien ? phien.ngay.split("-").reverse().join("/") : "";
  const nhan = phien ? `Phiên ${ngay}, cập nhật ${phien.gio}` : `Dữ liệu cuối ngày gần nhất${bang?.capNhat ? `, cập nhật ${new Date(bang.capNhat).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}` : ""}`;

  // Nhận xét theo quy tắc: luôn có, kể cả khi máy chủ không bật AI
  const cau: string[] = [];
  if (vni) cau.push(`VN-Index ${vni.thayDoi > 0 ? "tăng" : vni.thayDoi < 0 ? "giảm" : "đứng"} ${so(Math.abs(vni.thayDoi))} điểm (${pt(vni.phanTram)}), ở mức ${so(vni.diem)}.`);
  const nghieng = doRong.tang > doRong.giam * 1.3 ? "nghiêng về bên mua" : doRong.giam > doRong.tang * 1.3 ? "nghiêng về bên bán" : "khá cân bằng";
  cau.push(`Độ rộng ${nghieng}: ${doRong.tang} mã tăng, ${doRong.giam} mã giảm, ${doRong.dung} mã đứng giá${doRong.tran || doRong.san ? ` (${doRong.tran} trần, ${doRong.san} sàn)` : ""}.`);
  cau.push(`Giá trị khớp lệnh khoảng ${ty(giaTri)}${soVoiTb != null ? `, ${soVoiTb >= 0 ? "cao" : "thấp"} hơn ${Math.abs(soVoiTb).toFixed(0)}% so với bình quân 20 phiên` : ""}${phien && phien.gio < "15:00" ? " (phiên chưa kết thúc)" : ""}.`);
  if (nganhTang.length || nganhGiam.length)
    cau.push(
      [nganhTang.length ? `${nganhTang.map((n) => `${n.ten.toLowerCase()} ${pt(n.phanTram)}`).join(", ")} tăng tốt nhất` : "", nganhGiam.length ? `${nganhGiam.map((n) => `${n.ten.toLowerCase()} ${pt(n.phanTram)}`).join(", ")} giảm mạnh nhất` : ""]
        .filter(Boolean)
        .join("; ")
        .replace(/^./, (x) => x.toUpperCase()) + ".",
    );
  if (keoLen.length || keoXuong.length)
    cau.push(`${keoLen.length ? `${keoLen.slice(0, 3).map((x) => x.ma).join(", ")} đỡ chỉ số nhiều nhất` : ""}${keoLen.length && keoXuong.length ? ", còn " : ""}${keoXuong.length ? `${keoXuong.slice(0, 3).map((x) => x.ma).join(", ")} kéo chỉ số xuống nhiều nhất` : ""}.`.replace(/^./, (x) => x.toUpperCase()));
  if (ngoai) {
    const rong = ngoai.mua - ngoai.ban;
    const tap = rong >= 0 ? ngoai.muaRong : ngoai.banRong;
    cau.push(`Khối ngoại ${rong >= 0 ? "mua" : "bán"} ròng ${ty(Math.abs(rong))}${tap.length ? `, tập trung ở ${tap.slice(0, 3).map((x) => x.ma).join(", ")}` : ""}.`);
  }

  const t: TongQuanHoi = { nhan, nhanXet: cau.join(" "), chiSo, doRong, giaTri, soVoiTb, nganhTang, nganhGiam, maTang, maGiam, maGiaTri, keoLen, keoXuong, ngoai };
  const dsMa = (ds: { ma: string; phanTram: number; giaTri: number }[]) => ds.map((m) => `${m.ma} ${pt(m.phanTram)} (${ty(m.giaTri)})`).join(", ") || "không có";
  const duLieu = [
    nhan + ".",
    `Chỉ số: ${chiSo.map((c) => `${c.ten} ${so(c.diem)} (${dauSo(c.thayDoi)} điểm, ${pt(c.phanTram)})`).join("; ")}.`,
    `Độ rộng toàn thị trường: ${doRong.tang} tăng (${doRong.tran} trần), ${doRong.giam} giảm (${doRong.san} sàn), ${doRong.dung} đứng.`,
    `Giá trị khớp: ${ty(giaTri)}${soVoiTb != null ? `, ${pt(soVoiTb)} so với bình quân 20 phiên` : ""}${phien && phien.gio < "15:00" ? ", phiên đang diễn ra" : ""}.`,
    `Ngành tăng tốt nhất: ${nganhTang.map((n) => `${n.ten} ${pt(n.phanTram)}`).join(", ") || "không có"}. Ngành giảm mạnh nhất: ${nganhGiam.map((n) => `${n.ten} ${pt(n.phanTram)}`).join(", ") || "không có"}.`,
    `Đỡ VN-Index (điểm ước tính): ${keoLen.map((x) => `${x.ma} +${so(x.diem)}`).join(", ") || "không có"}. Kéo VN-Index xuống: ${keoXuong.map((x) => `${x.ma} ${so(x.diem)}`).join(", ") || "không có"}.`,
    `Tăng mạnh: ${dsMa(maTang)}. Giảm mạnh: ${dsMa(maGiam)}. Giao dịch nhiều nhất: ${dsMa(maGiaTri)}.`,
    ngoai ? `Khối ngoại mua ${ty(ngoai.mua)}, bán ${ty(ngoai.ban)}; mua ròng nhiều: ${ngoai.muaRong.map((x) => `${x.ma} ${ty(x.rong)}`).join(", ") || "không có"}; bán ròng nhiều: ${ngoai.banRong.map((x) => `${x.ma} ${ty(-x.rong)}`).join(", ") || "không có"}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { t, duLieu };
}

// Tin theo mã và/hoặc từ khoá: tin doanh nghiệp (Mofi), RSS báo chí chuyên mục, và tìm kiếm Google News cho tên người, chủ đề
async function tinHoi(th: TongHop, ma: string[], tuKhoa: string[]): Promise<TinHoi[]> {
  const dsMa = [...th.ds.map((d) => d.ma), ...th.ngoaiDs.map((d) => d.ma)];
  const khoa = tuKhoa.map((k) => khongDau(k).trim()).filter((k) => k.length >= 3);
  const tenCty = (m: string) => tenGon(th.ds.find((d) => d.ma === m)?.ten ?? th.ngoaiDs.find((d) => d.ma === m)?.ten ?? m);
  const [dn, bao, ...timKiem] = await Promise.all([
    ma.length ? layTin().catch(() => null) : Promise.resolve(null),
    layBaoChi(dsMa).catch(() => []),
    ...tuKhoa.slice(0, 2).map((k) => timTinTheoTuKhoa(k).catch(() => [])),
    ...ma.slice(0, 1).map((m) => timTinTheoTuKhoa(`cổ phiếu ${m} ${tenCty(m)}`).catch(() => [])),
  ]);
  const khop = (tieuDe: string) => khoa.some((k) => khongDau(tieuDe).includes(k));
  const ds: TinHoi[] = [
    ...(dn?.tin ?? []).filter((t) => ma.includes(t.ma)).slice(0, 5).map((t) => ({ tieuDe: t.tieuDe, link: null, nguon: `Tin doanh nghiệp · ${t.loai}`, luc: t.ngay, ma: [t.ma] })),
    ...bao.filter((b) => b.ma.some((m) => ma.includes(m)) || khop(b.tieuDe)).slice(0, 6).map((b) => ({ tieuDe: b.tieuDe, link: b.link, nguon: b.nguon, luc: b.luc, ma: b.ma })),
    ...timKiem.flat().map((b) => ({ tieuDe: b.tieuDe, link: b.link, nguon: b.nguon, luc: b.luc, ma: [] })),
  ];
  const daCo = new Set<string>();
  return ds
    .filter((t) => {
      const k = khongDau(t.tieuDe).replace(/[^a-z0-9]/g, "").slice(0, 60);
      return t.tieuDe && !daCo.has(k) && !!daCo.add(k);
    })
    .sort((a, b) => b.luc.localeCompare(a.luc))
    .slice(0, 8);
}

const ngayDu = (iso: string) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "không rõ ngày");
const vanBanTin = (ds: TinHoi[]) => ds.map((t) => `- Ngày ${ngayDu(t.luc)}, ${t.nguon}: ${t.tieuDe}`).join("\n");

// "tín hiệu", "tín dụng", "niềm tin"... không phải hỏi tin tức
const TU_GHEP_TIN = /\btin(?= (hieu|dung|chap|phieu|thac|nhiem|tuong|cay|nguong)\b)|(?<=niem )tin\b/g;

// Bỏ các cụm hỏi tin ("tin tức", "mới nhất", "là ai"...) để lấy phần tên người, công ty, chủ đề cần tìm; so khớp không dấu theo từng từ
const CUM_HOI_TIN = ["tin tuc", "tin moi", "tin nong", "tin gi", "co tin", "tin ve", "tin cua", "tin lien quan", "bao chi", "ban tin", "thong tin", "moi nhat", "hom nay", "gan day", "cho toi", "cho minh", "nhu the nao", "the nao", "sao roi", "la ai", "xem", "tim", "ve", "tin", "gi", "khong", "nhi", "a"].map((c) => c.split(" "));
function tuKhoaTuCau(cau: string) {
  const tu = cau.replace(/[?!.,;:"“”()]/g, " ").split(/\s+/).filter(Boolean);
  const k = tu.map((t) => khongDau(t));
  const giu: string[] = [];
  for (let i = 0; i < tu.length; ) {
    const ghep = k[i] === "tin" && /^(hieu|dung|chap|phieu|thac|nhiem|tuong|cay|nguong)$/.test(k[i + 1] ?? "");
    const cum = ghep ? undefined : CUM_HOI_TIN.find((c) => c.every((x, j) => k[i + j] === x));
    if (cum) i += cum.length;
    else giu.push(tu[i++]);
  }
  return giu.join(" ").trim();
}

// Câu trả lời dạng tin cho mã và/hoặc từ khoá; null khi không tìm được bài nào
async function traTin(ma: string[], tuKhoa: string[], th?: TongHop): Promise<KetQuaHoi | null> {
  const t = th ?? (await layTongHop());
  const coMa = (m: string) => t.ds.some((d) => d.ma === m) || t.ngoaiDs.some((d) => d.ma === m);
  const maOk = [...new Set(ma.map((m) => m.toUpperCase()))].filter(coMa).slice(0, 2);
  const khoa = tuKhoa.map((k) => k.trim()).filter((k) => k.length >= 3).slice(0, 2);
  if (!maOk.length && !khoa.length) return null;
  const ds = await tinHoi(t, maOk, khoa);
  if (!ds.length) return null;
  const ten = khoa.length ? khoa.join(", ") : maOk.join(", ");
  const traLoi: TraLoi[] = [
    {
      loai: "tin",
      tieuDe: `Tin mới về ${ten}`,
      moTa: "Tiêu đề và liên kết tới bài gốc, gom từ tin doanh nghiệp, báo chí tài chính và Google News trong 30 ngày gần đây.",
      ds,
      xemThem: { nhan: "Tin báo chí", href: "/bao-chi" },
    },
  ];
  for (const m of maOk) {
    const d = t.ds.find((x) => x.ma === m);
    if (d) traLoi.push({ loai: "the", the: gon(d) });
  }
  const kq: KetQuaHoi = { traLoi, goiY: maOk.length ? [`Khuyến nghị ${maOk[0]}`, `${maOk[0]} kết quả kinh doanh`, "Bản tin tài chính"] : ["Bản tin tài chính", "Mã tăng đột biến hôm nay", "Khuyến nghị CTCK mới"], capNhat: t.capNhat };
  DU_LIEU_AI.set(kq, {
    yeuCau: `Tóm tắt các tin dưới đây về ${ten}: những sự việc chính được nhắc tới. Chỉ nói điều các tiêu đề nêu và ghi rõ là theo báo chí; không suy đoán, không nhận xét về cá nhân, không thêm thông tin ngoài danh sách. Nếu các tin có vẻ nói về những người hoặc tổ chức khác nhau trùng tên (ví dụ một doanh nhân và một quan chức), nói rõ điều đó và tách riêng từng người, tuyệt đối không gộp sự việc của người này cho người kia. Dùng đúng ngày ghi trong dữ liệu.`,
    duLieu: vanBanTin(ds),
  });
  return kq;
}

// Báo cáo khuyến nghị của CTCK: theo mã, hoặc các báo cáo khuyến nghị mua mới nhất
function khuyenNghiHoi(th: TongHop, ma: string[]): { traLoi: TraLoi; duLieu: string } {
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));
  const giaNay = (m: string) => theoMa.get(m)?.gia ?? th.ngoaiDs.find((d) => d.ma === m)?.gia ?? null;
  const ds = (ma.length ? baoCaoKN().filter((b) => ma.includes(b.ma) && nhomCua(b)) : baoCaoKN().filter((b) => nhomCua(b) === "mua"))
    .slice()
    .sort((a, b) => b.ngay.localeCompare(a.ngay))
    .slice(0, ma.length ? 8 : 10);
  const conLai = (b: BaoCaoKN) => {
    const g = giaNay(b.ma);
    return b.gia && g ? (b.gia / g - 1) * 100 : null;
  };
  const tenKN = (b: BaoCaoKN) => b.khuyenNghi ?? { mua: "Mua", giu: "Nắm giữ", ban: "Bán" }[nhomCua(b) ?? "giu"];
  const dongKN = (b: BaoCaoKN): DongDanhSach => {
    const d = theoMa.get(b.ma);
    const cl = conLai(b);
    return {
      ma: b.ma,
      ten: `${b.ctck} · ${tenKN(b)} · ${b.ngay.split("-").reverse().slice(0, 2).join("/")}${b.gia ? ` · mục tiêu ${(b.gia / 1000).toLocaleString("vi-VN")}` : ""}`,
      gia: giaNay(b.ma) ?? 0,
      phanTram: d?.phanTram ?? null,
      chiSo: cl != null ? pt(cl) : "—",
      finRating: d?.finRating ?? 0,
      tot: d?.dongThuan.tot ?? 0,
      xau: d?.dongThuan.xau ?? 0,
    };
  };
  const traLoi: TraLoi = ds.length
    ? {
        loai: "danh-sach",
        tieuDe: ma.length ? `Khuyến nghị của CTCK cho ${ma.join(", ")}` : "Báo cáo khuyến nghị mua mới nhất",
        moTa: "Cột phải: giá mục tiêu còn cách giá hiện tại bao nhiêu %. Nguồn báo cáo: Vietstock.",
        tenChiSo: "Mục tiêu so giá",
        ds: ds.map(dongKN),
        xemThem: { nhan: "Khuyến nghị CTCK", href: "/khuyen-nghi" },
      }
    : { loai: "chu", noiDung: `Chưa có báo cáo khuyến nghị nào${ma.length ? ` cho ${ma.join(", ")}` : ""} trong kho của Finlo.`, link: { nhan: "Khuyến nghị CTCK", href: "/khuyen-nghi" } };
  const duLieu = ds
    .map((b) => {
      const cl = conLai(b);
      return `${b.ngay} ${b.ctck} ${tenKN(b)} ${b.ma}${b.gia ? `, giá mục tiêu ${b.gia.toLocaleString("vi-VN")} đồng` : ""}${cl != null ? `, còn ${pt(cl)} so với giá hiện tại` : ""}${b.kq?.trangThai === "dat" ? ", đã đạt mục tiêu" : b.kq?.trangThai === "cat-lo" ? ", đã chạm ngưỡng cắt lỗ 15%" : ""}. Tiêu đề: ${b.tieuDe}`;
    })
    .join("\n");
  return { traLoi, duLieu };
}

// Trả lời theo quy tắc cố định (không AI)
async function hoiQuyTac(cauHoi: string): Promise<KetQuaHoi> {
  const th = await layTongHop();
  const cau = cauHoi.trim().slice(0, 200);
  const q = boLoiDem(khongDau(cau).replace(/[^a-z0-9 ]/g, " "));
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));
  const ngoaiMa = new Map(th.ngoaiDs.map((d) => [d.ma, d]));
  const traLoi: TraLoi[] = [];
  const ket = (goiY = GOI_Y_MAC_DINH): KetQuaHoi => ({ traLoi, goiY, capNhat: th.capNhat });

  if (!cau || LA_LOI_CHAO.test(q)) {
    traLoi.push({
      loai: "chu",
      noiDung:
        "Mình là Hỏi Finlo, trả lời bằng số liệu tổng hợp của Finlo (Fin Rating, định giá, FL Bắt đáy, tín hiệu kỹ thuật, khối ngoại, khuyến nghị CTCK). Bạn có thể gõ:\n• Một mã: FPT, hoặc tên: Hòa Phát\n• So sánh: so sánh VCB TCB\n• Danh sách: mã tích sản, mã đầu cơ, cổ tức cao, khối ngoại mua\n• Theo ngành: ngân hàng rẻ, top chứng khoán, thép\n• Thị trường: tóm tắt thị trường hôm nay, VN-Index thế nào, mã giảm mạnh\n• Trong phiên: mã tăng đột biến hôm nay, bản tin tài chính\n• Tin tức: tin tức FPT, tin về một người hay công ty\n• Khuyến nghị CTCK: khuyến nghị HPG, khuyến nghị CTCK mới",
    });
    return ket();
  }

  // Danh mục chỉ nằm trong trình duyệt: khung Hỏi Finlo tự gửi kèm khi có; tới được đây nghĩa là danh mục đang trống
  if (/\bdanh muc\b/.test(q)) {
    traLoi.push({
      loai: "chu",
      noiDung: "Danh mục của bạn lưu ngay trong trình duyệt này và đang trống. Thêm mã, khối lượng và giá vốn ở trang Danh mục, rồi hỏi lại \"Danh mục của tôi\" để Finlo chấm từng mã.",
      link: { nhan: "Mở Danh mục", href: "/danh-muc" },
    });
    return ket();
  }

  let nganh: string[] = [];
  // Bỏ các cụm hỏi chung trước khi dò ngành: "tóm tắt" không dấu chứa "tom" (tôm), "diễn biến" chứa "dien" (điện),
  // "chứng khoán hôm nay" là hỏi thị trường chứ không phải ngành chứng khoán
  const qNganh = q.replace(/\b(tom tat|dien bien|dien ra|thi truong chung khoan|chung khoan (hom nay|phien nay|sang nay|chieu nay|the nao|ra sao|sao roi|viet nam|vn))\b/g, " ");
  for (const [re, khoa] of BIET_DANH_NGANH) if (re.test(qNganh)) nganh = [...nganh, ...khoa];

  const bienDong = /\b(tang|len|giam|tut|xuong|ha) hang\b|\bbien dong (fin rating|diem|hang)\b|\b(fin rating|diem) (thay doi|bien dong|tang|giam)\b|\bcai thien\b|\bxau di\b/.test(q);
  let ma = timMa(cau, (m) => theoMa.has(m) || ngoaiMa.has(m));
  for (const [re, m] of THUONG_HIEU) if (re.test(q) && !ma.includes(m) && (theoMa.has(m) || ngoaiMa.has(m))) ma.push(m);

  // Khuyến nghị CTCK: theo mã nếu có, không thì các báo cáo khuyến nghị mua mới nhất ("ctck" ở đây không phải ngành chứng khoán)
  if (/\b(khuyen nghi|bao cao phan tich|gia muc tieu|muc tieu gia|target price|ctck (danh gia|nhan dinh|khuyen nghi|noi gi))\b/.test(q)) {
    const kn = khuyenNghiHoi(th, ma.slice(0, 3));
    traLoi.push(kn.traLoi);
    const d = ma.length === 1 ? theoMa.get(ma[0]) : undefined;
    if (d) traLoi.push({ loai: "the", the: gon(d) });
    const kq = ket(ma.length ? [`Tin tức ${ma[0]}`, `${ma[0]} kết quả kinh doanh`, "Khuyến nghị CTCK mới"] : ["Khuyến nghị FPT", "Mã tăng đột biến hôm nay", "Mã tích sản"]);
    if (kn.duLieu)
      DU_LIEU_AI.set(kq, {
        yeuCau: "Tóm tắt các báo cáo khuyến nghị: CTCK nào, khuyến nghị gì, giá mục tiêu còn cách giá hiện tại bao nhiêu. Nhắc đây là quan điểm của các CTCK.",
        duLieu: kn.duLieu,
      });
    return kq;
  }

  // Mã giảm mạnh, giảm sàn trong phiên
  if (!bienDong && !ma.length && /\b(giam manh|giam san|nam san|cham san|top giam|giam nhieu nhat|giam sau|lao doc|roi manh|bi ban manh)\b/.test(q)) {
    const db = await dotBienHoi(th, nganh, "giam");
    traLoi.push(...db.traLoi);
    const kq = ket(["Tóm tắt thị trường hôm nay", "Mã tăng đột biến hôm nay", "Khối ngoại bán", "Mã tích sản"]);
    DU_LIEU_AI.set(kq, { yeuCau: "Tóm tắt mã nào giảm mạnh trong phiên, nêu vài mã nổi bật kèm số liệu. Không khuyên bắt đáy.", duLieu: db.duLieu });
    return kq;
  }

  // Mã tăng mạnh, tăng trần, thanh khoản đột biến trong phiên
  if (
    !bienDong &&
    !ma.length &&
    (/\b(dot bien|tang tran|kich tran|cham tran|tang soc|tang vot|bung no|top tang|tang nhieu nhat|tang manh nhat)\b/.test(q) ||
      (/\b(hom nay|phien nay|trong phien)\b/.test(q) && /\b(tang|len)\b/.test(q) && /\b(ma|co phieu|nao)\b/.test(q)))
  ) {
    const db = await dotBienHoi(th, nganh);
    traLoi.push(...db.traLoi);
    const kq = ket(["Tóm tắt thị trường hôm nay", "Mã giảm mạnh hôm nay", "Khối ngoại mua", "Mã đầu cơ", "Khuyến nghị CTCK mới"]);
    DU_LIEU_AI.set(kq, {
      yeuCau: "Tóm tắt mã nào tăng mạnh và mã nào có thanh khoản đột biến trong phiên, nêu vài mã nổi bật kèm số liệu. Không khuyên mua đuổi.",
      duLieu: db.duLieu,
    });
    return kq;
  }

  // Tổng quan thị trường: chỉ số, độ rộng, thanh khoản, ngành, khối ngoại, mã nổi bật (không hỏi riêng ngành hay mã nào)
  if (!bienDong && !ma.length && !nganh.length && HOI_THI_TRUONG.test(q) && !/\b(tin tuc|tin moi|bao chi)\b/.test(q)) {
    const tq = await tongQuanHoi(th);
    if (tq) {
      traLoi.push({ loai: "thi-truong", t: tq.t });
      const kq = ket(["Mã tăng đột biến hôm nay", "Mã giảm mạnh hôm nay", "Khối ngoại mua", "Tin thị trường mới nhất", "Mã tích sản"]);
      DU_LIEU_AI.set(kq, {
        yeuCau:
          "Tóm tắt diễn biến thị trường: chỉ số, độ rộng, thanh khoản so với bình quân, nhóm ngành và mã dẫn dắt, khối ngoại. Nêu điều đáng chú ý nhất trước. Không dự đoán phiên sau, không khuyên mua bán.",
        duLieu: tq.duLieu,
        link: { nhan: "Tổng quan thị trường", href: "/thi-truong" },
      });
      return kq;
    }
  }

  // Hỏi tin theo mã, tên người, công ty hoặc chủ đề ("tin tức FPT", "tin về Trịnh Văn Quyết"); "bản tin" chung để nhánh thị trường lo
  const qTin = q.replace(TU_GHEP_TIN, "tinx");
  const hoiTin = /\b(tin tuc|bao chi|tin moi|tin nong|tin gi|co tin|tin ve|tin cua|tin lien quan|scandal|khoi to|bi bat)\b|^ tin |\btin $/.test(qTin) && !/\bban tin\b/.test(q);
  if (hoiTin) {
    const tk = ma.length ? "" : tuKhoaTuCau(cau);
    // Chủ đề chung ("tin tài chính", "tin chứng khoán") để nhánh thị trường trả tin thị trường mới nhất
    const tuKhoa = /^(tai chinh|chung khoan|thi truong|kinh te|co phieu|dau tu|vn ?index)( (hom nay|moi nhat))?$/.test(khongDau(tk)) ? "" : tk;
    if (ma.length || tuKhoa.length >= 3) {
      const r = await traTin(ma, tuKhoa ? [tuKhoa] : [], th);
      if (r) return r;
      traLoi.push({ loai: "chu", noiDung: `Chưa tìm thấy tin nào trong 30 ngày gần đây về ${ma.length ? ma.join(", ") : `"${tuKhoa}"`}.`, link: { nhan: "Tin báo chí", href: "/bao-chi" } });
      return ket(["Bản tin tài chính", "Mã tăng đột biến hôm nay", "Khuyến nghị CTCK mới"]);
    }
  }

  // Gõ tên công ty: lấy mã khớp nhất (thanh khoản cao nhất), các mã cùng tên khác đưa vào gợi ý
  let cungTen: string[] = [];
  if (ma.length === 0 && !nganh.length && !bienDong && !/\b(top|tich san|dau co|co tuc|khoi ngoai|nuoc ngoai|re|dinh gia|fin rating|diem cao|xu huong)\b/.test(q)) {
    const tim = timTheoTen(cau, [...th.ds, ...th.ngoaiDs]);
    ma = tim.slice(0, 1);
    cungTen = tim.slice(1, 3);
  }

  // 1a. Một mã kèm câu hỏi "vì sao điểm đổi" hoặc hỏi kết quả kinh doanh: trả lời chuyên sâu trước, thẻ mã sau
  const motMa = ma.length === 1 && theoMa.has(ma[0]) && !/\bso sanh\b/.test(q) ? theoMa.get(ma[0])! : null;
  if (motMa && /\b(vi sao|tai sao|ly do|giai thich|sao lai|vi dau)\b/.test(q)) {
    const g = giaiThichDiem(motMa.ma);
    if (g) {
      traLoi.push({ loai: "giai-thich-diem", g }, { loai: "the", the: gon(motMa) });
      return ket([`${motMa.ma} kết quả kinh doanh`, "Fin Rating tăng hạng", "Fin Rating giảm hạng", "Danh mục của tôi"]);
    }
  }
  if (motMa && /\b(quy|bao cao|bctc|ket qua kinh doanh|kqkd|loi nhuan|doanh thu|tai chinh|lai lo|kinh doanh)\b/.test(q)) {
    const t = await taiChinhHoi(motMa.ma, motMa.ten);
    if (t) {
      traLoi.push({ loai: "tai-chinh", t }, { loai: "the", the: gon(motMa) });
      return ket([`Vì sao ${motMa.ma} đổi điểm`, ...(motMa.nganh ? [`Top ${TEN_NGANH[motMa.nganh]?.toLowerCase()}`] : []), "Mã tích sản"]);
    }
  }

  // 1. Một hoặc nhiều mã
  if (ma.length > 0) {
    const soSanh = ma.length >= 2 || /\bso sanh\b/.test(q);
    const coThe = ma.filter((m) => theoMa.has(m)).slice(0, 3);
    if (soSanh && coThe.length >= 2) traLoi.push({ loai: "so-sanh", the: coThe.map((m) => gon(theoMa.get(m)!)) });
    else
      for (const m of ma.slice(0, 3)) {
        const d = theoMa.get(m);
        if (d) traLoi.push({ loai: "the", the: gon(d) });
        else {
          const n = ngoaiMa.get(m)!;
          traLoi.push({ loai: "gia", ...n, loiDan: "Mã này chưa được Fin Rating chấm (thanh khoản thấp hoặc thiếu báo cáo tài chính), nên chưa có kết luận tổng hợp." });
        }
      }
    const dau = traLoi.find((t) => t.loai === "the");
    const nganhMa = dau?.loai === "the" ? dau.the.nganh : null;
    const cung = nganhMa ? th.ds.filter((d) => d.nganh === nganhMa && d.ma !== ma[0] && d.giaTri20 >= 3e9).sort((a, b) => b.finRating - a.finRating).slice(0, 2).map((d) => d.ma) : [];
    return ket([...cungTen, ...(cung.length ? [`So sánh ${ma[0]} ${cung.join(" ")}`] : []), ...(nganhMa ? [`Top ${TEN_NGANH[nganhMa]?.toLowerCase()}`] : []), "Mã tích sản", "Mã đầu cơ"]);
  }

  // Biến động Fin Rating giữa hai lần chấm hằng tuần
  if (bienDong) {
    const giam = /\b(giam|tut|xuong|ha) hang\b|\bxau di\b|\b(fin rating|diem) giam\b/.test(q);
    const tang = /\b(tang|len) hang\b|\bcai thien\b|\b(fin rating|diem) tang\b/.test(q);
    const bd = bienDongFinRating({ nganh: nganh.length ? nganh : undefined });
    const tenLocBD = nganh.length ? ` ngành ${[...new Set(nganh.map((k) => TEN_NGANH[k]))].join(", ").toLowerCase()}` : "";
    const moTa = `So lần chấm ${ngayVN(bd.ngayMoi)} với ${ngayVN(bd.ngayCu)}, chỉ tính mã giao dịch từ 1 tỷ đồng/phiên.`;
    const dongBD = (d: DongBienDong): DongDanhSach => {
      const x = theoMa.get(d.ma);
      return { ma: d.ma, ten: `${so(d.diemCu)} → ${so(d.diemMoi)}${d.truc ? ` · ${d.truc.ten.toLowerCase()} ${so(d.truc.cu)} → ${so(d.truc.moi)}` : ""}`, gia: x?.gia ?? d.gia, phanTram: x?.phanTram ?? null, chiSo: dauSo(d.chenh), finRating: d.diemMoi, tot: x?.dongThuan.tot ?? 0, xau: x?.dongThuan.xau ?? 0 };
    };
    const xem = { nhan: "Biến động Fin Rating", href: "/fin-rating#bien-dong" };
    if ((tang || !giam) && bd.tang.length) traLoi.push({ loai: "danh-sach", tieuDe: `Fin Rating cải thiện mạnh nhất tuần${tenLocBD}`, moTa, tenChiSo: "Đổi điểm", ds: bd.tang.map(dongBD), xemThem: xem });
    if ((giam || !tang) && bd.giam.length) traLoi.push({ loai: "danh-sach", tieuDe: `Fin Rating xấu đi nhiều nhất tuần${tenLocBD}`, moTa, tenChiSo: "Đổi điểm", ds: bd.giam.map(dongBD), xemThem: xem });
    if (!traLoi.length) traLoi.push({ loai: "chu", noiDung: "Tuần này chưa có mã nào đổi điểm Fin Rating theo điều kiện này." });
    return ket(["Fin Rating tăng hạng", "Fin Rating giảm hạng", "Danh mục của tôi", "Mã tích sản"]);
  }


  // 2. Danh sách, lọc theo ngành nếu có nhắc tới
  const tenLoc = nganh.length ? ` ngành ${[...new Set(nganh.map((k) => TEN_NGANH[k]))].join(", ").toLowerCase()}` : "";
  const coThanhKhoan = th.ds.filter((d) => d.giaTri20 >= 3e9 && (!nganh.length || (d.nganh && nganh.includes(d.nganh))));
  const xemNganh = nganh.length === 1 ? { nhan: `Bản đồ ngành ${TEN_NGANH[nganh[0]]}`, href: "/nganh" } : undefined;

  if (/\b(tich san|dai han|nam giu|giu lau)\b/.test(q)) {
    const ds = th.ds.filter((d) => d.hangTichSan && (!nganh.length || (d.nganh && nganh.includes(d.nganh)))).sort((a, b) => a.hangTichSan! - b.hangTichSan!).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Tích sản dài hạn${tenLoc}`, moTa: "Doanh nghiệp tốt, tài chính lành mạnh, giá chưa đắt; xếp theo điểm tích sản của trang Kết luận.", tenChiSo: "Điểm", ds: ds.map((d) => dong(d, so(d.diemTichSan))), xemThem: { nhan: "Trang Kết luận Finlo", href: "/ket-luan#tich-san" } });
  } else if (/\b(dau co|luot song|ngan han|trading)\b/.test(q)) {
    const ds = th.ds.filter((d) => d.hangDauCo && (!nganh.length || (d.nganh && nganh.includes(d.nganh)))).sort((a, b) => a.hangDauCo! - b.hangDauCo!).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Đầu cơ ngắn hạn${tenLoc}`, moTa: "Có đà giá, tín hiệu ngắn hạn và dòng tiền; nên đặt mức cắt lỗ.", tenChiSo: "Điểm", ds: ds.map((d) => dong(d, so(d.diemDauCo))), xemThem: { nhan: "Trang Kết luận Finlo", href: "/ket-luan#dau-co" } });
  } else if (/\b(co tuc|thu nhap thu dong|ty suat)\b/.test(q)) {
    const ds = coThanhKhoan.filter((d) => d.tySuatCoTuc >= 3 && d.tySuatCoTuc <= 15).sort((a, b) => b.tySuatCoTuc - a.tySuatCoTuc).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Cổ tức tiền mặt cao${tenLoc}`, moTa: "Tỷ suất theo giá hiện tại, chỉ tính mã trả tiền mặt ít nhất 4/5 năm.", tenChiSo: "Tỷ suất", ds: ds.map((d) => dong(d, `${d.tySuatCoTuc.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`)), xemThem: { nhan: "Cổ phiếu cổ tức", href: "/co-phieu-co-tuc" } });
  } else if (/\b(khoi ngoai|nuoc ngoai|ngoai mua|ngoai ban|foreign)\b/.test(q)) {
    const ban = /\b(ban|xa)\b/.test(q);
    const ds = coThanhKhoan.filter((d) => d.ngoai10 != null && (ban ? d.ngoai10 < 0 : d.ngoai10 > 0)).sort((a, b) => (ban ? a.ngoai10! - b.ngoai10! : b.ngoai10! - a.ngoai10!)).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Khối ngoại ${ban ? "bán" : "mua"} ròng nhiều nhất 10 phiên${tenLoc}`, moTa: "Giá trị mua bán ròng của nhà đầu tư nước ngoài, gồm cả thoả thuận.", tenChiSo: ban ? "Bán ròng" : "Mua ròng", ds: ds.map((d) => dong(d, ty(Math.abs(d.ngoai10!)))), xemThem: { nhan: "Dòng tiền khối ngoại", href: "/dong-tien-ngoai" } });
  } else if (/\b(re|dinh gia|duoi gia tri|gia tri|undervalued)\b/.test(q)) {
    const ds = coThanhKhoan.filter((d) => d.dinhGia != null && d.finRating >= 5).sort((a, b) => b.dinhGia! - a.dinhGia!).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Rẻ so với giá trị ước tính${tenLoc}`, moTa: "Giá trị ước tính của mô hình định giá Finlo cao hơn giá bao nhiêu %, chỉ tính mã Fin Rating từ 5.", tenChiSo: "Giá trị so giá", ds: ds.map((d) => dong(d, pt(d.dinhGia!))), xemThem: { nhan: "Xếp hạng định giá", href: "/xep-hang-dinh-gia" } });
  } else if (/\b(xu huong|da tang|manh nhat|tang manh)\b/.test(q)) {
    const ds = coThanhKhoan.filter((d) => d.xuHuong != null).sort((a, b) => b.xuHuong! - a.xuHuong!).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Xu hướng giá mạnh nhất${tenLoc}`, moTa: "Điểm xu hướng của Fin Rating: vị trí so với MA, sức mạnh so với VN-Index.", tenChiSo: "Xu hướng", ds: ds.map((d) => dong(d, so(d.xuHuong!))) });
  } else if (nganh.length || /\b(top|fin rating|diem cao|tot nhat|chat luong)\b/.test(q)) {
    const ds = coThanhKhoan.sort((a, b) => b.finRating - a.finRating).slice(0, 10);
    traLoi.push({ loai: "danh-sach", tieuDe: `Fin Rating cao nhất${tenLoc}`, moTa: "Điểm 1–10 theo 7 trục, chỉ tính mã giao dịch từ 3 tỷ đồng/phiên.", tenChiSo: "Fin Rating", ds: ds.map((d) => dong(d, so(d.finRating))), xemThem: xemNganh ?? { nhan: "Fin Rating", href: "/fin-rating" } });
  } else if (/\b(vang|bac|sjc|kim loai)\b/.test(q)) {
    traLoi.push({ loai: "chu", noiDung: "Hỏi Finlo hiện chỉ tổng hợp cổ phiếu. Giá vàng, bạc trong nước và thế giới có ở trang Kim loại quý.", link: { nhan: "Mở Kim loại quý", href: "/kim-loai-quy" } });
    return ket();
  } else if (/\b(bitcoin|btc|eth|crypto|tien so|tien ma hoa|coin)\b/.test(q)) {
    traLoi.push({ loai: "chu", noiDung: "Hỏi Finlo hiện chỉ tổng hợp cổ phiếu. Giá tiền số trực tiếp, vốn hoá và chỉ số Sợ hãi & Tham lam có ở trang Tài sản số.", link: { nhan: "Mở Tài sản số", href: "/tai-san-so" } });
    return ket();
  } else if (/\b(vn ?index|vni|thi truong|chi so|phien hom nay|phien nay|ban tin|cuoi phien|tin tuc|tin tai chinh|tin chung khoan|bao chi)\b/.test(q)) {
    traLoi.push({ loai: "chu", noiDung: "Toàn cảnh thị trường (chỉ số, bản đồ nhiệt, khối ngoại) có ở trang Tổng quan thị trường; tóm tắt sau phiên ở Bản tin cuối phiên.", link: { nhan: "Mở Tổng quan thị trường", href: "/thi-truong" } });
    // Thêm các bài báo thị trường mới nhất (CafeF, VnEconomy, Vietstock)
    const bao = await layBaoChi([...th.ds.map((d) => d.ma), ...th.ngoaiDs.map((d) => d.ma)]).catch(() => []);
    // Trộn đều các nguồn để không bị một chuyên mục chiếm hết
    const nhom = new Map<string, typeof bao>();
    for (const b of bao) if (b.muc !== "doanh-nghiep" || b.ma.length) nhom.set(`${b.nguon}-${b.muc}`, [...(nhom.get(`${b.nguon}-${b.muc}`) ?? []), b]);
    const tinTT = [0, 1, 2].flatMap((i) => [...nhom.values()].flatMap((ds) => (ds[i] ? [ds[i]] : []))).slice(0, 6);
    if (tinTT.length)
      traLoi.push({
        loai: "tin",
        tieuDe: "Tin thị trường mới nhất",
        moTa: "Tiêu đề và liên kết tới bài gốc trên báo chí tài chính.",
        ds: tinTT.map((b) => ({ tieuDe: b.tieuDe, link: b.link, nguon: b.nguon, luc: b.luc, ma: b.ma })),
        xemThem: { nhan: "Tin báo chí", href: "/bao-chi" },
      });
    return ket(["Mã tăng đột biến hôm nay", "Khối ngoại mua", "Khuyến nghị CTCK mới", "Mã tích sản"]);
  } else {
    traLoi.push({ loai: "chu", noiDung: `Mình chưa hiểu "${cau}". Hãy gõ một mã cổ phiếu (ví dụ FPT), tên công ty, hoặc chọn một gợi ý bên dưới.` });
    return ket();
  }

  const dsTra = traLoi[0];
  if (dsTra.loai === "danh-sach" && dsTra.ds.length === 0) traLoi[0] = { loai: "chu", noiDung: "Hôm nay chưa có mã nào thoả điều kiện này." };
  return ket(nganh.length ? [`Mã tích sản ${TEN_NGANH[nganh[0]].toLowerCase()}`, `${TEN_NGANH[nganh[0]]} rẻ`, `Cổ tức ${TEN_NGANH[nganh[0]].toLowerCase()}`] : GOI_Y_MAC_DINH);
}

// ---------------- Gemini: hiểu câu hỏi tự do và viết tóm tắt từ số liệu Finlo ----------------
// AI chỉ làm hai việc: (1) đổi câu hỏi tự do thành câu lệnh mà bộ quy tắc hiểu, (2) viết vài câu tóm tắt dựa đúng trên số liệu
// Finlo vừa tra được. Mọi con số vẫn do Finlo tính, AI không được tự đưa số liệu hay khuyên mua bán.

type YDinh = {
  loai: "ma" | "so-sanh" | "danh-sach" | "tai-chinh" | "giai-thich-diem" | "thi-truong" | "dot-bien" | "tin-tuc" | "khuyen-nghi" | "kien-thuc" | "ngoai-pham-vi";
  ma: string[];
  tuKhoa: string[];
  tieuChi: "tich-san" | "dau-co" | "re" | "co-tuc" | "khoi-ngoai-mua" | "khoi-ngoai-ban" | "xu-huong" | "fin-rating" | "tang-hang" | "giam-hang" | "khong";
  nganh: string;
  giaiThich: string;
};

const LUOC_DO_Y_DINH = {
  type: "OBJECT",
  properties: {
    loai: { type: "STRING", enum: ["ma", "so-sanh", "danh-sach", "tai-chinh", "giai-thich-diem", "thi-truong", "dot-bien", "tin-tuc", "khuyen-nghi", "kien-thuc", "ngoai-pham-vi"] },
    ma: { type: "ARRAY", items: { type: "STRING" } },
    tuKhoa: { type: "ARRAY", items: { type: "STRING" } },
    tieuChi: { type: "STRING", enum: ["tich-san", "dau-co", "re", "co-tuc", "khoi-ngoai-mua", "khoi-ngoai-ban", "xu-huong", "fin-rating", "tang-hang", "giam-hang", "khong"] },
    nganh: { type: "STRING" },
    giaiThich: { type: "STRING" },
  },
  required: ["loai", "ma", "tuKhoa", "tieuChi", "nganh", "giaiThich"],
};

const CUM_TIEU_CHI: Record<string, string> = {
  "tich-san": "mã tích sản",
  "dau-co": "mã đầu cơ",
  re: "rẻ",
  "co-tuc": "cổ tức cao",
  "khoi-ngoai-mua": "khối ngoại mua",
  "khoi-ngoai-ban": "khối ngoại bán",
  "xu-huong": "xu hướng mạnh",
  "fin-rating": "top",
  "tang-hang": "tăng hạng",
  "giam-hang": "giảm hạng",
};

// Chỉ lưu đệm câu trả lời thành công: lỗi hoặc quá hạn mức thì ném lỗi để lần sau hỏi lại
async function hieuCauHoiLuu(cau: string): Promise<YDinh> {
  "use cache: remote";
  cacheLife("days");
  const y = await goiGemini<YDinh>({
    heThong: `Bạn phân loại câu hỏi của nhà đầu tư chứng khoán Việt Nam cho công cụ Hỏi Finlo. Chỉ trả JSON đúng lược đồ.
- loai "ma": hỏi về 1 cổ phiếu (kể cả "có nên mua X", "X thế nào", hỏi bằng tên công ty/thương hiệu). Điền mã 3 ký tự sàn HOSE/HNX/UPCoM vào ma.
- loai "so-sanh": hỏi so sánh hoặc chọn giữa 2-3 cổ phiếu. Điền các mã.
- loai "danh-sach": muốn danh sách/gợi ý cổ phiếu theo tiêu chí. tieuChi: tich-san (dài hạn, an toàn, nắm giữ), dau-co (lướt sóng, ngắn hạn), re (định giá thấp, dưới giá trị), co-tuc, khoi-ngoai-mua, khoi-ngoai-ban, xu-huong (đang tăng mạnh), fin-rating (tốt nhất, chất lượng), tang-hang (Fin Rating vừa cải thiện, được nâng điểm trong tuần), giam-hang (Fin Rating vừa xấu đi, bị hạ điểm). nganh: tên ngành tiếng Việt nếu có (một trong: ${Object.values(TEN_NGANH).join(", ")}), không có thì "".
- loai "tai-chinh": hỏi kết quả kinh doanh, doanh thu, lợi nhuận, báo cáo tài chính của 1 cổ phiếu. Điền mã.
- loai "giai-thich-diem": hỏi vì sao điểm Fin Rating hoặc xếp hạng của 1 cổ phiếu thay đổi. Điền mã.
- loai "thi-truong": hỏi diễn biến thị trường, VN-Index, phiên hôm nay, bản tin tài chính chung.
- loai "dot-bien": hỏi mã nào tăng mạnh, tăng trần, tăng đột biến, dòng tiền hay thanh khoản đột biến trong phiên hôm nay. nganh nếu có.
- loai "tin-tuc": hỏi tin tức, sự kiện về một người (doanh nhân, lãnh đạo), công ty, tập đoàn hay chủ đề kinh tế; hoặc chỉ gõ tên một người hay tổ chức không phải mã cổ phiếu. tuKhoa: tên người/công ty/chủ đề viết đúng chính tả tiếng Việt có dấu (ví dụ "Trịnh Văn Quyết"), tối đa 2 cụm. ma: các mã cổ phiếu niêm yết liên quan rõ ràng nếu biết chắc, không thì [].
- loai "khuyen-nghi": hỏi báo cáo phân tích, khuyến nghị, giá mục tiêu của công ty chứng khoán. ma: mã được hỏi nếu có.
- loai "kien-thuc": hỏi khái niệm đầu tư/tài chính (P/E là gì, cổ tức là gì...). giaiThich: giải thích tiếng Việt dễ hiểu, tối đa 70 từ, không khuyên mua bán mã nào.
- loai "ngoai-pham-vi": không liên quan chứng khoán hoặc hỏi dự đoán giá tương lai, xin tín hiệu chắc chắn. giaiThich: một câu từ chối lịch sự.
Các trường không dùng để "" hoặc [] (riêng tieuChi để "khong").`,
    cauHoi: cau,
    json: LUOC_DO_Y_DINH,
    nhietDo: 0,
    toiDaChu: 300,
  });
  if (!y) throw new Error("Gemini không trả lời");
  return y;
}
const hieuCauHoi = (cau: string) => hieuCauHoiLuu(cau).catch(() => null);

async function tomTatAILuu(cau: string, duLieu: string): Promise<string> {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  const t = await goiGemini<string>({
    heThong: `Bạn là trợ lý của Finlo, trả lời bằng tiếng Việt, ngắn gọn 2-4 câu, giọng trung lập.
Chỉ dùng số liệu trong phần DỮ LIỆU FINLO, không thêm số liệu, tin tức hay dự đoán nào khác.
Không khuyên mua, bán hay nắm giữ; không hứa lợi nhuận. Nếu người dùng hỏi "có nên mua", hãy tóm tắt điểm mạnh, điểm cần cảnh giác theo dữ liệu và nhắc họ tự cân nhắc.
Không dùng markdown, không gạch đầu dòng, không emoji.`,
    cauHoi: `CÂU HỎI: ${cau}\n\nDỮ LIỆU FINLO:\n${duLieu}`,
    nhietDo: 0.3,
    toiDaChu: 400,
  });
  if (!t) throw new Error("Gemini không trả lời");
  return t;
}
const tomTatAI = (cau: string, duLieu: string) => tomTatAILuu(cau, duLieu).catch(() => null);

const tomTatThe = (m: TheMaHoi) =>
  `${m.ma} (${m.ten}, ${m.tenNganh ?? m.san}): giá ${(m.gia / 1000).toLocaleString("vi-VN")} nghìn đồng${m.phanTram != null ? `, hôm nay ${m.phanTram.toFixed(2)}%` : ""}; Fin Rating ${m.finRating}/10; điểm tích sản ${m.diemTichSan}, điểm đầu cơ ${m.diemDauCo}; ${
    m.hangTichSan ? `đạt điều kiện danh sách tích sản hạng ${m.hangTichSan}` : m.hangDauCo ? `đạt điều kiện danh sách đầu cơ hạng ${m.hangDauCo}` : "chưa vào danh sách tích sản hay đầu cơ"
  }; ${m.dongThuan.tot} nguồn ủng hộ, ${m.dongThuan.xau} nguồn cảnh báo.\n${m.nhanDinh.map((x) => `- [${x.huong === "tot" ? "ủng hộ" : x.huong === "xau" ? "cảnh báo" : "trung tính"}] ${x.nguon}: ${x.cau}`).join("\n")}`;

// Kết quả kinh doanh 5 quý gần nhất từ báo cáo tài chính Mofi (triệu đồng -> tỷ đồng)
async function taiChinhHoi(ma: string, ten: string): Promise<TaiChinhHoi | null> {
  const bc = await layBaoCao(ma);
  if (!bc || !bc.quy.length) return null;
  const tatCa = doanhThuLoiNhuan(bc, 9);
  const cungKy = (nay: number | null, truoc: number | null | undefined) => (nay != null && truoc != null && truoc > 0 ? (nay / truoc - 1) * 100 : null);
  const quy = tatCa.slice(-5).map((k, i, mang) => {
    const goc = tatCa.length - mang.length + i;
    const truoc = tatCa[goc - 4];
    return {
      ky: k.ky,
      doanhThu: k.doanhThu != null ? k.doanhThu / 1000 : null,
      loiNhuan: k.loiNhuan != null ? k.loiNhuan / 1000 : null,
      dtCungKy: cungKy(k.doanhThu, truoc?.doanhThu),
      lnCungKy: cungKy(k.loiNhuan, truoc?.loiNhuan),
    };
  });
  const cs = tinhChiSo(bc, 0, null);
  const p = (x: number | null, le = 1) => (x == null ? null : `${x.toLocaleString("vi-VN", { maximumFractionDigits: le })}%`);
  const chiSo = [
    ["ROE 4 quý", p(cs.roe)],
    ["ROA 4 quý", p(cs.roa)],
    ["Biên lợi nhuận gộp", bc.loai === "thuong" ? p(cs.bienGop) : null],
    ["Biên lợi nhuận ròng", p(cs.bienRong)],
    ["Nợ phải trả / vốn chủ", cs.noTrenVon != null ? `${cs.noTrenVon.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} lần` : null],
  ].flatMap(([a, b]) => (b ? [{ ten: a!, giaTri: b }] : []));
  return { ma, ten: tenGon(ten), quy, chiSo, nhanDoanhThu: bc.loai === "thuong" ? "Doanh thu" : "Thu nhập hoạt động" };
}

const ty1 = (x: number | null) => (x == null ? "?" : `${x.toLocaleString("vi-VN", { maximumFractionDigits: 0 })} tỷ`);
const vanBanTaiChinh = (t: TaiChinhHoi) =>
  [
    `${t.ma} (${t.ten}), đơn vị tỷ đồng:`,
    ...t.quy.map((k) => `${k.ky}: ${t.nhanDoanhThu.toLowerCase()} ${ty1(k.doanhThu)}${k.dtCungKy != null ? ` (${pt(k.dtCungKy)} so cùng kỳ)` : ""}, lợi nhuận sau thuế công ty mẹ ${ty1(k.loiNhuan)}${k.lnCungKy != null ? ` (${pt(k.lnCungKy)} so cùng kỳ)` : ""}`),
    `Chỉ số: ${t.chiSo.map((c) => `${c.ten} ${c.giaTri}`).join(", ")}.`,
  ].join("\n");
const vanBanGiaiThich = (g: GiaiThichDiem) =>
  [
    `${g.ma}: Fin Rating ${so(g.diemCu)} -> ${so(g.diemMoi)}, hạng ${g.hangCu} -> ${g.hangMoi} trên toàn thị trường.`,
    `Trục (trọng số): ${g.truc.map((t) => `${t.ten} (${t.trongSo}%) ${so(t.cu)} -> ${so(t.moi)}`).join("; ")}.`,
    `Chỉ tiêu đổi thứ hạng nhiều nhất (thứ hạng 0-100): ${g.chiTieuDoi.map((c) => `${c.ten} [${c.truc}] ${c.cu} -> ${c.moi}, hạng ${c.diemCu} -> ${c.diemMoi}`).join("; ") || "không có"}.`,
    `Điểm mạnh hiện tại: ${g.manh.map((c) => `${c.ten} ${c.giaTri}`).join(", ")}. Điểm yếu: ${g.yeu.map((c) => `${c.ten} ${c.giaTri}`).join(", ")}.`,
  ].join("\n");

const chuaHieu = (kq: KetQuaHoi) => kq.traLoi[0]?.loai === "chu" && kq.traLoi[0].noiDung.startsWith("Mình chưa hiểu");

// Câu bộ quy tắc và AI đều không xếp được loại: nếu câu ngắn, coi như tên người/công ty/chủ đề và tìm tin
async function tinTuDo(cau: string) {
  const tk = tuKhoaTuCau(cau);
  if (tk.length < 4 || tk.split(" ").length > 8) return null;
  return traTin([], [tk]);
}

export async function hoiFinlo(cauHoi: string): Promise<KetQuaHoi> {
  const cau = cauHoi.trim().slice(0, 200);
  const kq0 = await hoiQuyTac(cau);
  if (!cau) return kq0;
  // Không có AI: câu lạ thử tìm tin theo đúng câu gõ (thường là tên người, công ty, sự kiện)
  if (!coGemini()) return chuaHieu(kq0) ? ((await tinTuDo(cau)) ?? kq0) : kq0;
  // Câu bộ quy tắc đã hiểu thì giữ nguyên cách trả lời cũ; chỉ các câu trả lời chuyên sâu (giải thích điểm, kết quả kinh doanh,
  // thị trường) được thêm một đoạn AI ở đầu. AI hiểu câu hỏi chỉ dành cho câu nằm ngoài các mẫu.
  if (!chuaHieu(kq0)) return themAIChuyenSau(cau, kq0);
  let kq = kq0;
  {
    const y = await hieuCauHoi(cau.toLowerCase().replace(/\s+/g, " "));
    if (!y) return (await tinTuDo(cau)) ?? kq;
    if (y.loai === "tin-tuc") {
      const r = await traTin(y.ma, y.tuKhoa?.length ? y.tuKhoa : [tuKhoaTuCau(cau)]);
      return r ? themAIChuyenSau(cau, r) : kq;
    }
    if (y.loai === "kien-thuc" || y.loai === "ngoai-pham-vi") {
      kq = {
        ...kq,
        traLoi: [
          {
            loai: "ai",
            noiDung: y.giaiThich || "Câu này nằm ngoài phạm vi Hỏi Finlo.",
            ...(y.loai === "kien-thuc" ? { link: { nhan: "Từ điển thuật ngữ Finlo", href: "/thuat-ngu" } } : {}),
          },
        ],
      };
      return kq;
    }
    const lenh =
      y.loai === "ma"
        ? y.ma.slice(0, 1).join(" ")
        : y.loai === "so-sanh"
          ? `so sánh ${y.ma.slice(0, 3).join(" ")}`
          : y.loai === "tai-chinh"
            ? y.ma.length ? `${y.ma[0]} kết quả kinh doanh` : ""
            : y.loai === "giai-thich-diem"
              ? y.ma.length ? `vì sao ${y.ma[0]} đổi điểm` : ""
              : y.loai === "thi-truong"
                ? "tóm tắt thị trường hôm nay"
                : y.loai === "dot-bien"
                  ? `mã tăng đột biến hôm nay ${y.nganh}`.trim()
                  : y.loai === "khuyen-nghi"
                    ? `khuyến nghị ${y.ma.slice(0, 3).join(" ")}`.trim()
                    : `${CUM_TIEU_CHI[y.tieuChi] ?? "top"} ${y.nganh}`.trim();
    if (!lenh) return kq;
    const moi = await hoiQuyTac(lenh);
    if (chuaHieu(moi)) return kq;
    kq = moi;
    if (kq.traLoi.some((x) => x.loai === "giai-thich-diem" || x.loai === "tai-chinh") || y.loai === "thi-truong" || DU_LIEU_AI.has(kq)) return themAIChuyenSau(cau, kq);
  }

  // Câu tự do dẫn tới thẻ mã: thêm vài câu tóm tắt trả lời đúng câu người dùng hỏi, dựa trên số liệu vừa tra
  const the = kq.traLoi.flatMap((t) => (t.loai === "the" ? [t.the] : t.loai === "so-sanh" ? t.the : []));
  if (the.length) {
    const tt = await tomTatAI(cau, the.map(tomTatThe).join("\n\n"));
    if (tt) kq = { ...kq, traLoi: [{ loai: "ai", noiDung: tt }, ...kq.traLoi] };
  }
  return kq;
}

// Thêm đoạn AI cho các câu trả lời chuyên sâu; câu trả lời khác giữ nguyên
async function themAIChuyenSau(cau: string, kq: KetQuaHoi): Promise<KetQuaHoi> {
  const g = kq.traLoi.find((x) => x.loai === "giai-thich-diem");
  const tc = kq.traLoi.find((x) => x.loai === "tai-chinh");
  const thiTruong = kq.traLoi[0]?.loai === "chu" && kq.traLoi[0].link?.href === "/thi-truong";
  let ai: string | null = null;
  let link: { nhan: string; href: string } | undefined;
  const them = DU_LIEU_AI.get(kq);
  if (them) {
    ai = await tomTatAI(`${cau}. ${them.yeuCau}`, them.duLieu);
    link = them.link;
  } else if (g?.loai === "giai-thich-diem") ai = await tomTatAI(`${cau}. Hãy giải thích vì sao Fin Rating thay đổi: trục và chỉ tiêu nào kéo điểm lên hay xuống.`, vanBanGiaiThich(g.g));
  else if (tc?.loai === "tai-chinh") ai = await tomTatAI(`${cau}. Hãy nhận xét kết quả kinh doanh quý gần nhất so với cùng kỳ và xu hướng các quý.`, vanBanTaiChinh(tc.t));
  else if (thiTruong) {
    const b = banTinMoiNhat();
    if (b) {
      ai = await tomTatBanTin(b.ngay);
      link = { nhan: "Bản tin cuối phiên", href: "/ban-tin" };
    }
  }
  return ai ? { ...kq, traLoi: [{ loai: "ai", noiDung: ai, ...(link ? { link } : {}) }, ...kq.traLoi] } : kq;
}

const dong1 = dong; // tên "dong" bị trùng biến bên trong chamDanhMuc

// ---------------- Chấm danh mục cá nhân ----------------
// Trình duyệt gửi mã, khối lượng, giá vốn khi người dùng hỏi "Danh mục của tôi"; máy chủ chỉ tính rồi trả lại, không lưu.
// AI (nếu bật) chỉ nhận tỷ trọng và % lãi lỗ, không nhận số tiền.

export type MucDanhMucGui = { ma: string; kl: number; giaVon: number };

const ptGon = (x: number) => `${x.toLocaleString("vi-VN", { maximumFractionDigits: 0 })}%`;

export async function chamDanhMuc(dsGui: MucDanhMucGui[], cauHoi = "Danh mục của tôi"): Promise<KetQuaHoi> {
  const th = await layTongHop();
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));
  const ngoaiMa = new Map(th.ngoaiDs.map((d) => [d.ma, d]));

  // Gộp mã trùng (mua nhiều lần): cộng khối lượng, giá vốn bình quân
  const gop = new Map<string, MucDanhMucGui>();
  for (const m of dsGui) {
    const cu = gop.get(m.ma);
    gop.set(m.ma, cu ? { ma: m.ma, kl: cu.kl + m.kl, giaVon: (cu.kl * cu.giaVon + m.kl * m.giaVon) / (cu.kl + m.kl) } : m);
  }
  const co = [...gop.values()].flatMap((m) => {
    const d = theoMa.get(m.ma);
    const n = ngoaiMa.get(m.ma);
    const gia = d?.gia ?? n?.gia ?? 0;
    return gia > 0 ? [{ m, d, ten: d?.ten ?? n!.ten, phanTram: d?.phanTram ?? n?.phanTram ?? null, gia }] : [];
  });
  const khongGia = [...gop.keys()].filter((ma) => !co.some((x) => x.m.ma === ma));
  if (!co.length)
    return { traLoi: [{ loai: "chu", noiDung: "Chưa tra được giá các mã trong danh mục của bạn. Kiểm tra lại mã ở trang Danh mục.", link: { nhan: "Mở Danh mục", href: "/danh-muc" } }], goiY: GOI_Y_MAC_DINH, capNhat: th.capNhat };

  const tongGiaTri = co.reduce((s, x) => s + x.gia * x.m.kl, 0);
  const tongVon = co.reduce((s, x) => s + x.m.giaVon * x.m.kl, 0);
  const dong: DongDanhMucHoi[] = co
    .map(({ m, d, ten, phanTram, gia }) => ({
      ma: m.ma,
      ten: tenGon(ten),
      tyTrong: ((gia * m.kl) / tongGiaTri) * 100,
      laiLo: m.giaVon > 0 ? (gia / m.giaVon - 1) * 100 : null,
      gia,
      phanTram,
      finRating: d?.finRating ?? null,
      chenhTuan: bienDongMa(m.ma)?.chenh ?? null,
      hangTichSan: d?.hangTichSan ?? null,
      hangDauCo: d?.hangDauCo ?? null,
      tot: d?.dongThuan.tot ?? 0,
      xau: d?.dongThuan.xau ?? 0,
      dinhGia: d?.dinhGia ?? null,
    }))
    .sort((a, b) => b.tyTrong - a.tyTrong);

  const theoNganh = new Map<string, number>();
  for (const x of dong) {
    const n = theoMa.get(x.ma)?.tenNganh ?? "Chưa phân ngành";
    theoNganh.set(n, (theoNganh.get(n) ?? 0) + x.tyTrong);
  }
  const nganh = [...theoNganh].map(([ten, tyTrong]) => ({ ten, tyTrong })).sort((a, b) => b.tyTrong - a.tyTrong);

  const coDiem = dong.filter((x) => x.finRating != null);
  const tyTrongCoDiem = coDiem.reduce((s, x) => s + x.tyTrong, 0);
  const finRatingTb = tyTrongCoDiem > 0 ? Math.round((coDiem.reduce((s, x) => s + x.finRating! * x.tyTrong, 0) / tyTrongCoDiem) * 100) / 100 : null;

  // Lưu ý: điều cần cảnh giác trước, điểm tốt sau
  const xau: LuuYDanhMuc[] = [];
  const tot: LuuYDanhMuc[] = [];
  const trung: LuuYDanhMuc[] = [];
  if (dong.length >= 2 && dong[0].tyTrong > 35) xau.push({ muc: "xau", cau: `${dong[0].ma} chiếm ${ptGon(dong[0].tyTrong)} danh mục, rủi ro dồn vào một mã.` });
  if (nganh.length && nganh[0].tyTrong > 50 && dong.length >= 2) xau.push({ muc: "xau", cau: `Ngành ${nganh[0].ten.toLowerCase()} chiếm ${ptGon(nganh[0].tyTrong)} danh mục, rủi ro dồn vào một ngành.` });
  for (const x of dong) {
    if (x.finRating != null && x.finRating < 5) xau.push({ muc: "xau", cau: `${x.ma} có Fin Rating ${so(x.finRating)}/10, thuộc nhóm điểm thấp.` });
    if (x.xau > x.tot) xau.push({ muc: "xau", cau: `${x.ma} có ${x.xau} nguồn cảnh báo, nhiều hơn ${x.tot} nguồn ủng hộ.` });
    if (x.dinhGia != null && x.dinhGia <= -20) xau.push({ muc: "xau", cau: `${x.ma} đang cao hơn giá trị ước tính của Finlo khoảng ${ptGon(-x.dinhGia)}.` });
    if (x.chenhTuan != null && x.chenhTuan <= -0.2) xau.push({ muc: "xau", cau: `Fin Rating của ${x.ma} giảm ${so(-x.chenhTuan)} điểm so với tuần trước.` });
    if (x.hangTichSan) tot.push({ muc: "tot", cau: `${x.ma} đang trong danh sách Tích sản dài hạn, hạng ${x.hangTichSan}.` });
    else if (x.finRating != null && x.finRating >= 7) tot.push({ muc: "tot", cau: `${x.ma} có Fin Rating ${so(x.finRating)}/10, thuộc nhóm điểm cao.` });
    if (x.chenhTuan != null && x.chenhTuan >= 0.2) tot.push({ muc: "tot", cau: `Fin Rating của ${x.ma} tăng ${so(x.chenhTuan)} điểm so với tuần trước.` });
    if (x.hangDauCo) trung.push({ muc: "trung", cau: `${x.ma} đang trong danh sách Đầu cơ ngắn hạn (hạng ${x.hangDauCo}), hợp lướt sóng hơn là giữ lâu.` });
    if (x.finRating == null) trung.push({ muc: "trung", cau: `${x.ma} chưa được Fin Rating chấm (thanh khoản thấp hoặc thiếu báo cáo tài chính).` });
  }
  if (khongGia.length) trung.push({ muc: "trung", cau: `Không tra được giá ${khongGia.join(", ")}, nên chưa tính vào danh mục.` });
  const luuY = [...xau, ...trung, ...tot].slice(0, 12);

  // Danh mục dồn vào một ngành: gợi ý mã Tích sản ở các ngành đang chiếm ít, mỗi ngành một mã (để tham khảo, không phải lệnh mua)
  let canBang: { lyDo: string; ds: DongDanhSach[] } | undefined;
  const nganhDau = nganh[0];
  if (nganhDau && nganhDau.tyTrong > 50) {
    const nganhNang = new Set(nganh.filter((n) => n.tyTrong >= 15).map((n) => n.ten));
    const daCo = new Set(dong.map((x) => x.ma));
    const daChon = new Set<string>();
    const ds: DongDanhSach[] = [];
    for (const d of [...th.ds].filter((d) => d.hangTichSan && d.tenNganh && !nganhNang.has(d.tenNganh) && !daCo.has(d.ma)).sort((a, b) => a.hangTichSan! - b.hangTichSan!)) {
      if (daChon.has(d.tenNganh!) || ds.length >= 5) continue;
      daChon.add(d.tenNganh!);
      ds.push({ ...dong1(d, so(d.diemTichSan)), ten: `${d.tenNganh} · Tích sản hạng ${d.hangTichSan}` });
    }
    if (ds.length)
      canBang = {
        lyDo: `Danh mục đang dồn ${ptGon(nganhDau.tyTrong)} vào ngành ${nganhDau.ten.toLowerCase()}. Nếu muốn phân tán rủi ro, đây là mã Tích sản tốt nhất ở vài ngành khác để bạn tham khảo, không phải khuyến nghị mua.`,
        ds,
      };
  }

  const ket: KetQuaHoi = {
    traLoi: [
      {
        loai: "danh-muc",
        tong: { soMa: dong.length, laiLo: tongVon > 0 ? (tongGiaTri / tongVon - 1) * 100 : null, finRatingTb, soTot: tot.length, soCanhBao: xau.length },
        dong,
        nganh,
        luuY,
        ...(canBang ? { canBang } : {}),
      },
    ],
    goiY: [...dong.slice(0, 2).map((x) => x.ma), "Fin Rating tăng hạng", "Mã tích sản"],
    capNhat: th.capNhat,
  };

  if (coGemini()) {
    const duLieu = [
      `Danh mục ${dong.length} mã, lãi/lỗ chung ${ket.traLoi[0].loai === "danh-muc" && ket.traLoi[0].tong.laiLo != null ? pt(ket.traLoi[0].tong.laiLo) : "chưa rõ"}, Fin Rating bình quân theo tỷ trọng ${finRatingTb != null ? so(finRatingTb) : "chưa rõ"}/10.`,
      `Tỷ trọng theo ngành: ${nganh.map((n) => `${n.ten} ${ptGon(n.tyTrong)}`).join(", ")}.`,
      ...dong.map((x) => {
        const t = theoMa.get(x.ma);
        return `${x.ma} (${t?.tenNganh ?? "chưa phân ngành"}): tỷ trọng ${ptGon(x.tyTrong)}, lãi/lỗ ${x.laiLo != null ? pt(x.laiLo) : "?"}, Fin Rating ${x.finRating != null ? so(x.finRating) : "chưa chấm"}${x.chenhTuan ? ` (tuần này ${dauSo(x.chenhTuan)})` : ""}, ${x.tot} nguồn ủng hộ, ${x.xau} nguồn cảnh báo${x.dinhGia != null ? `, giá trị ước tính so giá ${pt(x.dinhGia)}` : ""}${x.hangTichSan ? ", trong danh sách tích sản" : x.hangDauCo ? ", trong danh sách đầu cơ" : ""}.`;
      }),
      `Lưu ý Finlo đã nêu: ${luuY.map((l) => l.cau).join(" ")}`,
      canBang ? `Finlo gợi ý tham khảo để phân tán: ${canBang.ds.map((d) => `${d.ma} (${d.ten})`).join(", ")}.` : "",
    ].join("\n");
    const tt = await tomTatAI(`${cauHoi}. Hãy nhận xét tổng thể danh mục: điểm mạnh, điểm cần cảnh giác, mức tập trung.`, duLieu);
    if (tt) ket.traLoi.unshift({ loai: "ai", noiDung: tt });
  }
  return ket;
}
