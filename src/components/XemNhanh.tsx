"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GiaChop } from "@/components/GiaChop";
import { LogoMa } from "@/components/LogoMa";
import { NganKeo } from "@/components/NganKeo";
import { NutTheoDoi } from "@/components/NutTheoDoi";
import { giaNghin, khoiLuong, mauGia, mauTangGiam, phanTram, thayDoi, trieuDong, tyDong, vonHoa } from "@/lib/dinh-dang";
import { ngayVN } from "@/lib/lich-nghi";
import type { CoPhieu, Phien } from "@/lib/mofi";
import { useTaiChinhGon } from "@/lib/tai-chinh-gon";

const KHOANG = [
  { nhan: "1T", ngay: 30 },
  { nhan: "3T", ngay: 91 },
  { nhan: "6T", ngay: 182 },
  { nhan: "1N", ngay: 366 },
];

type Diem = [number, number]; // [giây, giá đóng cửa theo đồng]
const kho = new Map<string, Diem[]>(); // lướt qua lại giữa các mã không phải tải lại

function useGiaNam(ma: string) {
  const [kq, setKq] = useState<{ ma: string; diem: Diem[] | "loi" } | null>(null);
  useEffect(() => {
    if (kho.has(ma)) return;
    const huy = new AbortController();
    // Bấm lướt nhanh qua nhiều mã thì chỉ tải mã dừng lại
    const hen = setTimeout(() => {
      fetch(`/api/nen/${ma}?gon=1`, { signal: huy.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Diem[]>) : Promise.reject(new Error())))
        .then((diem) => {
          kho.set(ma, diem);
          setKq({ ma, diem });
        })
        .catch(() => !huy.signal.aborted && setKq({ ma, diem: "loi" }));
    }, 150);
    return () => {
      clearTimeout(hen);
      huy.abort();
    };
  }, [ma]);
  return kho.get(ma) ?? (kq?.ma === ma ? kq.diem : null);
}

const ngayDep = (ngay: string) => ngay.split("-").reverse().join("/");

