// Cổ phiếu nước ngoài xem qua khung TradingView. Chỉ chọn mã mà khung miễn phí được phép hiện (đã thử từng mã 25/12/2026):
// sàn Hồng Kông, Nhật, Hàn, London, Singapore, Đài Loan bị chặn, nên các công ty đó đi qua bản niêm yết ở Mỹ hoặc Frankfurt.

export type SanNgoai = "NASDAQ" | "NYSE" | "AMEX" | "OTC" | "SSE" | "SZSE" | "FWB";
export type MaNgoai = { ma: string; san: SanNgoai; ten: string; lam: string; goc?: string }; // goc: nước nhà, khi xem qua sàn nước khác
export type NhomNgoai = { khoa: string; ten: string; ds: MaNgoai[] };

const m = (san: SanNgoai, ma: string, ten: string, lam: string, goc?: string): MaNgoai => ({ ma, san, ten, lam, goc });

export const NHOM_NGOAI: NhomNgoai[] = [
  {
    khoa: "cong-nghe",
    ten: "Công nghệ Mỹ",
    ds: [
      m("NASDAQ", "AAPL", "Apple", "iPhone, máy tính Mac, dịch vụ số"),
      m("NASDAQ", "MSFT", "Microsoft", "Windows, Office, điện toán đám mây Azure"),
      m("NASDAQ", "GOOGL", "Alphabet (Google)", "Tìm kiếm, YouTube, quảng cáo, đám mây"),
      m("NASDAQ", "AMZN", "Amazon", "Bán hàng trực tuyến, đám mây AWS"),
      m("NASDAQ", "META", "Meta (Facebook)", "Facebook, Instagram, WhatsApp"),
      m("NASDAQ", "TSLA", "Tesla", "Xe điện, pin lưu trữ"),
      m("NASDAQ", "NFLX", "Netflix", "Xem phim trực tuyến"),
      m("NYSE", "ORCL", "Oracle", "Cơ sở dữ liệu, đám mây doanh nghiệp"),
    ],
  },
  {
    khoa: "chip",
    ten: "Chip và bán dẫn",
    ds: [
      m("NASDAQ", "NVDA", "Nvidia", "Chip đồ hoạ và chip cho AI"),
      m("NASDAQ", "AMD", "AMD", "Bộ xử lý, chip đồ hoạ"),
      m("NASDAQ", "INTC", "Intel", "Bộ xử lý, nhà máy chip"),
      m("NASDAQ", "AVGO", "Broadcom", "Chip mạng, phần mềm hạ tầng"),
      m("NASDAQ", "QCOM", "Qualcomm", "Chip điện thoại"),
      m("NASDAQ", "MU", "Micron", "Chip nhớ"),
      m("NYSE", "TSM", "TSMC", "Gia công chip lớn nhất thế giới", "Đài Loan"),
      m("NASDAQ", "ASML", "ASML", "Máy quang khắc để sản xuất chip", "Hà Lan"),
      m("FWB", "SSU", "Samsung Electronics", "Điện thoại, chip nhớ, màn hình", "Hàn Quốc"),
      m("FWB", "HY9H", "SK Hynix", "Chip nhớ, gồm loại dùng cho AI", "Hàn Quốc"),
    ],
  },
  {
    khoa: "tieu-dung",
    ten: "Tiêu dùng và tài chính Mỹ",
    ds: [
      m("NYSE", "KO", "Coca-Cola", "Nước giải khát"),
      m("NYSE", "MCD", "McDonald's", "Chuỗi đồ ăn nhanh"),
      m("NASDAQ", "SBUX", "Starbucks", "Chuỗi cà phê"),
      m("NYSE", "NKE", "Nike", "Giày và đồ thể thao"),
      m("NYSE", "DIS", "Disney", "Phim, công viên giải trí"),
      m("NASDAQ", "COST", "Costco", "Bán lẻ kiểu kho hàng thành viên"),
      m("NYSE", "JPM", "JPMorgan Chase", "Ngân hàng lớn nhất nước Mỹ"),
      m("NYSE", "V", "Visa", "Mạng lưới thanh toán thẻ"),
      m("NYSE", "LLY", "Eli Lilly", "Dược phẩm"),
      m("NYSE", "XOM", "ExxonMobil", "Dầu khí"),
    ],
  },
  {
    khoa: "nhat",
    ten: "Nhật Bản",
    ds: [
      m("NYSE", "TM", "Toyota", "Ô tô", "Nhật Bản"),
      m("NYSE", "HMC", "Honda", "Xe máy, ô tô", "Nhật Bản"),
      m("NYSE", "SONY", "Sony", "PlayStation, cảm biến ảnh, phim nhạc", "Nhật Bản"),
      m("OTC", "NTDOY", "Nintendo", "Máy chơi game và trò chơi", "Nhật Bản"),
      m("NYSE", "MUFG", "Mitsubishi UFJ", "Ngân hàng lớn nhất Nhật Bản", "Nhật Bản"),
    ],
  },
  {
    khoa: "trung-quoc",
    ten: "Trung Quốc",
    ds: [
      m("NYSE", "BABA", "Alibaba", "Taobao, Tmall, đám mây", "Trung Quốc"),
      m("OTC", "TCEHY", "Tencent", "WeChat, trò chơi", "Trung Quốc"),
      m("NASDAQ", "PDD", "PDD (Temu)", "Bán hàng trực tuyến Pinduoduo, Temu", "Trung Quốc"),
      m("NASDAQ", "JD", "JD.com", "Bán lẻ trực tuyến, kho vận", "Trung Quốc"),
      m("NASDAQ", "BIDU", "Baidu", "Tìm kiếm, xe tự lái", "Trung Quốc"),
      m("OTC", "BYDDY", "BYD", "Xe điện, pin", "Trung Quốc"),
      m("OTC", "XIACY", "Xiaomi", "Điện thoại, đồ gia dụng, xe điện", "Trung Quốc"),
      m("SSE", "600519", "Kweichow Moutai", "Rượu Mao Đài"),
      m("SZSE", "300750", "CATL", "Pin xe điện"),
    ],
  },
  {
    khoa: "viet-nam",
    ten: "Liên quan Việt Nam",
    ds: [
      m("NASDAQ", "VFS", "VinFast", "Xe điện, thuộc Vingroup", "Việt Nam"),
      m("AMEX", "VNM", "Quỹ VanEck Vietnam ETF", "Quỹ mua cổ phiếu Việt Nam, niêm yết ở Mỹ"),
      m("NASDAQ", "GRAB", "Grab", "Gọi xe, giao đồ ăn", "Singapore"),
      m("NYSE", "SE", "Sea (Shopee)", "Shopee, trò chơi Garena", "Singapore"),
    ],
  },
  {
    khoa: "quy",
    ten: "Quỹ theo chỉ số",
    ds: [
      m("AMEX", "SPY", "SPDR S&P 500", "Quỹ theo 500 công ty lớn của Mỹ"),
      m("NASDAQ", "QQQ", "Invesco QQQ", "Quỹ theo chỉ số Nasdaq 100"),
      m("AMEX", "DIA", "SPDR Dow Jones", "Quỹ theo chỉ số Dow Jones"),
      m("AMEX", "GLD", "SPDR Gold", "Quỹ nắm giữ vàng miếng"),
    ],
  },
];

