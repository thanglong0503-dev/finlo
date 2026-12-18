// Nhiệt kế cơn sốt vàng Việt Nam: gộp các dấu hiệu người mua trong nước đang đổ xô vào vàng thành điểm 0 – 100.
import khoVang from "@/data/vang-trong-nuoc.json";
import type { BangVang } from "@/lib/mofi";
import duLieu from "@/data/vang-dai-han.json";

type Kho = { ngay: string[]; gia: Record<string, Record<string, { mua: (number | null)[]; ban: (number | null)[] }>> };

// Đổi một số đo ra điểm 0 – 100 theo hai mốc: tai0 cho 0 điểm, tai100 cho 100 điểm
const diem = (x: number, tai0: number, tai100: number) => Math.max(0, Math.min(100, ((x - tai0) / (tai100 - tai0)) * 100));

export const THANH_PHAN = [
  {
    ma: "chenh",
    ten: "Chênh lệch trong nước – thế giới",
    trongSo: 40,
    mo: "Giá bán vàng miếng cao hơn giá thế giới quy đổi bao nhiêu phần trăm. Cầu trong nước vượt cung thì chênh lệch tăng vọt.",
    moc: [0, 20],
  },
  {
    ma: "muaBan",
    ten: "Chênh lệch mua – bán",
    trongSo: 20,
    mo: "Tiệm vàng nới khoảng cách giữa giá bán ra và giá mua vào khi khách mua dồn dập hoặc giá biến động mạnh.",
    moc: [1, 5],
  },
  {
    ma: "da",
    ten: "Đà tăng 30 ngày trong nước",
    trongSo: 20,
    mo: "Giá vàng miếng thay đổi bao nhiêu phần trăm so với khoảng 30 ngày trước.",
    moc: [-10, 15],
  },
  {
    ma: "theGioi",
    ten: "Độ nóng của vàng thế giới",
    trongSo: 20,
    mo: "Giá thế giới tháng gần nhất so với trung bình 12 tháng. Cao nghĩa là vàng thế giới vừa tăng mạnh.",
    moc: [-10, 30],
  },
] as const;

export type MaThanhPhan = (typeof THANH_PHAN)[number]["ma"];

export const MUC = [
  { tu: 0, ten: "Lạnh", mau: "--san-gia", mo: "Ít người mua, giá trong nước sát thế giới." },
  { tu: 20, ten: "Mát", mau: "--nhan", mo: "Thị trường bình lặng." },
  { tu: 40, ten: "Bình thường", mau: "--chu", mo: "Không có dấu hiệu bất thường." },
  { tu: 60, ten: "Nóng", mau: "--dung", mo: "Người mua bắt đầu đổ xô, giá trong nước cao hơn thế giới rõ rệt." },
  { tu: 80, ten: "Sốt", mau: "--giam", mo: "Cầu vượt cung mạnh. Những lần sốt trước, người mua đuổi thường chịu chênh lệch lớn." },
];

export const mucCua = (d: number) => [...MUC].reverse().find((m) => d >= m.tu)!;

// Độ nóng thế giới theo tháng: giá tháng / trung bình 12 tháng gần nhất - 1 (%)
function nongTheGioi(): Map<string, number> {
  const v = duLieu.vang;
  const out = new Map<string, number>();
  for (let i = 11; i < v.length; i++) {
    const tb = v.slice(i - 11, i + 1).reduce((s, x) => s + x, 0) / 12;
    out.set(duLieu.thang[i], (v[i] / tb - 1) * 100);
  }
  return out;
}

// Chênh lệch mua – bán vàng miếng (%) theo ngày, trung bình các thương hiệu có đủ hai giá
function muaBanTheoNgay(): Map<string, number> {
  const kho = khoVang as Kho;
  const out = new Map<string, number>();
  kho.ngay.forEach((n, i) => {
    const ds: number[] = [];
    for (const sp of Object.values(kho.gia)) {
      const m = sp["mieng-luong"]?.mua[i];
      const b = sp["mieng-luong"]?.ban[i];
      if (m && b) ds.push(((b - m) / b) * 100);
    }
    if (ds.length) out.set(n, ds.reduce((s, x) => s + x, 0) / ds.length);
  });
  return out;
}

export type DiemNgay = { ngay: string; diem: number; so: Partial<Record<MaThanhPhan, number>>; con: Partial<Record<MaThanhPhan, number>> };

export function tinhNhietKe(vang: BangVang) {
  const tg = vang.lichSu.find((d) => d.ma === "the-gioi");
  const th = vang.lichSu.find((d) => d.ma !== "the-gioi");
  const tgNgay = new Map((tg?.diem ?? []).map((p) => [p.time, p.value]));
  const nong = nongTheGioi();
  const thangCuoi = duLieu.thang.at(-1)!;
  const muaBan = muaBanTheoNgay();
  // Bổ sung chênh lệch mua – bán của hôm nay từ bảng giá mới nhất
  const homNay = (() => {
    const ds = vang.thuongHieu.flatMap((t) => {
      const g = t.gia["mieng-luong"];
      return g?.mua && g.ban ? [((g.ban - g.mua) / g.ban) * 100] : [];
    });
    return ds.length ? ds.reduce((s, x) => s + x, 0) / ds.length : null;
  })();

  const ban = th?.diem ?? [];
  const chuoi: DiemNgay[] = [];
  ban.forEach((p, i) => {
    const g = tgNgay.get(p.time);
    if (!g) return;
    const so: DiemNgay["so"] = { chenh: (p.value / g - 1) * 100 };
    // Giá khoảng 30 ngày trước: điểm gần nhất không muộn hơn 30 ngày trước
    const moc = new Date(new Date(p.time).getTime() - 30 * 864e5).toISOString().slice(0, 10);
    const truoc = [...ban.slice(0, i)].reverse().find((q) => q.time <= moc);
    if (truoc) so.da = (p.value / truoc.value - 1) * 100;
    const mb = muaBan.get(p.time) ?? (i === ban.length - 1 ? homNay : null);
    if (mb != null) so.muaBan = mb;
    const thang = p.time.slice(0, 7);
    so.theGioi = nong.get(thang <= thangCuoi ? thang : thangCuoi);
    const con: DiemNgay["con"] = {};
    let tong = 0;
    let trongSo = 0;
    for (const tp of THANH_PHAN) {
      const x = so[tp.ma];
      if (x == null) continue;
      con[tp.ma] = diem(x, tp.moc[0], tp.moc[1]);
      tong += con[tp.ma]! * tp.trongSo;
      trongSo += tp.trongSo;
    }
    if (trongSo >= 60) chuoi.push({ ngay: p.time, diem: Math.round(tong / trongSo), so, con });
  });
  return { chuoi, cuoi: chuoi.at(-1) ?? null, thuongHieu: th?.ten ?? "", soNgayMuaBan: muaBan.size };
}
