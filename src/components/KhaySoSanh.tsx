"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoMa } from "@/components/LogoMa";
import { NganKeo } from "@/components/NganKeo";
import type { DongLoc } from "@/lib/bo-loc";
import { giaNghin, mauGia, mauTangGiam, phanTram, tyDong, vonHoa } from "@/lib/dinh-dang";
import type { CoPhieu } from "@/lib/mofi";
import { useTaiChinhGon } from "@/lib/tai-chinh-gon";

export const TOI_DA_SO_SANH = 5; // bằng số mã tối đa của trang So sánh

const so = (x: number | null | undefined, le = 1, hau = "") => (x == null ? "—" : `${x.toLocaleString("vi-VN", { maximumFractionDigits: le })}${hau}`);

// Hàng nào có "nhat" thì đánh dấu mã cao nhất hoặc thấp nhất; chỉ nêu con số, không kết luận mã nào tốt hơn
type Hang = { nhan: string; lay: (d: DongLoc) => number | null; viet: (x: number | null) => string; nhat?: "cao" | "thap"; mau?: boolean };
const HANG: Hang[] = [
  { nhan: "Vốn hoá", lay: (d) => d.vonHoa, viet: vonHoa },
  { nhan: "P/E", lay: (d) => d.pe, viet: (x) => so(x), nhat: "thap" },
  { nhan: "P/B", lay: (d) => d.pb, viet: (x) => so(x, 2), nhat: "thap" },
  { nhan: "ROE", lay: (d) => d.roe, viet: (x) => so(x, 1, "%"), nhat: "cao" },
  { nhan: "Lợi nhuận 4 quý tăng", lay: (d) => d.tangLN, viet: (x) => so(x, 0, "%"), nhat: "cao", mau: true },
  { nhan: "Biên lợi nhuận ròng", lay: (d) => d.bienRong, viet: (x) => so(x, 1, "%"), nhat: "cao" },
  { nhan: "Cổ tức tiền mặt", lay: (d) => d.coTuc, viet: (x) => so(x, 1, "%"), nhat: "cao" },
  { nhan: "Nợ / Vốn chủ", lay: (d) => d.noVon, viet: (x) => so(x, 2, " lần"), nhat: "thap" },
];