// Đường giá rê được: phần đã qua giữ màu, phần sau mờ đi, dòng dưới đọc ngày và giá tại chỗ đang rê.
// Ý tưởng tham khảo Lucian UX/UI Prompt #096 (MIT).
function DuongRe({ ma, doan }: { ma: string; doan: { ngay: string; gia: number }[] }) {
  const [re, setRe] = useState<number | null>(null);
  const n = doan.length - 1;
  const cao = Math.max(...doan.map((d) => d.gia));
  const thap = Math.min(...doan.map((d) => d.gia));
  const i = re ?? n;
  const doi = (doan[i].gia / doan[0].gia - 1) * 100;
  const mau = doan[n].gia >= doan[0].gia ? "text-tang" : "text-giam"; // màu theo cả đoạn, rê không làm đổi màu
  const y = (g: number) => 4 + (1 - (g - thap) / (cao - thap || 1)) * 92;
  const x = (k: number) => (k / Math.max(1, n)) * 300;
  const toaDo = doan.map((d, k) => `${x(k).toFixed(1)},${y(d.gia).toFixed(1)}`);
  const qua = toaDo.slice(0, i + 1).join(" ");
  const chuot = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = e.currentTarget.getBoundingClientRect();
    setRe(Math.round(Math.min(1, Math.max(0, (e.clientX - o.left) / o.width)) * n));
  };
  const thoi = () => setRe(null);
  return (
    <>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Giá ${ma} theo ngày, phím mũi tên trái phải để dò`}
        aria-valuemin={0}
        aria-valuemax={n}
        aria-valuenow={i}
        aria-valuetext={`${ngayDep(doan[i].ngay)}: ${giaNghin(doan[i].gia)}, ${phanTram(doi)}`}
        className={`relative h-32 cursor-crosshair touch-pan-y select-none ${mau}`}
        onPointerDown={chuot}
        onPointerMove={chuot}
        onPointerLeave={thoi}
        onPointerCancel={thoi}
        onPointerUp={(e) => e.pointerType !== "mouse" && thoi()}
        onBlur={thoi}
        onKeyDown={(e) => {
          const buoc = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
          if (!buoc) return;
          e.preventDefault();
          setRe(Math.min(n, Math.max(0, i + buoc)));
        }}
      >
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          <polygon points={`0,100 ${qua} ${x(i)},100`} fill="currentColor" opacity="0.12" />
          {re != null && <polyline points={toaDo.slice(i).join(" ")} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" opacity="0.3" />}
          <polyline points={qua} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
        </svg>
        {re != null && (
          <div className="pointer-events-none absolute inset-y-0 w-px bg-chu-phu/50" style={{ left: `${(i / Math.max(1, n)) * 100}%` }}>
            <span className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-nen bg-current" style={{ top: `${y(doan[i].gia)}%` }} />
          </div>
        )}
      </div>
      <p className="mt-2 flex justify-between text-[12px] text-chu-phu tabular-nums">
        {re == null ? (
          <span>
            Thấp {giaNghin(thap)} · Cao {giaNghin(cao)}
          </span>
        ) : (
          <span>
            {ngayDep(doan[i].ngay)} · <b className="text-chu">{giaNghin(doan[i].gia)}</b>
          </span>
        )}
        <span className={`font-semibold ${mauTangGiam(doi)}`}>{phanTram(doi)}</span>
      </p>
    </>
  );
}

function DoThi({ cp, phien }: { cp: CoPhieu; phien: Phien | null }) {
  const nam = useGiaNam(cp.ma);
  const [khoang, setKhoang] = useState(91);
  let than;
  if (nam === "loi") than = <p className="flex h-32 items-center justify-center text-chu-phu">Chưa tải được biểu đồ giá.</p>;
  else if (!nam) than = <div className="h-32 animate-pulse rounded-2xl bg-nen-phu" />;
  else {
    const cuoi = nam.at(-1)?.[0] ?? 0;
    const doan = nam.filter((d) => d[0] >= cuoi - khoang * 86400).map(([giay, gia]) => ({ ngay: ngayVN(giay), gia }));
    // Điểm cuối luôn là giá đang hiện trong bảng
    const homNay = phien?.ngay ?? doan.at(-1)?.ngay ?? "";
    if (doan.length && doan[doan.length - 1].ngay >= homNay) doan.pop();
    doan.push({ ngay: homNay, gia: cp.gia });
    than = <DuongRe key={`${cp.ma}-${khoang}`} ma={cp.ma} doan={doan} />;
  }
  return (
    <div>
      <div className="mb-3 flex w-fit gap-1 rounded-full bg-nen-noi p-1" role="group" aria-label="Khoảng thời gian">
        {KHOANG.map((k) => (
          <button
            key={k.nhan}
            type="button"
            aria-pressed={khoang === k.ngay}
            onClick={() => setKhoang(k.ngay)}
            className={`h-7 rounded-full px-3.5 font-medium ${khoang === k.ngay ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}
          >
            {k.nhan}
          </button>
        ))}
      </div>
      {than}
    </div>
  );
}

const so = (x: number | null | undefined, le = 1, hau = "") => (x == null ? "—" : `${x.toLocaleString("vi-VN", { maximumFractionDigits: le })}${hau}`);
const NUT_TRON = "flex h-8 w-8 items-center justify-center rounded-full bg-nen-noi text-chu-phu enabled:hover:text-chu disabled:opacity-40";

