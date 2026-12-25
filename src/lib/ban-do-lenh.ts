// Bản đồ sổ lệnh: giữ một bản sao sổ lệnh Binance trong trình duyệt, cứ vài giây chụp lại thành một cột.
// Sàn không cho xem lại sổ lệnh cũ miễn phí nên bản đồ chỉ có từ lúc mở trang.

export type AnhSoLenh = { lastUpdateId: number; bids: [string, string][]; asks: [string, string][] };
export type ThayDoi = { U: number; u: number; b: [string, string][]; a: [string, string][] };

// Một cột: tiền đang chờ (USD) ở từng khoảng giá liên tiếp, khoảng đầu tiên có số thứ tự `dau`.
// Số dương là lệnh chờ mua, số âm là lệnh chờ bán.
export type Cot = { luc: number; gia: number; dau: number; gt: Float32Array };

export const TAM_NHIN = 0.02; // lưu tới ±2% quanh giá

// Bề rộng một khoảng giá: khoảng 0,02% giá, làm tròn về 1, 2, 5 × 10^n
export function buocGia(gia: number) {
  const x = gia * 0.0002;
  const muoi = 10 ** Math.floor(Math.log10(x));
  const n = x / muoi;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * muoi;
}

export class SoLenhDay {
  mua = new Map<number, number>();
  ban = new Map<number, number>();
  private cuoi = 0;
  private cho: ThayDoi[] = [];

  get san() {
    return this.cuoi > 0;
  }

  xoa() {
    this.mua.clear();
    this.ban.clear();
    this.cuoi = 0;
    this.cho = [];
  }

  // Theo hướng dẫn của Binance: gom thay đổi trước, tải ảnh chụp, rồi áp các thay đổi mới hơn ảnh chụp.
  // Trả về false khi ảnh chụp cũ hơn thay đổi đầu tiên đã gom hoặc bị hụt giữa chừng: phải tải ảnh khác.
  napAnh(anh: AnhSoLenh): boolean {
    this.mua = new Map(anh.bids.map(([p, q]) => [Number(p), Number(q)]));
    this.ban = new Map(anh.asks.map(([p, q]) => [Number(p), Number(q)]));
    this.cuoi = anh.lastUpdateId;
    const cho = this.cho;
    this.cho = [];
    for (const x of cho) if (!this.nhan(x)) return false;
    return true;
  }

  nhan(x: ThayDoi): boolean {
    if (!this.cuoi) {
      this.cho.push(x);
      return true;
    }
    if (x.u <= this.cuoi) return true;
    if (x.U > this.cuoi + 1) {
      this.xoa();
      this.cho.push(x);
      return false;
    }
    for (const [ben, ds] of [[this.mua, x.b], [this.ban, x.a]] as const)
      for (const [p, q] of ds) {
        const kl = Number(q);
        if (kl > 0) ben.set(Number(p), kl);
        else ben.delete(Number(p));
      }
    this.cuoi = x.u;
    return true;
  }

  giaGiua(): number | null {
    let mua = 0;
    let ban = Infinity;
    for (const p of this.mua.keys()) if (p > mua) mua = p;
    for (const p of this.ban.keys()) if (p < ban) ban = p;
    return mua > 0 && ban < Infinity ? (mua + ban) / 2 : null;
  }

  chup(buoc: number, luc: number): Cot | null {
    const gia = this.giaGiua();
    if (gia == null) return null;
    const dau = Math.floor((gia * (1 - TAM_NHIN)) / buoc);
    const n = Math.floor((gia * (1 + TAM_NHIN)) / buoc) - dau + 1;
    const mua = new Float32Array(n);
    const ban = new Float32Array(n);
    for (const [ben, gt] of [[this.mua, mua], [this.ban, ban]] as const)
      for (const [p, q] of ben) {
        const i = Math.floor(p / buoc + 1e-9) - dau;
        if (i >= 0 && i < n) gt[i] += p * q;
      }
    // Khoảng chứa giá hiện tại có cả hai bên: giữ bên lớn hơn
    return { luc, gia, dau, gt: mua.map((x, i) => (x >= ban[i] ? x : -ban[i])) };
  }
}

// tuDau: đã có sẵn từ lúc mở trang, nên thật ra còn đứng lâu hơn số phút đếm được
export type Tuong = { gia: number; usd: number; cach: number; phut: number; tuDau: boolean };

// Những khoảng giá có nhiều tiền chờ nhất mỗi bên, và đã nằm đó bao lâu (còn từ một nửa mức hiện nay trở lên)
export function tuongLon(cot: Cot[], buoc: number, tam: number, so = 5): { mua: Tuong[]; ban: Tuong[]; tongMua: number; tongBan: number } {
  const c = cot[cot.length - 1];
  const mua: Tuong[] = [];
  const ban: Tuong[] = [];
  let tongMua = 0;
  let tongBan = 0;
  if (!c) return { mua, ban, tongMua, tongBan };
  c.gt.forEach((v, i) => {
    const gia = (c.dau + i + 0.5) * buoc;
    const cach = gia / c.gia - 1;
    if (!v || Math.abs(cach) > tam) return;
    if (v > 0) tongMua += v;
    else tongBan -= v;
    (v > 0 ? mua : ban).push({ gia, usd: Math.abs(v), cach: cach * 100, phut: 0, tuDau: false });
  });
  const chon = (ds: Tuong[], dau: 1 | -1) =>
    ds
      .sort((a, b) => b.usd - a.usd)
      .slice(0, so)
      .map((t) => {
        const bin = Math.floor(t.gia / buoc);
        let tu = c.luc;
        for (let j = cot.length - 2; j >= 0; j--) {
          const v = (cot[j].gt[bin - cot[j].dau] ?? 0) * dau;
          if (v < t.usd / 2) break;
          tu = cot[j].luc;
        }
        return { ...t, phut: (c.luc - tu) / 60_000, tuDau: tu === cot[0].luc };
      })
      .sort((a, b) => b.gia - a.gia);
  return { mua: chon(mua, 1), ban: chon(ban, -1), tongMua, tongBan };
}
