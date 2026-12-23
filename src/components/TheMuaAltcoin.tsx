import type { MuaAltcoin } from "@/lib/tien-so";

const pt = (x: number) => `${x > 0 ? "+" : ""}${x.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

// Thẻ Chỉ số mùa altcoin. Tách riêng vì phải hỏi giá 90 ngày của hơn 100 đồng: để hiện sau, không giữ chân cả trang.
export function TheMuaAltcoin({ altcoin, dangTai = false }: { altcoin: MuaAltcoin | null; dangTai?: boolean }) {
  const muaAlt = altcoin
    ? altcoin.diem >= 75
      ? { ten: "Mùa altcoin", mau: "text-tang" }
      : altcoin.diem <= 25
        ? { ten: "Mùa Bitcoin", mau: "text-dung" }
        : { ten: "Trung tính", mau: "text-chu" }
    : null;
  return (
    <div className="min-h-[124px] rounded-2xl bg-nen-phu p-4">
      <p className="text-chu-phu" title="Phần trăm trong top 50 altcoin tăng giá 90 ngày tốt hơn Bitcoin">
        Chỉ số mùa altcoin
      </p>
      {altcoin && muaAlt ? (
        <>
          <p className="mt-1 text-[22px] font-bold tabular-nums">
            {altcoin.diem}
            <span className="text-[14px] text-chu-phu">/100</span> <span className={`text-[15px] ${muaAlt.mau}`}>{muaAlt.ten}</span>
          </p>
          <div className="relative mt-2 h-2 rounded-full bg-gradient-to-r from-[#f7931a] via-vien to-tang">
            <span className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-chu" style={{ left: `${altcoin.diem}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-chu-phu tabular-nums">
            {altcoin.soVuot}/{altcoin.soXet} altcoin chạy hơn BTC 90 ngày (BTC {pt(altcoin.btc90)})
          </p>
        </>
      ) : (
        <p className="mt-1 text-chu-phu">{dangTai ? "Đang tính…" : "Chưa đủ dữ liệu"}</p>
      )}
    </div>
  );
}
