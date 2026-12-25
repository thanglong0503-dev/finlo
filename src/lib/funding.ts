// So phí funding giữa các sàn. Trình duyệt gọi thẳng API công khai của từng sàn (đều cho phép), không qua máy chủ Finlo.

export type KhoaSan = "binance" | "okx" | "bybit" | "bitget" | "gate" | "hyper";
export const SAN: { khoa: KhoaSan; ten: string }[] = [
  { khoa: "binance", ten: "Binance" },
  { khoa: "okx", ten: "OKX" },
  { khoa: "bybit", ten: "Bybit" },
  { khoa: "bitget", ten: "Bitget" },
  { khoa: "gate", ten: "Gate" },
  { khoa: "hyper", ten: "Hyperliquid" },
];

// ky: % mỗi kỳ, gio: số giờ một kỳ. Mỗi sàn một chu kỳ khác nhau nên muốn so phải quy về cùng một ngày.
export type PhiSan = { ky: number; gio: number; ngay: number };
export type DongFunding = { ma: string; gia: number; kl: number; san: Partial<Record<KhoaSan, PhiSan>> };
export type BangFunding = { ds: DongFunding[]; loi: KhoaSan[]; cho: KhoaSan[]; luc: number };

type Tho = { ma: string; gia: number; ky: number; gio: number; kl?: number };

async function nap<T>(url: string, mo?: RequestInit, cho = 15_000): Promise<T> {
  const r = await fetch(url, { ...mo, signal: AbortSignal.timeout(cho) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json() as Promise<T>;
}

// Đồng giá quá nhỏ được gộp 1.000 hay 1.000.000 đơn vị, mỗi sàn ghi một kiểu: 1000PEPE, SHIB1000, kPEPE.
// Đưa về cùng tên và cùng giá một đơn vị.
export function chuanMa(ten: string, gia: number): { ma: string; gia: number } {
  const m = /^(10{3,6})([A-Z].*)$/.exec(ten) ?? /^(k)([A-Z].*)$/.exec(ten);
  if (m) return { ma: m[2], gia: gia / (m[1] === "k" ? 1000 : Number(m[1])) };
  const s = /^([A-Z]+)(1000)$/.exec(ten);
  return s ? { ma: s[1], gia: gia / 1000 } : { ma: ten, gia };
}

type Hang = Record<string, string>;

// Binance có cả hợp đồng cổ phiếu, vàng; chỉ giữ tiền số. Danh sách ít đổi nên tải một lần.
let capTienSo: Promise<Set<string>> | null = null;
const layCap = () =>
  (capTienSo ??= nap<{ symbols: { symbol: string; underlyingType: string; contractType: string; status: string }[] }>("https://fapi.binance.com/fapi/v1/exchangeInfo")
    .then((d) => new Set(d.symbols.filter((x) => x.underlyingType === "COIN" && x.contractType === "PERPETUAL" && x.status === "TRADING").map((x) => x.symbol)))
    .catch((e) => {
      capTienSo = null;
      throw e;
    }));

// Gate chỉ ghi chu kỳ trong gói thông tin hợp đồng nặng hơn 1 MB, có lúc tải nửa phút. Chu kỳ ít đổi nên nhớ trong máy một ngày.
const KHOA_GATE = "finlo-gate-chu-ky";
async function layGioGate(): Promise<Record<string, number>> {
  try {
    const x = JSON.parse(localStorage.getItem(KHOA_GATE) ?? "null") as { luc: number; gio: Record<string, number> } | null;
    if (x && Date.now() - x.luc < 86_400_000) return x.gio;
  } catch {
    // Không đọc được bộ nhớ trình duyệt: tải lại
  }
  const d = await nap<{ name: string; funding_interval: number; in_delisting: boolean }[]>("https://api.gateio.ws/api/v4/futures/usdt/contracts", undefined, 60_000);
  const gio = Object.fromEntries(d.filter((x) => x.name.endsWith("_USDT") && !x.in_delisting).map((x) => [x.name, x.funding_interval / 3600]));
  try {
    localStorage.setItem(KHOA_GATE, JSON.stringify({ luc: Date.now(), gio }));
  } catch {
    // Không lưu được thì lần sau tải lại
  }
  return gio;
}

const NGUON: Record<KhoaSan, () => Promise<Tho[]>> = {
  binance: async () => {
    const [pi, ky, tk, cap] = await Promise.all([
      nap<Hang[]>("https://fapi.binance.com/fapi/v1/premiumIndex"),
      nap<{ symbol: string; fundingIntervalHours: number }[]>("https://fapi.binance.com/fapi/v1/fundingInfo"),
      nap<Hang[]>("https://fapi.binance.com/fapi/v1/ticker/24hr"),
      layCap(),
    ]);
    const gio = new Map(ky.map((x) => [x.symbol, x.fundingIntervalHours]));
    const kl = new Map(tk.map((x) => [x.symbol, Number(x.quoteVolume)]));
    return pi
      .filter((x) => x.symbol.endsWith("USDT") && cap.has(x.symbol))
      .map((x) => ({ ma: x.symbol.slice(0, -4), gia: Number(x.markPrice), ky: Number(x.lastFundingRate), gio: gio.get(x.symbol) ?? 8, kl: kl.get(x.symbol) ?? 0 }));
  },
  okx: async () => {
    const [f, t] = await Promise.all([
      nap<{ data: Hang[] }>("https://www.okx.com/api/v5/public/funding-rate?instId=ANY"),
      nap<{ data: Hang[] }>("https://www.okx.com/api/v5/market/tickers?instType=SWAP"),
    ]);
    const gia = new Map(t.data.map((x) => [x.instId, Number(x.last)]));
    return f.data
      .filter((x) => x.instId.endsWith("-USDT-SWAP"))
      .map((x) => ({ ma: x.instId.slice(0, -10), gia: gia.get(x.instId) ?? 0, ky: Number(x.fundingRate), gio: (Number(x.nextFundingTime) - Number(x.fundingTime)) / 3600_000 }));
  },
  bybit: async () => {
    const d = await nap<{ result: { list: Hang[] } }>("https://api.bybit.com/v5/market/tickers?category=linear");
    return d.result.list
      .filter((x) => x.symbol.endsWith("USDT") && x.fundingRate !== "")
      .map((x) => ({ ma: x.symbol.slice(0, -4), gia: Number(x.markPrice), ky: Number(x.fundingRate), gio: Number(x.fundingIntervalHour) }));
  },
  bitget: async () => {
    const [f, t] = await Promise.all([
      nap<{ data: Hang[] }>("https://api.bitget.com/api/v2/mix/market/current-fund-rate?productType=USDT-FUTURES"),
      nap<{ data: Hang[] }>("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES"),
    ]);
    const gia = new Map(t.data.map((x) => [x.symbol, Number(x.lastPr)]));
    return f.data
      .filter((x) => x.symbol.endsWith("USDT"))
      .map((x) => ({ ma: x.symbol.slice(0, -4), gia: gia.get(x.symbol) ?? 0, ky: Number(x.fundingRate), gio: Number(x.fundingRateInterval) }));
  },
  gate: async () => {
    const [gio, d] = await Promise.all([layGioGate(), nap<Hang[]>("https://api.gateio.ws/api/v4/futures/usdt/tickers")]);
    return d.filter((x) => gio[x.contract]).map((x) => ({ ma: x.contract.slice(0, -5), gia: Number(x.mark_price), ky: Number(x.funding_rate), gio: gio[x.contract] }));
  },
  hyper: async () => {
    const [m, c] = await nap<[{ universe: { name: string; isDelisted?: boolean }[] }, Hang[]]>("https://api.hyperliquid.xyz/info", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"type":"metaAndAssetCtxs"}',
    });
    // Hyperliquid tính funding mỗi giờ
    return m.universe.flatMap((u, i) => (u.isDelisted || !c[i] ? [] : [{ ma: u.name, gia: Number(c[i].markPx), ky: Number(c[i].funding), gio: 1 }]));
  },
};

