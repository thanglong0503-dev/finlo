"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type AnhSoLenh, buocGia, SoLenhDay, tuongLon, type Cot, type ThayDoi, type Tuong } from "@/lib/ban-do-lenh";
import { capGiaoDich, dinhDangGia, gon, REST, TrangThaiKetNoi, useLuongBinance } from "@/lib/binance";
import { useGiaoDien } from "@/lib/giao-dien";

const DONG = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE"];
const NHIP = 2000; // mỗi cột cách nhau 2 giây
const TOI_DA = 900; // giữ 30 phút gần nhất
const RONG_COT = [60, 150, 450, TOI_DA]; // bề ngang nới dần: 2, 5, 15 rồi 30 phút
const TAM = [
  { gt: 0.005, ten: "±0,5%" },
  { gt: 0.01, ten: "±1%" },
  { gt: 0.02, ten: "±2%" },
];
const TRUC = 78; // chỗ cho nhãn giá bên phải
const DAY = 22; // chỗ cho nhãn giờ bên dưới

const nut = (dang: boolean) => `h-8 shrink-0 rounded-full px-4 font-semibold whitespace-nowrap ${dang ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`;
const gio = (ms: number, giay = false) =>
  new Date(ms).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", ...(giay ? { second: "2-digit" } : {}) });