export const DS_NGOAI = NHOM_NGOAI.flatMap((n) => n.ds);

const TEN_SAN: Record<SanNgoai, { ten: string; nuoc: string; tien: string; tre: string; gio: string }> = {
  NASDAQ: { ten: "Nasdaq", nuoc: "Mỹ", tien: "USD", tre: "trễ khoảng 15 phút", gio: "21:30 – 4:00 sáng (mùa hè 20:30 – 3:00), giờ Việt Nam" },
  NYSE: { ten: "NYSE", nuoc: "Mỹ", tien: "USD", tre: "trễ khoảng 15 phút", gio: "21:30 – 4:00 sáng (mùa hè 20:30 – 3:00), giờ Việt Nam" },
  AMEX: { ten: "NYSE Arca", nuoc: "Mỹ", tien: "USD", tre: "trễ khoảng 15 phút", gio: "21:30 – 4:00 sáng (mùa hè 20:30 – 3:00), giờ Việt Nam" },
  OTC: { ten: "OTC", nuoc: "Mỹ", tien: "USD", tre: "trễ khoảng 15 phút", gio: "21:30 – 4:00 sáng (mùa hè 20:30 – 3:00), giờ Việt Nam" },
  SSE: { ten: "Thượng Hải", nuoc: "Trung Quốc", tien: "nhân dân tệ", tre: "giá cuối ngày", gio: "8:30 – 10:30 và 12:00 – 14:00, giờ Việt Nam" },
  SZSE: { ten: "Thâm Quyến", nuoc: "Trung Quốc", tien: "nhân dân tệ", tre: "giá cuối ngày", gio: "8:30 – 10:30 và 12:00 – 14:00, giờ Việt Nam" },
  FWB: { ten: "Frankfurt", nuoc: "Đức", tien: "euro", tre: "giá cuối ngày", gio: "Buổi chiều và tối, giờ Việt Nam" },
};
export const thongTinSan = (san: SanNgoai) => TEN_SAN[san];

export const maTradingView = (x: Pick<MaNgoai, "san" | "ma">) => `${x.san}:${x.ma}`;
export const timMaNgoai = (ma: string) => DS_NGOAI.find((x) => x.ma === ma);
// Mã Mỹ ngoài danh sách: 1–5 chữ cái, có thể kèm lớp cổ phiếu (BRK.B)
export const laMaMy = (ma: string) => /^[A-Z]{1,5}(\.[A-Z])?$/.test(ma);

const boDau = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
// Càng nhỏ càng khớp: đúng mã, tên bắt đầu bằng chữ đã gõ, đầu mã, trong tên, nước nhà, ngành nghề
function diemKhop(x: MaNgoai, tk: string) {
  const ma = x.ma.toLowerCase();
  const ten = boDau(x.ten);
  if (ma === tk) return 0;
  if (tk.length >= 3 && ten.startsWith(tk)) return 1;
  if (ma.startsWith(tk)) return 2;
  if (ten.includes(tk)) return 3;
  if (tk.length < 3) return 9;
  return x.goc && boDau(x.goc).includes(tk) ? 4 : boDau(x.lam).includes(tk) ? 5 : 9;
}
// Gõ đúng mã, đầu tên công ty hoặc tên nước: đủ chắc để không coi chữ đã gõ là một mã Mỹ khác
export const khopChac = (x: MaNgoai | undefined, q: string) => !!x && [0, 1, 4].includes(diemKhop(x, boDau(q.trim())));
export const khopTen = (x: MaNgoai | undefined, q: string) => !!x && diemKhop(x, boDau(q.trim())) <= 1;

export function locNgoai(q: string, soLuong = 8): MaNgoai[] {
  const tk = boDau(q.trim());
  if (!tk) return [];
  return DS_NGOAI.map((x) => ({ x, d: diemKhop(x, tk) }))
    .filter((y) => y.d < 9)
    .sort((a, b) => a.d - b.d)
    .slice(0, soLuong)
    .map((y) => y.x);
}