function BangSoSanh({ ds, logo }: { ds: CoPhieu[]; logo: Record<string, string> }) {
  const tc = useTaiChinhGon();
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full tabular-nums">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-nen" aria-label="Chỉ số" />
            {ds.map((cp) => (
              <th key={cp.ma} className="min-w-[92px] px-3 pb-3 text-right align-bottom font-normal">
                <Link href={`/co-phieu/${cp.ma}`} prefetch={false} className="inline-flex flex-col items-end gap-1 hover:text-nhan">
                  <LogoMa ma={cp.ma} url={logo[cp.ma]} co={28} />
                  <b className="text-[15px]">{cp.ma}</b>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-vien">
            <th className="sticky left-0 z-10 bg-nen py-2.5 pr-3 text-left font-normal text-chu-phu">Giá (nghìn đồng)</th>
            {ds.map((cp) => (
              <td key={cp.ma} className={`px-3 text-right font-semibold ${mauGia(cp)}`}>
                {giaNghin(cp.gia)}
                <span className="block text-[11px] font-normal">{phanTram(cp.phanTram)}</span>
              </td>
            ))}
          </tr>
          <tr className="border-t border-vien">
            <th className="sticky left-0 z-10 bg-nen py-2.5 pr-3 text-left font-normal text-chu-phu">Giao dịch phiên</th>
            {ds.map((cp) => (
              <td key={cp.ma} className="px-3 text-right">
                {tyDong(cp.giaTri)}
              </td>
            ))}
          </tr>
          {HANG.map((h) => {
            const gt = ds.map((cp) => {
              const d = tc?.get(cp.ma);
              return d ? h.lay(d) : null;
            });
            const co = gt.filter((x) => x != null);
            const nhat = !h.nhat || co.length < 2 ? null : h.nhat === "cao" ? Math.max(...co) : Math.min(...co);
            return (
              <tr key={h.nhan} className="border-t border-vien">
                <th className="sticky left-0 z-10 bg-nen py-2.5 pr-3 text-left font-normal text-chu-phu">{h.nhan}</th>
                {gt.map((x, i) => (
                  <td key={ds[i].ma} className={`px-3 text-right whitespace-nowrap ${h.mau && x ? mauTangGiam(x) : ""}`}>
                    <span className={x != null && x === nhat ? "font-bold" : ""}>{tc ? h.viet(x) : "…"}</span>
                    {x != null && x === nhat && <span className="block text-[11px] text-nhan">{h.nhat === "cao" ? "cao nhất" : "thấp nhất"}</span>}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] text-chu-phu">
        P/E, P/B thấp chưa chắc là rẻ, và nợ của ngân hàng luôn cao hơn công ty thường; nên so các mã cùng ngành. Số liệu 4 quý gần nhất, chỉ để tham khảo.
      </p>
    </div>
  );
}

// Khay nổi ở đáy màn hình giữ các mã đã tích trong Bảng giá.
// Cách tương tác tham khảo Lucian UX/UI Prompt #293 (MIT).
export function KhaySoSanh({
  ds,
  logo,
  bo,
  xoaHet,
  lanDay,
}: {
  ds: CoPhieu[];
  logo: Record<string, string>;
  bo: (ma: string) => void;
  xoaHet: () => void;
  lanDay: number; // tăng mỗi lần định thêm khi đã đủ mã, để khay lắc lại
}) {
  const [mo, setMo] = useState(false);
  if (ds.length === 0) return null;
  const duoc = ds.length >= 2;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex pr-20 pl-4 sm:justify-center sm:px-4">
        <div
          key={lanDay}
          role="region"
          aria-label="Khay so sánh"
          className={`pointer-events-auto flex min-w-0 items-center gap-2 rounded-3xl border border-vien bg-nen-noi p-2 shadow-[0_8px_30px_rgba(0,0,0,0.4)] ${lanDay ? "lac" : ""}`}
        >
          <div className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {ds.map((cp) => (
              <button
                key={cp.ma}
                type="button"
                onClick={() => bo(cp.ma)}
                aria-label={`Bỏ ${cp.ma} khỏi so sánh`}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-nen pr-2.5 pl-1.5 font-semibold hover:text-giam"
              >
                <LogoMa ma={cp.ma} url={logo[cp.ma]} co={22} />
                {cp.ma}
                <span className="font-normal text-chu-phu" aria-hidden>
                  ×
                </span>
              </button>
            ))}
          </div>
          <span className="hidden shrink-0 px-1 text-chu-phu tabular-nums sm:block" aria-live="polite">
            {ds.length >= TOI_DA_SO_SANH ? `Đủ ${TOI_DA_SO_SANH} mã` : duoc ? `${ds.length}/${TOI_DA_SO_SANH}` : "Chọn thêm 1 mã"}
          </span>
          <button
            type="button"
            onClick={() => setMo(true)}
            disabled={!duoc}
            className="h-9 shrink-0 rounded-full bg-chu px-4 font-semibold text-nen disabled:bg-nen disabled:text-chu-phu"
          >
            So sánh
          </button>
        </div>
      </div>
      {mo && duoc && (
        <NganKeo
          nhan="So sánh các mã đã chọn"
          dong={() => setMo(false)}
          tieuDe={<h2 className="text-lg font-bold">So sánh {ds.length} mã</h2>}
          chan={
            <div className="flex gap-2">
              <Link href={`/so-sanh?ma=${ds.map((x) => x.ma).join(",")}`} className="flex h-10 flex-1 items-center justify-center rounded-full bg-chu font-semibold text-nen">
                Xem biểu đồ so sánh
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMo(false);
                  xoaHet();
                }}
                className="h-10 rounded-full bg-nen-noi px-4 font-semibold hover:text-giam"
              >
                Bỏ chọn hết
              </button>
            </div>
          }
        >
          <BangSoSanh ds={ds} logo={logo} />
        </NganKeo>
      )}
    </>
  );
}
