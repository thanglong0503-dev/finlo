// Thử chiến lược: chạy lại một quy tắc mua bán trên giá quá khứ. Tính ngay trong trình duyệt, không tốn máy chủ.
// Không nhìn trước tương lai: tín hiệu chốt ở giá đóng cửa hôm nay, mua bán ở giá mở cửa phiên sau.

import { macd, rsi, sma, type NenCB } from "@/lib/chi-bao";

export const PHI = 0.0015; // phí môi giới mỗi chiều
export const THUE_BAN = 0.001; // thuế thu nhập trên tiền bán
export const TRUOT_GIA = 0.001; // mua cao hơn, bán thấp hơn giá mở cửa một chút
export const LO = 100;
const PHIEN_CHO_BAN = 2; // T+2: mua phiên này, hai phiên sau mới bán được

export type KhoaQuyTac = "gia-ma" | "ma-cat" | "vuot-dinh" | "rsi" | "macd";
type ThamSo = { nhan: string; chon: number[] };
export type QuyTac = { khoa: KhoaQuyTac; ten: string; moTa: (a: number, b: number) => string; thamSo: ThamSo[]; macDinh: [number, number] };

export const QUY_TAC: QuyTac[] = [
  {
    khoa: "gia-ma",
    ten: "Giá vượt đường trung bình",
    moTa: (a) => `Mua khi giá đóng cửa nằm trên trung bình ${a} phiên, bán khi rơi xuống dưới.`,
    thamSo: [{ nhan: "Trung bình (phiên)", chon: [10, 20, 50, 100, 200] }],
    macDinh: [50, 0],
  },
  {
    khoa: "ma-cat",
    ten: "Hai đường trung bình cắt nhau",
    moTa: (a, b) => `Mua khi trung bình ${a} phiên lên trên trung bình ${b} phiên, bán khi xuống dưới.`,
    thamSo: [
      { nhan: "Đường ngắn (phiên)", chon: [5, 10, 20, 50] },
      { nhan: "Đường dài (phiên)", chon: [20, 50, 100, 200] },
    ],
    macDinh: [20, 50],
  },
  {
    khoa: "vuot-dinh",
    ten: "Vượt đỉnh cũ",
    moTa: (a, b) => `Mua khi giá đóng cửa vượt đỉnh ${a} phiên trước đó, bán khi thủng đáy ${b} phiên.`,
    thamSo: [
      { nhan: "Đỉnh (phiên)", chon: [20, 55, 120, 250] },
      { nhan: "Đáy (phiên)", chon: [10, 20, 50] },
    ],
    macDinh: [55, 20],
  },
  {
    khoa: "rsi",
    ten: "Mua lúc bán quá đà (RSI)",
    moTa: (a, b) => `Mua khi RSI 14 phiên từ dưới ${a} đi lên lại, bán khi RSI đạt ${b}.`,
    thamSo: [
      { nhan: "Mua khi RSI vượt lại", chon: [20, 25, 30, 35, 40] },
      { nhan: "Bán khi RSI đạt", chon: [50, 60, 70, 80] },
    ],
    macDinh: [30, 70],
  },
  {
    khoa: "macd",
    ten: "MACD cắt đường tín hiệu",
    moTa: () => "Mua khi MACD (12, 26, 9) lên trên đường tín hiệu, bán khi xuống dưới.",
    thamSo: [],
    macDinh: [0, 0],
  },
];

// Mofi nối hai nguồn giá tại ngày này: phần trước chưa điều chỉnh các lần chia tách, cổ tức về sau, nên giá rơi giả
// (TCB −35%, FPT −9,5%). Nhân lại phần trước cho liền mạch, coi như phiên đó mở cửa bằng giá đóng cửa phiên trước.
const NGAY_NOI = Date.parse("2023-05-04T00:00:00+07:00") / 1000;

export function noiMachGia(nen: NenCB[]): NenCB[] {
  const j = nen.findIndex((x) => x.time >= NGAY_NOI);
  const k = j > 0 ? nen[j].open / nen[j - 1].close : 1;
  const nhan = k > 0 && Number.isFinite(k) ? k : 1;
  return nen.map((x, i) => {
    const h = i < j ? nhan : 1;
    // Nguồn làm tròn lệch nên có nến giá cao nhất lại thấp hơn giá đóng cửa
    return { ...x, open: x.open * h, close: x.close * h, high: Math.max(x.open, x.high, x.low, x.close) * h, low: Math.min(x.open, x.high, x.low, x.close) * h };
  });
}

// Cuối mỗi phiên, quy tắc muốn đang giữ cổ phiếu (true) hay cầm tiền (false)
export function tinHieuGiu(nen: NenCB[], khoa: KhoaQuyTac, a: number, b: number): boolean[] {
  const dong = nen.map((x) => x.close);
  if (khoa === "gia-ma") {
    const m = sma(dong, a);
    return dong.map((x, i) => m[i] != null && x > m[i]!);
  }
  if (khoa === "ma-cat") {
    const ngan = sma(dong, a);
    const dai = sma(dong, b);
    return dong.map((_, i) => ngan[i] != null && dai[i] != null && ngan[i]! > dai[i]!);
  }
  if (khoa === "macd") {
    const { duong: m, tin: t } = macd(dong);
    return dong.map((_, i) => m[i] != null && t[i] != null && m[i]! > t[i]!);
  }
  // Hai quy tắc còn lại có điểm mua và điểm bán riêng, ở giữa thì giữ nguyên trạng thái
  const r = khoa === "rsi" ? rsi(dong) : [];
  let giu = false;
  return nen.map((x, i) => {
    if (khoa === "rsi") {
      if (r[i] == null || r[i - 1] == null) return false;
      if (giu) giu = r[i]! < b;
      else giu = r[i - 1]! < a && r[i]! >= a;
      return giu;
    }
    if (i < Math.max(a, b)) return false;
    if (giu) {
      let day = Infinity;
      for (let j = i - b; j < i; j++) day = Math.min(day, nen[j].low);
      giu = x.close >= day;
    } else {
      let dinh = 0;
      for (let j = i - a; j < i; j++) dinh = Math.max(dinh, nen[j].high);
      giu = x.close > dinh;
    }
    return giu;
  });
}