const SO_MA = 200;

// Sàn nào trả lời thì báo bảng mới ngay, không bắt cả bảng chờ sàn chậm nhất. Hàm xong khi mọi sàn đã trả lời hoặc lỗi.
export async function taiFunding(khiCo: (b: BangFunding) => void): Promise<void> {
  const kq: Partial<Record<KhoaSan, Tho[] | "loi">> = {};
  let coBang = false;
  await Promise.all(
    SAN.map(async ({ khoa }) => {
      kq[khoa] = await NGUON[khoa]().catch(() => "loi" as const);
      // Chờ Binance trước vì danh sách đồng và khối lượng lấy theo sàn này
      const b = kq.binance ? ghepBang(kq) : null;
      if (b) {
        coBang = true;
        khiCo(b);
      }
    }),
  );
  if (!coBang) throw new Error("Không sàn nào trả lời");
}

function ghepBang(kq: Partial<Record<KhoaSan, Tho[] | "loi">>): BangFunding | null {
  const loi = SAN.filter((s) => kq[s.khoa] === "loi").map((s) => s.khoa);
  const cho = SAN.filter((s) => !kq[s.khoa]).map((s) => s.khoa);
  const theoSan = SAN.map((s) => {
    const r = kq[s.khoa];
    const bang = new Map<string, Tho>();
    if (r && r !== "loi") for (const x of r) {
      const c = chuanMa(x.ma, x.gia);
      if (c.gia > 0 && x.gio > 0 && Number.isFinite(x.ky)) bang.set(c.ma, { ...x, ...c });
    }
    return { khoa: s.khoa, bang };
  });
  // Lấy danh sách mã theo Binance (khối lượng lớn nhất); Binance bị chặn thì dùng sàn đầu tiên còn trả lời
  const goc = theoSan.find((x) => x.bang.size > 0);
  if (!goc) return null;
  const ds = [...goc.bang.values()]
    .sort((a, b) => (b.kl ?? 0) - (a.kl ?? 0))
    .slice(0, SO_MA)
    .map((g): DongFunding => {
      const san: DongFunding["san"] = {};
      for (const { khoa, bang } of theoSan) {
        const x = bang.get(g.ma);
        // Trùng tên nhưng giá lệch hẳn là hai đồng khác nhau, bỏ
        if (!x || Math.abs(x.gia / g.gia - 1) > 0.05) continue;
        const ky = x.ky * 100;
        san[khoa] = { ky, gio: x.gio, ngay: (ky * 24) / x.gio };
      }
      return { ma: g.ma, gia: g.gia, kl: g.kl ?? 0, san };
    })
    .filter((x) => Object.keys(x.san).length >= 2);
  return ds.length ? { ds, loi, cho, luc: Date.now() } : null;
}

// Sàn rẻ nhất và đắt nhất cho người giữ Long (Short thì ngược lại)
export function haiDau(d: DongFunding) {
  const x = SAN.flatMap((s) => (d.san[s.khoa] ? [{ ...s, ngay: d.san[s.khoa]!.ngay }] : [])).sort((a, b) => a.ngay - b.ngay);
  return { thap: x[0], cao: x[x.length - 1], chenh: x[x.length - 1].ngay - x[0].ngay };
}
