// Chuỗi theo tháng của các kênh đầu tư, cùng tính bằng đồng để đặt cạnh nhau.
import { cacheLife } from "next/cache";
import { tai, UA_FINLO } from "@/lib/tai";
import { layNenChiSo, layViMo } from "@/lib/mofi";
import { OZ_MOI_LUONG, THANG, chuoi } from "@/lib/vang-dai-han";
import { theoNam } from "@/lib/vang-vnd";

export type MaKenh = "vang" | "vnindex" | "bitcoin" | "usd";
export type KenhThang = {
  thang: string[]; // "2006-09" …
  gia: Record<MaKenh, (number | null)[]>; // đồng; VN-Index theo điểm
  laiTk: Record<string, number>; // lãi huy động bình quân từng năm, %
  lamPhat: Record<string, number>;
  namLaiCuoi: string;
  namLpCuoi: string;
};

const TU = "2006-10"; // VN-Index của nguồn bắt đầu giữa tháng 9/2006, lấy từ tháng trọn vẹn đầu tiên

// Bitcoin đóng cửa tháng, từ khi Binance có cặp BTC/USDT (8/2017)
async function layBtcThang(): Promise<Map<string, number>> {
  const doc = (r: Response) => {
    if (!r.ok) throw new Error(`Binance HTTP ${r.status}`);
    return r.json() as Promise<[number, string, string, string, string][]>;
  };
  const d = await tai("https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1M&limit=1000", 8000, doc, { headers: { "user-agent": UA_FINLO } });
  return new Map(d.map((k) => [new Date(k[0]).toISOString().slice(0, 7), Number(k[4])]));
}

export async function layKenhThang(): Promise<KenhThang | null> {
  "use cache: remote";
  cacheLife("hours");
  const [vni, tyGiaNam, tyGiaVcb, lai, lp, btc] = await Promise.all([
    layNenChiSo("VNINDEX"),
    layViMo("tt-ty-gia-usd"),
    layViMo("tt-ty-gia-vcb-ban"),
    layViMo("nh-lai-suat-huy-dong"),
    layViMo("cpi-lam-phat"),
    layBtcThang().catch(() => new Map<string, number>()),
  ]);
  if (!vni || !tyGiaNam) return null;

  // Chuỗi vàng dừng ở tháng nào thì so tới tháng đó, để mọi kênh cùng một mốc cuối
  const thang = THANG.filter((t) => t >= TU);

  // Trung bình các ngày trong tháng, giống cách tính của chuỗi giá vàng
  const tb = (ds: { t: string; v: number }[]) => {
    const m = new Map<string, { s: number; n: number }>();
    for (const { t, v } of ds) {
      const x = m.get(t) ?? { s: 0, n: 0 };
      m.set(t, { s: x.s + v, n: x.n + 1 });
    }
    return new Map([...m].map(([t, x]) => [t, x.s / x.n]));
  };
  const vniThang = tb(vni.nen.map((n) => ({ t: new Date(n.time * 1000).toISOString().slice(0, 7), v: n.close / 1000 })));
  const vcbThang = tb((tyGiaVcb?.ky ?? []).flatMap((k, i) => (tyGiaVcb!.gt[i] == null ? [] : [{ t: k.slice(0, 7), v: tyGiaVcb!.gt[i]! }])));

  // Tỷ giá: có số Vietcombank thì dùng, trước đó nối bình quân từng năm (đặt ở giữa năm) để không nhảy bậc mỗi tháng 1
  const nam = theoNam(tyGiaNam);
  const tyGia = (t: string) => {
    const co = vcbThang.get(t);
    if (co) return co;
    const x = Number(t.slice(0, 4)) + (Number(t.slice(5, 7)) - 0.5) / 12 - 0.5; // 0 = giữa năm
    const n0 = Math.floor(x);
    const a = nam.get(String(n0));
    const b = nam.get(String(n0 + 1));
    return a != null && b != null ? a + (b - a) * (x - n0) : (a ?? b ?? null);
  };

  const vang = new Map(chuoi("vang", TU).map((d) => [d.time.slice(0, 7), d.value]));
  const nhan = (x: number | undefined, t: string, heSo = 1) => {
    const g = tyGia(t);
    return x == null || g == null ? null : Math.round(x * g * heSo);
  };
  const theoNamSo = (c: Map<string, number>) => Object.fromEntries([...c].filter(([n]) => n >= "2006").map(([n, v]) => [n, Math.round(v * 100) / 100]));
  const laiTk = theoNamSo(theoNam(lai));
  const lamPhat = theoNamSo(theoNam(lp));
  return {
    thang,
    gia: {
      vang: thang.map((t) => nhan(vang.get(t), t, OZ_MOI_LUONG)),
      vnindex: thang.map((t) => (vniThang.has(t) ? Math.round(vniThang.get(t)! * 100) / 100 : null)),
      bitcoin: thang.map((t) => nhan(btc.get(t), t)),
      usd: thang.map((t) => nhan(1, t)),
    },
    laiTk,
    lamPhat,
    namLaiCuoi: Object.keys(laiTk).sort().at(-1) ?? "",
    namLpCuoi: Object.keys(lamPhat).sort().at(-1) ?? "",
  };
}
