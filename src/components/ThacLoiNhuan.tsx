"use client";

import { useState } from "react";
import type { Thac } from "@/lib/thac-loi-nhuan";

const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le });
// Công ty nhỏ có bậc dưới 10 tỷ thì cần thêm một chữ số lẻ
const ty = (x: number, le: number) => `${x < 0 ? "−" : ""}${so(Math.abs(x), le)}`;
const doi = (x: number, le: number) => `${x > 0 ? "+" : ""}${ty(x, le)}`;

// Thác lợi nhuận: máy tính vẽ cột đứng, điện thoại vẽ thanh ngang cho đủ chỗ ghi tên.
// Ý tưởng hiển thị tham khảo Lucian UX/UI Prompt #158 (MIT).
export function ThacLoiNhuan({ ds }: { ds: Thac[] }) {
  const [chon, setChon] = useState(0);
  const t = ds[Math.min(chon, ds.length - 1)];
  if (!t) return null;

  // Mỗi bậc chiếm đoạn [tu, den] trên thang tiền; bậc sau nối tiếp chỗ bậc trước dừng
  const bac = t.bac.reduce<(Thac["bac"][number] & { tu: number; den: number })[]>((ra, b) => {
    const truoc = ra.at(-1)?.den ?? 0;
    return [...ra, { ...b, tu: b.loai === "moc" ? 0 : truoc, den: b.loai === "moc" ? b.gt : truoc + b.gt }];
  }, []);
  const tran = Math.max(0, ...bac.flatMap((b) => [b.tu, b.den]));
  const day = Math.min(0, ...bac.flatMap((b) => [b.tu, b.den]));
  const khoang = tran - day || 1;
  const pt = (x: number) => ((x - day) / khoang) * 100;
  const le = t.goc < 100 ? 1 : 0;
  const cuoi = bac[bac.length - 1];
  const an = bac.filter((b) => b.loai === "doi" && b.gt < 0).sort((a, b) => a.gt - b.gt)[0];
  const tren100 = (x: number) => so(Math.abs((x / t.goc) * 100), 1);
  const mau = (b: (typeof bac)[number], i: number) =>
    b.loai === "doi" ? (b.gt < 0 ? "bg-giam" : "bg-tang") : i === bac.length - 1 ? (b.gt < 0 ? "bg-giam" : "bg-chu") : "bg-chu-phu/50";
  const mauChu = (b: (typeof bac)[number]) => (b.loai === "doi" ? (b.gt < 0 ? "text-giam" : "text-tang") : "");
  const chu = (b: (typeof bac)[number]) => (b.loai === "doi" ? doi(b.gt, le) : ty(b.gt, le));

  return (
    <div className="mt-6 rounded-2xl border border-vien p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Tiền đi đâu từ {t.tenGoc} tới lợi nhuận</h3>
        <div className="flex gap-1 rounded-full bg-nen-noi p-1" role="group" aria-label="Kỳ báo cáo">
          {ds.map((x, i) => (
            <button
              key={x.ky}
              type="button"
              aria-pressed={x === t}
              onClick={() => setChon(i)}
              className={`h-7 rounded-full px-3 font-medium whitespace-nowrap ${x === t ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}
            >
              {x.ky}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[15px]">
        Cứ 100 đồng {t.tenGoc} thì {cuoi.gt < 0 ? "lỗ" : "còn lại"} <b className={cuoi.gt < 0 ? "text-giam" : ""}>{tren100(cuoi.gt)} đồng</b>
        {an && (
          <span className="text-chu-phu">
            . Khoản lấy đi nhiều nhất: {an.ten.charAt(0).toLowerCase() + an.ten.slice(1)}, {tren100(an.gt)} đồng
          </span>
        )}
        .
      </p>

      {/* Máy tính: cột đứng */}
      <div className="mt-8 hidden sm:block">
        <div className="relative flex h-56">
          {day < 0 && <div className="absolute inset-x-0 border-t border-vien" style={{ bottom: `${pt(0)}%` }} />}
          {bac.map((b, i) => (
            <div key={b.ten} className="relative h-full flex-1">
              <div
                className={`bac-thac absolute inset-x-[14%] min-h-0.5 rounded-sm ${mau(b, i)}`}
                style={{ top: `${100 - pt(Math.max(b.tu, b.den))}%`, height: `${(Math.abs(b.den - b.tu) / khoang) * 100}%` }}
              />
              <span
                className={`bac-thac absolute inset-x-0 -translate-y-5 text-center text-[12px] font-semibold tabular-nums ${mauChu(b)}`}
                style={{ top: `${100 - pt(Math.max(b.tu, b.den))}%` }}
              >
                {chu(b)}
              </span>
              {i < bac.length - 1 && (
                <div className="bac-thac absolute left-[86%] w-[28%] border-t border-dashed border-chu-phu/60" style={{ top: `${100 - pt(b.den)}%` }} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 flex">
          {bac.map((b) => (
            <p key={b.ten} className="flex-1 px-1 text-center text-[11px] leading-snug text-chu-phu">
              {b.ten}
            </p>
          ))}
        </div>
      </div>

      {/* Điện thoại: thanh ngang */}
      <div className="mt-4 space-y-3 sm:hidden">
        {bac.map((b, i) => (
          <div key={b.ten}>
            <p className="flex justify-between gap-3 text-[12px]">
              <span className={b.loai === "moc" ? "font-semibold" : "text-chu-phu"}>{b.ten}</span>
              <span className={`shrink-0 font-semibold tabular-nums ${mauChu(b)}`}>{chu(b)}</span>
            </p>
            <div className="relative mt-1 h-2.5">
              <div
                className={`bac-thac absolute inset-y-0 min-w-0.5 rounded-sm ${mau(b, i)}`}
                style={{ left: `${pt(Math.min(b.tu, b.den))}%`, width: `${(Math.abs(b.den - b.tu) / khoang) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] text-chu-phu">
        Đơn vị tỷ đồng. Đỏ là khoản lấy bớt, xanh là khoản cộng thêm.
        {t.laiVay ? ` Hoạt động tài chính gồm lãi vay ${ty(Math.abs(t.laiVay), le)} tỷ.` : ""}
      </p>
    </div>
  );
}
