// Hỏi Finlo: hiểu câu hỏi bằng quy tắc cố định (không dùng AI) và trả lời bằng chính số liệu của trang Kết luận Finlo.
// Toàn bộ 1.200 mã được chấm một lần mỗi phút rồi lưu bền; mỗi câu hỏi chỉ là tra cứu và sắp xếp trên kết quả đó.
import { cacheLife } from "next/cache";
import finRatingTho from "@/data/fin-rating.json";
import { chamTatCa } from "@/lib/ket-luan";
import type { DongDanhSach, KetQuaHoi, TheMaHoi, TraLoi } from "@/lib/hoi-finlo-kieu";
import type { KetQuaFinRating } from "@/lib/fin-rating";
import { layBangGia } from "@/lib/mofi";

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
const TU_THUONG = new Set(["tot", "top", "lai", "hom", "nao", "gia", "von", "the", "cho", "mua", "ban", "nen", "hay", "cao", "dau", "tim", "xem", "hoi", "con", "lon", "sao", "vao", "mot", "hai", "nam", "bay", "tam", "tang", "giam", "rong", "nhe", "voi", "cua", "dang", "nhu", "the", "hon", "kem", "vay", "tien", "loi", "ich", "tin", "len", "ngay", "tuan", "thang"]);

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

const GOI_Y_MAC_DINH = ["FPT", "So sánh HPG HSG", "Mã tích sản", "Mã đầu cơ", "Ngân hàng rẻ", "Cổ tức cao", "Khối ngoại mua"];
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
  for (const tu of cau.split(/[^A-Za-z0-9]+/)) {
    if (tu.length !== 3) continue;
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

export async function hoiFinlo(cauHoi: string): Promise<KetQuaHoi> {
  const th = await layTongHop();
  const cau = cauHoi.trim().slice(0, 200);
  const q = ` ${khongDau(cau).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ")} `;
  const theoMa = new Map(th.ds.map((d) => [d.ma, d]));
  const ngoaiMa = new Map(th.ngoaiDs.map((d) => [d.ma, d]));
  const traLoi: TraLoi[] = [];
  const ket = (goiY = GOI_Y_MAC_DINH): KetQuaHoi => ({ traLoi, goiY, capNhat: th.capNhat });

  if (!cau || /\b(xin chao|chao|hello|hi|giup|huong dan|lam duoc gi|biet gi)\b/.test(q)) {
    traLoi.push({
      loai: "chu",
      noiDung:
        "Mình là Hỏi Finlo, trả lời bằng số liệu tổng hợp của Finlo (Fin Rating, định giá, FL Bắt đáy, tín hiệu kỹ thuật, khối ngoại, khuyến nghị CTCK). Bạn có thể gõ:\n• Một mã: FPT, hoặc tên: Hòa Phát\n• So sánh: so sánh VCB TCB\n• Danh sách: mã tích sản, mã đầu cơ, cổ tức cao, khối ngoại mua\n• Theo ngành: ngân hàng rẻ, top chứng khoán, thép",
    });
    return ket();
  }

  let nganh: string[] = [];
  for (const [re, khoa] of BIET_DANH_NGANH) if (re.test(q)) nganh = [...nganh, ...khoa];

  let ma = timMa(cau, (m) => theoMa.has(m) || ngoaiMa.has(m));
  for (const [re, m] of THUONG_HIEU) if (re.test(q) && !ma.includes(m) && (theoMa.has(m) || ngoaiMa.has(m))) ma.push(m);
  // Gõ tên công ty: lấy mã khớp nhất (thanh khoản cao nhất), các mã cùng tên khác đưa vào gợi ý
  let cungTen: string[] = [];
  if (ma.length === 0 && !nganh.length && !/\b(top|tich san|dau co|co tuc|khoi ngoai|nuoc ngoai|re|dinh gia|fin rating|diem cao|xu huong)\b/.test(q)) {
    const tim = timTheoTen(cau, [...th.ds, ...th.ngoaiDs]);
    ma = tim.slice(0, 1);
    cungTen = tim.slice(1, 3);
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
  } else if (/\b(vn ?index|vni|thi truong|chi so)\b/.test(q)) {
    traLoi.push({ loai: "chu", noiDung: "Toàn cảnh thị trường (chỉ số, bản đồ nhiệt, khối ngoại) có ở trang Tổng quan thị trường; tóm tắt sau phiên ở Bản tin cuối phiên.", link: { nhan: "Mở Tổng quan thị trường", href: "/thi-truong" } });
    return ket();
  } else {
    traLoi.push({ loai: "chu", noiDung: `Mình chưa hiểu "${cau}". Hãy gõ một mã cổ phiếu (ví dụ FPT), tên công ty, hoặc chọn một gợi ý bên dưới.` });
    return ket();
  }

  const dsTra = traLoi[0];
  if (dsTra.loai === "danh-sach" && dsTra.ds.length === 0) traLoi[0] = { loai: "chu", noiDung: "Hôm nay chưa có mã nào thoả điều kiện này." };
  return ket(nganh.length ? [`Mã tích sản ${TEN_NGANH[nganh[0]].toLowerCase()}`, `${TEN_NGANH[nganh[0]]} rẻ`, `Cổ tức ${TEN_NGANH[nganh[0]].toLowerCase()}`] : GOI_Y_MAC_DINH);
}