const pt = (x: number) => `${x > 0 ? "+" : "−"}${Math.abs(x).toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const leCua = (buoc: number) => Math.max(0, -Math.floor(Math.log10(buoc) + 1e-9));

type Anh = { gia: number; buoc: number; tuong: ReturnType<typeof tuongLon>; soCot: number };
type Ro = { x: number; y: number; luc: number; gia: number; usd: number };

function mauRgb(ten: string): [number, number, number] {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(ten).trim();
  c.fillRect(0, 0, 1, 1);
  const d = c.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

export function BanDoLenh() {
  const [ma, setMa] = useState("BTC");
  return (
    <div className="mt-6">
      <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-nen-phu p-1 [scrollbar-width:none] sm:w-fit">
        {DONG.map((d) => (
          <button key={d} type="button" aria-pressed={ma === d} onClick={() => setMa(d)} className={nut(ma === d)}>{d}</button>
        ))}
      </div>
      {/* Đổi đồng thì bỏ hết dữ liệu cũ, bắt đầu lại từ đầu */}
      <MotDong key={ma} ma={ma} />
    </div>
  );
}

function MotDong({ ma }: { ma: string }) {
  const so = useRef(new SoLenhDay());
  const cot = useRef<Cot[]>([]);
  const buoc = useRef(0);
  const dangTai = useRef(false);
  const lanThu = useRef(0);
  const khung = useRef<HTMLDivElement>(null);
  const tranh = useRef<HTMLCanvasElement>(null);
  const [tam, setTam] = useState(0.01);
  const [anh, setAnh] = useState<Anh | null>(null);
  const [loi, setLoi] = useState(false);
  const [ro, setRo] = useState<Ro | null>(null);
  const giaoDien = useGiaoDien();

  const taiAnh = useCallback(() => {
    if (dangTai.current) return;
    dangTai.current = true;
    fetch(`${REST}/depth?symbol=${capGiaoDich(ma)}&limit=5000`)
      .then((r) => (r.ok ? (r.json() as Promise<AnhSoLenh>) : Promise.reject(new Error(String(r.status)))))
      .then((a) => {
        dangTai.current = false;
        lanThu.current = 0;
        setLoi(false);
        // Hụt thay đổi giữa chừng thì sổ đã tự xoá, nhịp chụp kế tiếp sẽ tải lại
        if (!so.current.napAnh(a)) so.current.xoa();
      })
      .catch(() => {
        // Chờ lâu dần để không dội vào sàn khi mạng lỗi
        lanThu.current += 1;
        setLoi(true);
        setTimeout(() => {
          dangTai.current = false;
        }, Math.min(5000 * lanThu.current, 60_000));
      });
  }, [ma]);

  const nhanTin = useCallback((_: string, x: unknown) => {
    so.current.nhan(x as ThayDoi);
  }, []);
  const trangThai = useLuongBinance([`${capGiaoDich(ma).toLowerCase()}@depth`], nhanTin);

  // Mất kết nối là sổ hết đúng: bỏ, chờ nối lại rồi tải ảnh chụp mới
  useEffect(() => {
    if (trangThai !== "truc-tiep") so.current.xoa();
  }, [trangThai]);

  const ve = useCallback(() => {
    const c = tranh.current;
    const ds = cot.current;
    if (!c || !khung.current) return;
    const rong = khung.current.clientWidth;
    const cao = khung.current.clientHeight;
    const tl = window.devicePixelRatio || 1;
    if (c.width !== Math.round(rong * tl) || c.height !== Math.round(cao * tl)) {
      c.width = Math.round(rong * tl);
      c.height = Math.round(cao * tl);
    }
    const g = c.getContext("2d")!;
    g.setTransform(tl, 0, 0, tl, 0, 0);
    g.clearRect(0, 0, rong, cao);
    const cuoi = ds[ds.length - 1];
    if (!cuoi) return;
    const b = buoc.current;
    const w = rong - TRUC;
    const h = cao - DAY;
    const soCot = RONG_COT.find((n) => n >= ds.length) ?? TOI_DA;
    const binTren = Math.floor((cuoi.gia * (1 + tam)) / b);
    const binDuoi = Math.floor((cuoi.gia * (1 - tam)) / b);
    const n = binTren - binDuoi + 1;

    // Độ đậm so với mức 98% của vùng đang xem, để một lệnh khổng lồ không làm mờ hết phần còn lại
    const mau: number[] = [];
    const buocMau = Math.max(1, Math.floor(ds.length / 40));
    for (let j = ds.length - 1; j >= 0; j -= buocMau)
      for (let y = binDuoi; y <= binTren; y++) {
        const v = Math.abs(ds[j].gt[y - ds[j].dau] ?? 0);
        if (v) mau.push(v);
      }
    mau.sort((x, y) => x - y);
    const dinh = mau[Math.floor(mau.length * 0.98)] || 1;
    const tang = mauRgb("--tang");
    const giam = mauRgb("--giam");

    const nho = document.createElement("canvas");
    nho.width = soCot;
    nho.height = n;
    const hinh = new ImageData(soCot, n);
    ds.forEach((x, j) => {
      for (let i = 0; i < n; i++) {
        const v = x.gt[binTren - i - x.dau] ?? 0;
        if (!v) continue;
        const o = (i * soCot + j) * 4;
        const m = v > 0 ? tang : giam;
        hinh.data[o] = m[0];
        hinh.data[o + 1] = m[1];
        hinh.data[o + 2] = m[2];
        hinh.data[o + 3] = Math.round(255 * Math.min(1, Math.abs(v) / dinh) ** 1.3);
      }
    });
    nho.getContext("2d")!.putImageData(hinh, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(nho, 0, 0, w, h);

    const css = getComputedStyle(document.documentElement);
    const chu = css.getPropertyValue("--chu").trim();
    const phu = css.getPropertyValue("--chu-phu").trim();
    const nen = css.getPropertyValue("--nen-phu").trim();
    const yCua = (gia: number) => ((binTren + 1) * b - gia) / (n * b) * h;
    const xCua = (j: number) => ((j + 0.5) / soCot) * w;

    // Đường giá: viền nền bên dưới để vẫn rõ trên ô đậm
    g.lineJoin = "round";
    for (const [net, m] of [[4, nen], [1.75, chu]] as const) {
      g.beginPath();
      ds.forEach((x, j) => {
        const lien = j > 0 && x.luc - ds[j - 1].luc < NHIP * 3;
        g[lien ? "lineTo" : "moveTo"](xCua(j), yCua(x.gia));
      });
      g.lineWidth = net;
      g.strokeStyle = m;
      g.stroke();
    }

    g.font = `11px ${getComputedStyle(khung.current).fontFamily}`;
    g.textBaseline = "middle";
    g.fillStyle = phu;
    const le = leCua(b);
    const yGia = yCua(cuoi.gia);
    // Vạch giá chẵn: 1, 2 hoặc 5 × 10^n
    const tho = (n * b) / 8;
    const muoi = 10 ** Math.floor(Math.log10(tho));
    const vach = ([1, 2, 5, 10].find((k) => k * muoi >= tho) ?? 10) * muoi;
    for (let k = Math.ceil((binDuoi * b) / vach); k * vach <= (binTren + 1) * b; k++) {
      const y = yCua(k * vach);
      if (y < 8 || y > h - 6 || Math.abs(y - yGia) < 16) continue;
      g.fillText(dinhDangGia(k * vach, le), w + 8, y);
    }
    g.fillStyle = chu;
    g.beginPath();
    g.roundRect(w + 3, yGia - 10, TRUC - 5, 20, 6);
    g.fill();
    g.fillStyle = nen;
    g.fillText(dinhDangGia(cuoi.gia, le), w + 8, yGia);

    g.fillStyle = phu;
    g.textBaseline = "alphabetic";
    const soMoc = w < 500 ? 3 : 5;
    for (let i = 0; i < soMoc; i++) {
      const j = Math.round(((soCot - 1) * i) / (soMoc - 1));
      g.textAlign = i === 0 ? "left" : i === soMoc - 1 ? "right" : "center";
      const luc = ds[j]?.luc ?? cuoi.luc + (j - ds.length + 1) * NHIP;
      g.fillText(gio(luc, soCot <= RONG_COT[0] && w > 400), (j / (soCot - 1)) * w, cao - 6);
    }
    g.textAlign = "left";
  }, [tam]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      if (!so.current.san) {
        if (trangThai === "truc-tiep") taiAnh();
        return;
      }
      if (!buoc.current) {
        const gia = so.current.giaGiua();
        if (gia == null) return;
        buoc.current = buocGia(gia);
      }
      const c = so.current.chup(buoc.current, Date.now());
      if (!c) return;
      cot.current.push(c);
      if (cot.current.length > TOI_DA) cot.current.shift();
      ve();
      setAnh({ gia: c.gia, buoc: buoc.current, tuong: tuongLon(cot.current, buoc.current, tam), soCot: cot.current.length });
    }, cot.current.length ? NHIP : 700);
    return () => clearInterval(id);
    // anh == null: những nhịp đầu chạy nhanh để hiện hình sớm
  }, [trangThai, taiAnh, ve, tam, anh == null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    ve();
    if (!khung.current) return;
    const xem = new ResizeObserver(() => ve());
    xem.observe(khung.current);
    return () => xem.disconnect();
  }, [ve, giaoDien]);

  const re = (e: React.PointerEvent) => {
    const ds = cot.current;
    const cuoi = ds[ds.length - 1];
    if (!cuoi || !khung.current) return;
    const r = khung.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const w = r.width - TRUC;
    const h = r.height - DAY;
    const b = buoc.current;
    const soCot = RONG_COT.find((n) => n >= ds.length) ?? TOI_DA;
    const c = ds[Math.floor((x / w) * soCot)];
    if (x >= w || y >= h || !c) return setRo(null);
    const binTren = Math.floor((cuoi.gia * (1 + tam)) / b);
    const n = binTren - Math.floor((cuoi.gia * (1 - tam)) / b) + 1;
    const bin = binTren - Math.floor((y / h) * n);
    setRo({ x, y, luc: c.luc, gia: bin * b, usd: c.gt[bin - c.dau] ?? 0 });
  };

  const t = anh?.tuong;
  const tong = t ? t.tongMua + t.tongBan : 0;
  const le = anh ? leCua(anh.buoc) : 2;
  const tenTam = TAM.find((x) => x.gt === tam)!.ten;

  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="rounded-3xl bg-nen-phu p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="so text-[22px] font-bold tracking-[-0.02em]">
            {anh ? `$${dinhDangGia(anh.gia)}` : "—"} <span className="text-[13px] font-medium tracking-normal text-chu-phu">{ma}/USDT</span>
          </p>
          <TrangThaiKetNoi trangThai={trangThai} />
          <div className="flex gap-1 rounded-full bg-nen p-1 sm:ml-auto">
            {TAM.map((x) => (
              <button key={x.gt} type="button" aria-pressed={tam === x.gt} onClick={() => setTam(x.gt)} className={`so ${nut(tam === x.gt)}`}>{x.ten}</button>
            ))}
          </div>
        </div>
        <div ref={khung} onPointerMove={re} onPointerDown={re} onPointerLeave={() => setRo(null)} className="relative mt-4 h-[420px] touch-pan-y sm:h-[520px]">
          <canvas ref={tranh} className="absolute inset-0 h-full w-full" role="img" aria-label={`Bản đồ lệnh chờ mua và chờ bán ${ma} theo thời gian`} />
          {!anh && (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-chu-phu">
              {loi ? "Chưa tải được sổ lệnh từ Binance, đang thử lại. Một số mạng công ty chặn sàn này." : "Đang tải sổ lệnh…"}
            </p>
          )}
          {anh && anh.soCot < 30 && (
            <p className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[70%] rounded-full bg-nen/85 px-4 py-2 text-center text-[13px]">Bản đồ vẽ dần từ lúc bạn mở trang, để yên vài phút sẽ thấy rõ.</p>
          )}
          {ro && (
            <div
              className="pointer-events-none absolute z-10 w-44 rounded-xl border border-vien bg-nen/95 px-3 py-2 text-[12px] shadow-xl"
              style={{ left: Math.max(0, ro.x > 200 ? ro.x - 188 : ro.x + 12), top: Math.max(0, Math.min(ro.y - 30, 420)) }}
            >
              <p className="so text-chu-phu">{gio(ro.luc, true)}</p>
              <p className="so font-semibold">{dinhDangGia(ro.gia, le)} – {dinhDangGia(ro.gia + (anh?.buoc ?? 0), le)}</p>
              <p className={`so ${ro.usd > 0 ? "text-tang" : ro.usd < 0 ? "text-giam" : "text-chu-phu"}`}>
                {ro.usd ? `Chờ ${ro.usd > 0 ? "mua" : "bán"} $${gon(Math.round(Math.abs(ro.usd)))}` : "Không có lệnh chờ"}
              </p>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-chu-phu">
          {[["Chờ bán", "--giam"], ["Chờ mua", "--tang"]].map(([ten, m]) => (
            <span key={ten} className="flex items-center gap-2">
              {ten}
              <span className="h-2 w-20 rounded-full" style={{ background: `linear-gradient(to right, transparent, var(${m}))` }} />
            </span>
          ))}
          <span>Càng đậm càng nhiều tiền</span>
          <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-chu" /> Giá</span>
        </div>
      </section>

      <section className="rounded-3xl bg-nen-phu p-4 sm:p-5">
        <h2 className="text-[16px] font-semibold">Lệnh chờ lớn nhất trong {tenTam}</h2>
        {t && anh ? (
          <>
            <BangTuong ds={t.ban} le={le} buoc={anh.buoc} mua={false} />
            <p className="so my-2 rounded-xl bg-nen px-3 py-2 text-center font-bold">${dinhDangGia(anh.gia)}</p>
            <BangTuong ds={t.mua} le={le} buoc={anh.buoc} mua />
            <div className="mt-4 border-t border-vien pt-4">
              <p className="text-[13px] text-chu-phu">Tổng tiền chờ trong {tenTam}</p>
              <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full">
                <div className="bg-tang" style={{ width: `${tong ? (t.tongMua / tong) * 100 : 50}%` }} />
                <div className="flex-1 bg-giam" />
              </div>
              <p className="so mt-2 flex justify-between text-[13px] font-semibold">
                <span className="text-tang">Mua ${gon(Math.round(t.tongMua))}</span>
                <span className="text-giam">Bán ${gon(Math.round(t.tongBan))}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="mt-3 h-[420px] animate-pulse rounded-2xl bg-nen-noi" />
        )}
      </section>
    </div>
  );
}

function BangTuong({ ds, le, buoc, mua }: { ds: Tuong[]; le: number; buoc: number; mua: boolean }) {
  const lon = Math.max(...ds.map((d) => d.usd), 1);
  return (
    <table className="so mt-2 w-full text-[13px]">
      <thead>
        <tr className="text-[12px] text-chu-phu">
          <th className="py-1 text-left font-medium">{mua ? "Chờ mua ở" : "Chờ bán ở"}</th>
          <th className="py-1 text-right font-medium">Cách giá</th>
          <th className="py-1 text-right font-medium">Số tiền</th>
          <th className="py-1 text-right font-medium">Nằm đó</th>
        </tr>
      </thead>
      <tbody>
        {ds.map((d) => (
          <tr key={d.gia} style={{ background: `linear-gradient(to left, color-mix(in srgb, var(${mua ? "--tang" : "--giam"}) 16%, transparent) ${(d.usd / lon) * 100}%, transparent 0)` }}>
            <td className={`py-1.5 font-semibold ${mua ? "text-tang" : "text-giam"}`}>{dinhDangGia(d.gia - buoc / 2, le)}</td>
            <td className="py-1.5 text-right text-chu-phu">{pt(d.cach)}</td>
            <td className="py-1.5 text-right font-semibold">${gon(Math.round(d.usd / 1000) * 1000)}</td>
            <td className="py-1.5 pr-1 text-right text-chu-phu">{d.phut < 1 ? (d.tuDau ? "có sẵn" : "mới đặt") : `${d.tuDau ? "trên " : ""}${Math.floor(d.phut)} phút`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