export type LenhThu = { mua: number; giaMua: number; ban: number | null; giaBan: number; soPhien: number; lai: number; lyDo: "tin-hieu" | "cat-lo" | "dang-giu" };
export type KetQuaThu = {
  taiSan: number[]; // theo từng phiên từ `tu`
  lenh: LenhThu[];
  lai: number; // %
  sut: number; // %, số âm
  phiThue: number; // đồng
  phienGiu: number; // % số phiên có cổ phiếu
  khongDuLo: boolean;
};

type CaiDat = {
  tu: number; // phiên đầu tiên được mua bán
  von: number;
  catLo?: number; // %, 0 là không dùng
  lamTron?: (gia: number, mua: boolean) => number; // chỉ dùng khi đối chiếu với phần mềm khác
};

export function chayThu(nen: NenCB[], giu: boolean[], { tu, von, catLo = 0, lamTron = (x) => x }: CaiDat): KetQuaThu {
  let tien = von;
  let cp = 0;
  let chiMua = 0;
  let phiThue = 0;
  let canCat = false; // đã chạm mức cắt lỗ, chờ bán
  let khoa = false; // vừa cắt lỗ: đợi quy tắc báo bán rồi báo mua lại mới vào tiếp
  let phienGiu = 0;
  let khongDuLo = false;
  let iMua = 0;
  let dinh = von;
  let sut = 0;
  const lenh: LenhThu[] = [];
  const taiSan: number[] = [];

  for (let i = tu; i < nen.length; i++) {
    const c = nen[i];
    const truoc = nen[i - 1];
    const tin = i > 0 && giu[i - 1];
    if (!tin) khoa = false;
    // Cả phiên chỉ một giá và lệch gần hết biên độ: trắng bên bán (trần) hoặc trắng bên mua (sàn), không khớp được
    const lech = truoc && c.high === c.low ? c.open / truoc.close - 1 : 0;
    if (!cp && tin && !khoa && lech < 0.065) {
      const gia = lamTron(c.open * (1 + TRUOT_GIA), true);
      const sl = Math.floor(tien / (gia * (1 + PHI)) / LO) * LO;
      if (sl > 0) {
        cp = sl;
        iMua = i;
        chiMua = sl * gia * (1 + PHI);
        phiThue += sl * gia * PHI;
        tien -= chiMua;
        lenh.push({ mua: c.time, giaMua: gia, ban: null, giaBan: c.close, soPhien: 0, lai: 0, lyDo: "dang-giu" });
      } else khongDuLo = true;
    } else if (cp && (!tin || canCat) && i - iMua >= PHIEN_CHO_BAN && lech > -0.065) {
      const gia = lamTron(c.open * (1 - TRUOT_GIA), false);
      const thu = cp * gia * (1 - PHI - THUE_BAN);
      phiThue += cp * gia * (PHI + THUE_BAN);
      Object.assign(lenh[lenh.length - 1], { ban: c.time, giaBan: gia, soPhien: i - iMua, lai: (thu / chiMua - 1) * 100, lyDo: canCat && tin ? "cat-lo" : "tin-hieu" });
      tien += thu;
      khoa = canCat && tin;
      cp = 0;
      canCat = false;
    }
    if (cp) {
      phienGiu++;
      if (catLo && c.close <= lenh[lenh.length - 1].giaMua * (1 - catLo / 100)) canCat = true;
    }
    const ts = tien + cp * c.close;
    taiSan.push(ts);
    dinh = Math.max(dinh, ts);
    sut = Math.min(sut, ts / dinh - 1);
  }
  if (cp) {
    const cuoi = nen[nen.length - 1];
    Object.assign(lenh[lenh.length - 1], { giaBan: cuoi.close, soPhien: nen.length - 1 - iMua, lai: ((cp * cuoi.close) / chiMua - 1) * 100 });
  }
  return { taiSan, lenh, lai: ((taiSan[taiSan.length - 1] ?? von) / von - 1) * 100, sut: sut * 100, phiThue, phienGiu: taiSan.length ? (phienGiu / taiSan.length) * 100 : 0, khongDuLo };
}

// Số phiên giá nhảy quá mọi biên độ (rộng nhất là 15% ở UPCOM): thường do dữ liệu chưa điều chỉnh, kết quả dễ sai
export const soPhienBatThuong = (nen: NenCB[], tu: number) =>
  nen.filter((x, i) => i > tu && x.time - nen[i - 1].time < 12 * 86400 && Math.abs(x.close / nen[i - 1].close - 1) > 0.16).length;
