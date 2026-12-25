"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NhungTradingView } from "@/components/NhungTradingView";
import { khopChac, laMaMy, locNgoai, maTradingView, NHOM_NGOAI, thongTinSan } from "@/lib/nuoc-ngoai";

const DUONG = "https://www.finlo.id.vn/co-phieu-nuoc-ngoai/{tvsymbol}";

// Gõ tên hoặc mã; mã Mỹ ngoài danh sách vẫn mở được
export function TimNuocNgoai() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const kq = locNgoai(q, 6);
  const go = q.trim().toUpperCase();
  const moMa = laMaMy(go) && !khopChac(kq[0], q);
  return (
    <form
      className="relative max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const ma = moMa ? go : kq[0]?.ma;
        if (ma) router.push(`/co-phieu-nuoc-ngoai/${ma}`);
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Gõ tên hoặc mã, ví dụ Apple hay KO"
        aria-label="Tìm cổ phiếu nước ngoài"
        className="h-11 w-full rounded-full border border-vien bg-nen px-5 outline-none placeholder:text-chu-phu focus:border-nhan"
      />
      {q.trim() && (
        <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-vien bg-nen-phu shadow-2xl">
          {kq.map((x) => (
            <li key={x.ma}>
              <Link href={`/co-phieu-nuoc-ngoai/${x.ma}`} prefetch={false} className="flex items-baseline gap-3 px-4 py-2.5 hover:bg-nen-noi">
                <span className="w-16 shrink-0 font-semibold">{x.ma}</span>
                <span className="truncate text-chu-phu">{x.ten}</span>
              </Link>
            </li>
          ))}
          {moMa && (
            <li>
              <Link href={`/co-phieu-nuoc-ngoai/${go}`} prefetch={false} className="block px-4 py-2.5 text-chu-phu hover:bg-nen-noi hover:text-chu">
                Mở mã <b className="text-chu">{go}</b> trên sàn Mỹ
              </Link>
            </li>
          )}
          {!kq.length && !moMa && <li className="px-4 py-2.5 text-chu-phu">Không tìm thấy. Thử gõ mã chứng khoán trên sàn Mỹ.</li>}
        </ul>
      )}
    </form>
  );
}

// Bảng giá theo nhóm: mỗi lần chỉ tải khung của nhóm đang chọn
export function BangGiaNgoai() {
  const [khoa, setKhoa] = useState(NHOM_NGOAI[0].khoa);
  const n = NHOM_NGOAI.find((x) => x.khoa === khoa) ?? NHOM_NGOAI[0];
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhóm">
        {NHOM_NGOAI.map((x) => (
          <button
            key={x.khoa}
            onClick={() => setKhoa(x.khoa)}
            aria-pressed={x.khoa === khoa}
            className={`h-9 rounded-full px-4 text-[13px] font-semibold ${x.khoa === khoa ? "bg-chu text-nen" : "bg-nen-phu text-chu-phu hover:text-chu"}`}
          >
            {x.ten}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl bg-nen-phu p-3">
          <NhungTradingView
            loai="market-quotes"
            tieuDe={`Giá nhóm ${n.ten}`}
            cao={104 + n.ds.length * 37}
            cauHinh={{ showSymbolLogo: true, largeChartUrl: DUONG, symbolsGroups: [{ name: n.ten, symbols: n.ds.map((x) => ({ name: maTradingView(x), displayName: x.ten })) }] }}
          />
        </div>
        <ul className="self-start overflow-hidden rounded-3xl bg-nen-phu py-2">
          {n.ds.map((x) => (
            <li key={x.ma}>
              <Link href={`/co-phieu-nuoc-ngoai/${x.ma}`} prefetch={false} className="block px-5 py-2.5 hover:bg-nen-noi">
                <span className="font-semibold">{x.ten}</span> <span className="text-[12px] text-chu-phu">{x.ma} · {thongTinSan(x.san).ten}</span>
                <span className="block text-[13px] text-chu-phu">{x.lam}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function BanDoNhietMy() {
  return (
    <NhungTradingView
      loai="stock-heatmap"
      tieuDe="Bản đồ nhiệt S&P 500"
      cao={560}
      cauHinh={{ dataSource: "SPX500", exchanges: [], grouping: "sector", blockSize: "market_cap_basic", blockColor: "change", hasTopBar: false, isDataSetEnabled: false, isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false, symbolUrl: DUONG }}
    />
  );
}
