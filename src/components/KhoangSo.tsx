"use client";

import { useMemo } from "react";
import { docSo, type Khoang, type KhoaSo, THUOC, vietSo } from "@/lib/bo-loc";

// Một điều kiện dạng khoảng: biểu đồ cột cho thấy phần lớn mã nằm ở mức nào, hai núm kéo và hai ô gõ số.
// Cách tương tác tham khảo Lucian UX/UI Prompt #024 (MIT).
const CAO = 36;

const O = "h-8 w-full min-w-0 rounded-full border border-vien bg-nen px-3 text-center tabular-nums outline-none focus:border-nhan";

export function KhoangSo({
  khoa,
  gt,
  doi,
  so,
}: {
  khoa: KhoaSo;
  gt: Khoang;
  doi: (k: Khoang) => void;
  so: number[] | null; // giá trị của mọi mã cùng sàn, cùng ngành đang chọn; null: đang tải
}) {
  const { nhan, donVi, moc } = THUOC[khoa];
  const n = moc.length - 1;
  const tu = docSo(gt.tu);
  const den = docSo(gt.den);

  const cot = useMemo(() => {
    const dem = new Array<number>(n).fill(0);
    for (const x of so ?? []) {
      let i = 0;
      while (i < n - 1 && x >= moc[i + 1]) i++;
      dem[i]++;
    }
    const lon = Math.max(1, ...dem);
    // Căn bậc hai: cột cao nhất thường gấp hàng chục lần cột bên cạnh, vẽ thẳng thì các cột nhỏ biến mất
    return dem.map((d) => Math.sqrt(d / lon));
  }, [so, moc, n]);

  const giua = useMemo(() => {
    if (!so?.length) return null;
    const s = [...so].sort((a, b) => a - b);
    return s[s.length >> 1];
  }, [so]);

  // Số gõ tay có thể rơi giữa hai nấc: núm đứng ở nấc gần nhất
  const nac = (x: number | null, trong: number) =>
    x == null ? trong : moc.reduce((tot, m, i) => (Math.abs(m - x) < Math.abs(moc[tot] - x) ? i : tot), 0);
  const iTu = nac(tu, 0);
  const iDen = nac(den, n);
  const viet = (i: number) => vietSo(moc[i]);

  return (
    <fieldset className="min-w-0">
      <legend className="float-left font-semibold">
        {nhan}
        {donVi && <span className="font-normal text-chu-phu"> ({donVi.trim()})</span>}
      </legend>
      <p className="text-right text-[11px] leading-5 whitespace-nowrap text-chu-phu tabular-nums" title="Một nửa số mã thấp hơn mức này, một nửa cao hơn">
        {giua != null && `trung vị ${vietSo(Math.round(giua * 10) / 10)}`}
      </p>
      <div className="clear-both px-[11px]">
        <svg viewBox={`0 0 ${n} ${CAO}`} preserveAspectRatio="none" className="mt-1 block h-9 w-full" aria-hidden>
          {cot.map((c, i) => {
            const cao = so ? Math.max(c > 0 ? 2 : 0.6, c * CAO) : 1;
            return <rect key={i} x={i + 0.12} width={0.76} y={CAO - cao} height={cao} className={so && i >= iTu && i < iDen ? "fill-nhan" : "fill-chu-phu/35"} />;
          })}
        </svg>
      </div>
      <div className="relative h-6">
        <div className="absolute inset-x-[11px] top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-vien">
          <div className="absolute inset-y-0 bg-nhan" style={{ left: `${(iTu / n) * 100}%`, right: `${100 - (iDen / n) * 100}%` }} />
        </div>
        <input
          type="range"
          min={0}
          max={n}
          value={iTu}
          onChange={(e) => {
            const i = Math.min(Number(e.target.value), iDen - 1);
            doi({ ...gt, tu: i <= 0 ? "" : viet(i) });
          }}
          aria-label={`${nhan} từ`}
          aria-valuetext={tu == null ? "không giới hạn dưới" : `từ ${vietSo(tu)}${donVi}`}
          className="keo-hai"
          style={{ zIndex: iTu > n / 2 ? 2 : 1 }}
        />
        <input
          type="range"
          min={0}
          max={n}
          value={iDen}
          onChange={(e) => {
            const i = Math.max(Number(e.target.value), iTu + 1);
            doi({ ...gt, den: i >= n ? "" : viet(i) });
          }}
          aria-label={`${nhan} đến`}
          aria-valuetext={den == null ? "không giới hạn trên" : `đến ${vietSo(den)}${donVi}`}
          className="keo-hai"
          style={{ zIndex: iTu > n / 2 ? 1 : 2 }}
        />
      </div>
      <div className="mt-1 flex items-center gap-2">
        <input inputMode="decimal" value={gt.tu} onChange={(e) => doi({ ...gt, tu: e.target.value })} placeholder="từ" aria-label={`${nhan} từ, gõ số`} className={O} />
        <span className="text-chu-phu">–</span>
        <input inputMode="decimal" value={gt.den} onChange={(e) => doi({ ...gt, den: e.target.value })} placeholder="đến" aria-label={`${nhan} đến, gõ số`} className={O} />
      </div>
    </fieldset>
  );
}