// Xem nhanh một mã ngay cạnh bảng giá, lướt sang mã trên / mã dưới mà không rời trang.
// Cách tương tác tham khảo Lucian UX/UI Prompt #273 (MIT).
export function XemNhanh({
  cp,
  logo,
  phien,
  viTri,
  tong,
  chuyen,
  dong,
  dangSoSanh,
  doiSoSanh,
}: {
  cp: CoPhieu;
  logo?: string;
  phien: Phien | null;
  viTri: number; // -1: mã vừa bị lọc khỏi bảng
  tong: number;
  chuyen: (buoc: 1 | -1) => void;
  dong: () => void;
  dangSoSanh: boolean;
  doiSoSanh: () => void;
}) {
  const tc = useTaiChinhGon()?.get(cp.ma);
  const mau = mauGia(cp);
  const nn = cp.nnMua != null && cp.nnBan != null ? cp.nnMua - cp.nnBan : null;

  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input,textarea,select")) return;
      const buoc = e.key === "j" || e.key === "ArrowDown" ? 1 : e.key === "k" || e.key === "ArrowUp" ? -1 : 0;
      if (!buoc) return;
      e.preventDefault();
      chuyen(buoc);
    };
    document.addEventListener("keydown", phim);
    return () => document.removeEventListener("keydown", phim);
  }, [chuyen]);

  const o: [string, string, string?][] = [
    ["Khối lượng", khoiLuong(cp.khoiLuong)],
    ["Giá trị", tyDong(cp.giaTri)],
    ["Khối ngoại ròng", nn == null ? "—" : nn === 0 ? "0" : `${nn > 0 ? "+" : "−"}${trieuDong(Math.abs(nn))}`, nn ? mauTangGiam(nn) : ""],
    ["Vốn hoá", vonHoa(cp.vonHoa)],
    ["P/E", so(tc?.pe)],
    ["P/B", so(tc?.pb, 2)],
    ["ROE", so(tc?.roe, 1, "%")],
    ["Lợi nhuận 4 quý", tc?.tangLN == null ? "—" : `${tc.tangLN > 0 ? "+" : "−"}${so(Math.abs(tc.tangLN), 0, "%")}`, tc?.tangLN ? mauTangGiam(tc.tangLN) : ""],
    ["Cổ tức", so(tc?.coTuc, 1, "%")],
    ["Nợ / Vốn chủ", so(tc?.noVon, 2, " lần")],
  ];

  return (
    <NganKeo
      kieu="phai"
      nhan={`Xem nhanh ${cp.ma}`}
      dong={dong}
      tieuDe={
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => chuyen(-1)} disabled={viTri <= 0} aria-label="Mã phía trên" title="Mã phía trên (phím K)" className={NUT_TRON}>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 10.5l5-5 5 5" />
            </svg>
          </button>
          <button type="button" onClick={() => chuyen(1)} disabled={viTri < 0 || viTri >= tong - 1} aria-label="Mã phía dưới" title="Mã phía dưới (phím J)" className={NUT_TRON}>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 5.5l5 5 5-5" />
            </svg>
          </button>
          {viTri >= 0 && (
            <span className="ml-1 text-chu-phu tabular-nums">
              {(viTri + 1).toLocaleString("vi-VN")} / {tong.toLocaleString("vi-VN")}
            </span>
          )}
        </div>
      }
      chan={
        <div className="flex gap-2">
          <Link href={`/co-phieu/${cp.ma}`} className="flex h-10 flex-1 items-center justify-center rounded-full bg-chu font-semibold whitespace-nowrap text-nen">
            Xem đầy đủ {cp.ma}
          </Link>
          <button
            type="button"
            onClick={doiSoSanh}
            aria-pressed={dangSoSanh}
            className={`h-10 rounded-full px-4 font-semibold whitespace-nowrap ${dangSoSanh ? "bg-nhan text-white" : "bg-nen-noi hover:text-nhan"}`}
          >
            {dangSoSanh ? "Đã thêm" : "So sánh"}
          </button>
        </div>
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMa ma={cp.ma} url={logo} co={40} />
          <div className="min-w-0">
            <p className="text-xl font-bold">
              {cp.ma} <span className="text-[12px] font-normal text-chu-phu">{cp.san}</span>
            </p>
            <p className="line-clamp-2 text-[12px] text-chu-phu">{cp.ten}</p>
          </div>
        </div>
        <div className={`shrink-0 text-right tabular-nums ${mau}`}>
          <GiaChop key={cp.ma} gia={cp.gia} className="text-2xl font-bold">
            {giaNghin(cp.gia)}
          </GiaChop>
          <p>
            {thayDoi(cp.thayDoi / 1000)} ({phanTram(cp.phanTram)})
          </p>
        </div>
      </div>
      {cp.thamChieu != null && (
        <p className="mt-3 flex gap-4 text-[12px] text-chu-phu tabular-nums">
          <span>
            Trần <b className="text-tran">{giaNghin(cp.tran!)}</b>
          </span>
          <span>
            Tham chiếu <b className="text-dung">{giaNghin(cp.thamChieu)}</b>
          </span>
          <span>
            Sàn <b className="text-san-gia">{giaNghin(cp.giaSan!)}</b>
          </span>
        </p>
      )}
      <div className="mt-5">
        <DoThi cp={cp} phien={phien} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-vien bg-vien">
        {o.map(([nhan, gt, m]) => (
          <div key={nhan} className="bg-nen px-3.5 py-2.5">
            <dt className="text-[12px] text-chu-phu">{nhan}</dt>
            <dd className={`mt-0.5 font-semibold tabular-nums ${m ?? ""}`}>{gt}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex gap-2">
        <NutTheoDoi ma={cp.ma} />
        <Link href={`/canh-bao#ck-${cp.ma}`} prefetch={false} className="flex h-9 items-center rounded-full bg-nen-noi px-4 font-semibold hover:text-nhan">
          Báo giá
        </Link>
      </div>
    </NganKeo>
  );
}
