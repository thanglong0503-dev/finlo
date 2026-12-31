"use client";

import { useEffect, useRef, useState } from "react";
import { mauTangGiam } from "@/lib/dinh-dang";

export type KenhDua = {
  k: string;
  ten: string;
  ghi: string;
  mau: string;
  diem: { time: string; value: number }[]; // số tiền có được, từng tháng
  cuoi: number;
  lai: number;
  moiNam: number | null;
  sut: number;
};

const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
export const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${so(Math.abs(x), 1)}%`;
export const tien = (x: number) => (x >= 1e9 ? `${so(x / 1e9, 2)} tỷ` : `${so(x / 1e6, 1)} triệu`);

// Bảng xếp hạng các kênh; bấm "Chạy cuộc đua" thì các thanh vượt nhau qua từng tháng, từ tháng đầu tới nay.
// Ý tưởng hiển thị tham khảo Lucian UX/UI Prompt #246 (MIT).
export function DuaKenh({ ds, goc, deu }: { ds: KenhDua[]; goc: number; deu: boolean }) {
  const cuoi = ds[0].diem.length - 1;
  const [t, setT] = useState(cuoi); // vị trí theo tháng, có phần lẻ để thanh chạy êm giữa hai tháng
  const [chay, setChay] = useState(false);
  const tu = useRef(0);

  useEffect(() => {
    if (!chay) return;
    const tong = Math.min(18_000, Math.max(5_000, cuoi * 100)); // cả chặng dài 5 tới 18 giây
    let x = tu.current;
    let truoc = performance.now();
    let id = requestAnimationFrame(function buoc(luc) {
      // Chuyển sang tab khác rồi quay lại thì chạy tiếp, không nhảy cóc
      x = Math.min(cuoi, x + (Math.min(100, Math.max(0, luc - truoc)) / tong) * cuoi);
      truoc = luc;
      setT(x);
      if (x >= cuoi) setChay(false);
      else id = requestAnimationFrame(buoc);
    });
    return () => cancelAnimationFrame(id);
  }, [chay, cuoi]);

  const xong = t >= cuoi;
  const i = Math.floor(t);
  const le = t - i;
  const luc = ds.map((x) => {
    const a = x.diem[i].value;
    return a + ((x.diem[i + 1]?.value ?? a) - a) * le;
  });
  const von = deu ? goc * (t + 1) : goc;
  const max = Math.max(...luc);
  const hang = luc.map((v, a) => luc.filter((w, b) => w > v || (w === v && b < a)).length);
  const [nam, thang] = ds[0].diem[i].time.split("-");

  return (
    <div className="mt-3">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            tu.current = xong ? 0 : t;
            setChay((c) => !c);
          }}
          className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-chu px-4 font-semibold whitespace-nowrap text-nen"
        >
          <svg viewBox="0 0 12 12" width="11" height="11" fill="currentColor" aria-hidden>
            <path d={chay ? "M2 1h3v10H2zM7 1h3v10H7z" : "M2.5 1l8 5-8 5z"} />
          </svg>
          {chay ? "Dừng" : xong ? "Chạy cuộc đua" : "Chạy tiếp"}
        </button>
        <input
          type="range"
          min={0}
          max={cuoi}
          step={1}
          value={i}
          onChange={(e) => {
            setChay(false);
            setT(Number(e.target.value));
          }}
          aria-label="Kéo tới tháng"
          aria-valuetext={`tháng ${Number(thang)} năm ${nam}`}
          className="h-6 min-w-0 flex-1 accent-[var(--chu)]"
        />
        <span className="so w-16 shrink-0 text-right font-semibold">
          {Number(thang)}/{nam}
        </span>
      </div>
      <div className="relative mt-4 [--h:88px] sm:[--h:68px]" style={{ height: `calc(var(--h) * ${ds.length})` }}>
        {!xong && (
          <span className="so pointer-events-none absolute right-0 bottom-0 text-[72px] leading-none font-bold text-chu/10 sm:text-[120px]" aria-hidden>
            {nam}
          </span>
        )}
        {ds.map((x, a) => {
          const lai = xong ? x.lai : (luc[a] / von - 1) * 100;
          return (
            <div key={x.k} className="hang-dua absolute inset-x-0 top-0 h-[var(--h)]" style={{ transform: `translateY(${hang[a] * 100}%)` }}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 truncate" title={x.ghi}>
                  <span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: `var(${x.mau})` }} />
                  <span className="font-semibold">{x.ten}</span> <span className="text-[12px] text-chu-phu">{x.ghi}</span>
                </p>
                <p className="so shrink-0 font-bold">{tien(luc[a])}</p>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-nen">
                <div className="h-full rounded-full" style={{ width: `${Math.max(1, (luc[a] / max) * 100)}%`, background: `var(${x.mau})` }} />
              </div>
              <p className="so mt-1 text-[12px] text-chu-phu">
                <span className={mauTangGiam(Math.round(lai * 10))}>{pt(lai)}</span>
                {xong && x.moiNam != null && ` · ${pt(x.moiNam)} mỗi năm`}
                {xong && x.sut < -0.5 && ` · có lúc giá rơi ${pt(x.sut)} từ đỉnh`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
