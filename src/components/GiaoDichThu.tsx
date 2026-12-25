"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BieuDoTuongTac, type MucNgang } from "@/components/bieu-do/BieuDoTuongTac";
import { GiaChop } from "@/components/GiaChop";
import { capGiaoDich, dinhDangGia, useLuongBinance } from "@/lib/binance";
import { mauTangGiam } from "@/lib/dinh-dang";
import {
  datLenh, dongViThe, giaThanhLy, huyLenh, kiemLenh, kyQuyToiDa, laiTam, PHI_NGAY, PHI_CHO, taoTaiKhoan, tongTaiSan, xetGia,
  type Huong, type LenhXong, type YeuCau,
} from "@/lib/giao-dich-thu";
import { dangCoLenh, doBu, suaTk, useTaiKhoan } from "@/lib/giao-dich-thu-luu";

const DONG = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE", "ADA", "LINK", "AVAX", "SUI", "TRX", "LTC"];
const DON_BAY = [1, 2, 3, 5, 10, 20];
const VON = [1_000, 10_000, 100_000];
const LY_DO: Record<LenhXong["lyDo"], string> = { tay: "Tự đóng", "cat-lo": "Cắt lỗ", "chot-loi": "Chốt lời", "thanh-ly": "Bị thanh lý" };

const so = (x: number, le = 2) => x.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
const usd = (x: number) => `${x < -0.005 ? "−" : ""}$${so(Math.abs(x))}`;
const lai = (x: number) => `${x > 0.005 ? "+" : x < -0.005 ? "−" : ""}$${so(Math.abs(x))}`;
const pt = (x: number) => `${x > 0.005 ? "+" : x < -0.005 ? "−" : ""}${so(Math.abs(x))}%`;
// Số 0 để màu chữ thường, không tô vàng như giá đứng của cổ phiếu
const mauLai = (x: number) => (Math.round(x * 100) ? mauTangGiam(x) : "");
const luc = (ms: number) => new Date(ms).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const nut = (dang: boolean) => `h-8 shrink-0 rounded-full px-4 font-semibold whitespace-nowrap ${dang ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`;
const O = "h-10 w-full rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan";
const NHAN = "mb-1 block text-[12px] text-chu-phu";
const NUT_NHO = "rounded-full bg-nen-noi px-3 py-1.5 text-[12px] font-semibold hover:text-nhan";
const tenHuong = (h: Huong) => (h === "long" ? "Mua lên" : "Bán xuống");

export function GiaoDichThu() {
  const tk = useTaiKhoan();
  const [ma, setMa] = useState("BTC");
  const [gia, setGia] = useState<Record<string, number>>({});
  const [tab, setTab] = useState<"mo" | "cho" | "xong">("mo");
  const [tin, setTin] = useState<string | null>(null);
  const [hoiLai, setHoiLai] = useState(false);
  const dangBu = useRef(true); // chưa dò bù xong thì chưa xét giá mới, tránh khớp sai thứ tự

  const dsMa = [...new Set([ma, ...dangCoLenh(tk)])].sort();
  const nhanTin = useCallback((_: string, x: unknown) => {
    const { s, c } = x as { s: string; c: string };
    const m = s.replace(/USDT$/, "");
    const g = Number(c);
    setGia((o) => (o[m] === g ? o : { ...o, [m]: g }));
    if (dangBu.current) return;
    suaTk((t, nay) => {
      const moi = xetGia(t, m, g, nay);
      // Ghi mốc đã dò mỗi 10 giây là đủ, không ghi theo từng giá
      return moi !== t || (dangCoLenh(t).length && nay - t.xet > 10_000) ? { ...moi, xet: nay } : t;
    });
  }, []);
  const trangThai = useLuongBinance(dsMa.map((m) => `${capGiaoDich(m).toLowerCase()}@miniTicker`), nhanTin);

  // Vừa nối (mở trang, quay lại tab, có mạng lại): khớp bù quãng vắng mặt trước
  useEffect(() => {
    if (trangThai !== "truc-tiep") {
      dangBu.current = true;
      return;
    }
    let bo = false;
    let hen: ReturnType<typeof setTimeout> | undefined;
    const chay = () =>
      doBu()
        .then((n) => {
          if (bo) return;
          dangBu.current = false;
          if (n > 0) setTin(`Có ${n} lệnh đã đóng trong lúc bạn vắng mặt. Xem ở mục Đã đóng.`);
        })
        .catch(() => {
          if (!bo) hen = setTimeout(chay, 5000);
        });
    chay();
    return () => {
      bo = true;
      clearTimeout(hen);
    };
  }, [trangThai]);

  const layGia = (m: string) => gia[m];
  const tong = tongTaiSan(tk, layGia);
  const laiDangMo = tk.viThe.reduce((s, v) => s + (gia[v.ma] ? laiTam(v, gia[v.ma]) : 0), 0);
  const thang = tk.xong.filter((x) => x.lai > 0).length;
  const giaNay = gia[ma];

  const mucNgang = useMemo<MucNgang[]>(
    () => [
      ...tk.viThe.filter((v) => v.ma === ma).flatMap((v) => {
        const tl = giaThanhLy(v.giaVao, v.donBay, v.huong);
        return [
          { gia: v.giaVao, mau: "--nhan", nhan: tenHuong(v.huong) },
          ...(v.catLo != null ? [{ gia: v.catLo, mau: "--giam", nhan: "Cắt lỗ" }] : []),
          ...(v.chotLoi != null ? [{ gia: v.chotLoi, mau: "--tang", nhan: "Chốt lời" }] : []),
          ...(tl != null ? [{ gia: tl, mau: "--dung", nhan: "Thanh lý" }] : []),
        ];
      }),
      ...tk.cho.filter((c) => c.ma === ma).map((c) => ({ gia: c.gia, mau: "--chu-phu", nhan: `Chờ ${tenHuong(c.huong).toLowerCase()}` })),
    ],
    [tk.viThe, tk.cho, ma],
  );

  const dongTab = (k: typeof tab, ten: string, n: number) => (
    <button type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={nut(tab === k)}>{ten}{n > 0 ? ` (${n})` : ""}</button>
  );
  const TH = "py-2 pl-4 text-right font-medium whitespace-nowrap";
  const TD = "py-2.5 pl-4 text-right whitespace-nowrap";
  const cotDau = (x: { ma: string; huong: Huong; donBay: number }) => (
    <td className="py-2.5 whitespace-nowrap">
      <button type="button" onClick={() => setMa(x.ma)} className="font-semibold hover:text-nhan">{x.ma}</button>{" "}
      <span className={x.huong === "long" ? "text-tang" : "text-giam"}>{tenHuong(x.huong)}</span>
      <span className="so text-chu-phu"> {x.donBay}x</span>
    </td>
  );
  const trong = (chu: string) => <p className="py-10 text-center text-chu-phu">{chu}</p>;

  return (
    <div className="mt-6 space-y-4">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { nhan: "Tổng tài sản ảo", chinh: usd(tong), phu: `Bắt đầu với ${usd(tk.von)}`, mau: "" },
          { nhan: "Lãi lỗ từ đầu", chinh: lai(tong - tk.von), phu: pt((tong / tk.von - 1) * 100), mau: mauLai(tong - tk.von) },
          { nhan: "Lãi lỗ đang mở", chinh: lai(laiDangMo), phu: `${tk.viThe.length} vị thế`, mau: mauLai(laiDangMo) },
          { nhan: "Lệnh có lãi", chinh: tk.xong.length ? `${so((thang / tk.xong.length) * 100, 0)}%` : "—", phu: `${thang} trên ${tk.xong.length} lệnh đã đóng`, mau: "" },
        ].map((t) => (
          <div key={t.nhan} className="rounded-2xl bg-nen-phu p-4">
            <p className="text-[13px] text-chu-phu">{t.nhan}</p>
            <p className={`so mt-1 text-[20px] font-bold sm:text-[22px] ${t.mau}`}>{t.chinh}</p>
            <p className="so mt-0.5 text-[12px] text-chu-phu">{t.phu}</p>
          </div>
        ))}
      </section>

      {tin && (
        <p role="status" className="flex items-center justify-between gap-4 rounded-2xl border border-vien px-4 py-3">
          {tin}
          <button type="button" onClick={() => { setTin(null); setTab("xong"); }} className={NUT_NHO}>Xem</button>
        </p>
      )}

      <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-nen-phu p-1 [scrollbar-width:none]">
        {DONG.map((d) => (
          <button key={d} type="button" aria-pressed={ma === d} onClick={() => setMa(d)} className={nut(ma === d)}>{d}</button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-3xl bg-nen-phu">
          <div className="flex items-center gap-4 px-4 pt-4 pb-3 sm:px-5">
            <p className="font-semibold">{ma}/USDT</p>
            {giaNay ? (
              <GiaChop key={ma} gia={giaNay} className="so px-1 text-[22px] font-bold">{dinhDangGia(giaNay)}</GiaChop>
            ) : (
              <span className="h-7 w-28 animate-pulse rounded-full bg-nen-noi" />
            )}
          </div>
          <div className="flex h-[440px] flex-col border-t border-vien lg:h-[600px]">
            <BieuDoTuongTac key={ma} nguon="ts" ma={ma} gon mucNgang={mucNgang} />
          </div>
        </section>
        <KhungDat key={ma} ma={ma} giaNay={giaNay} datXong={(cho) => setTab(cho ? "cho" : "mo")} />
      </div>

      <section className="rounded-3xl bg-nen-phu p-4 sm:p-5">
        <div className="flex max-w-full flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full bg-nen p-1">
            {dongTab("mo", "Đang mở", tk.viThe.length)}
            {dongTab("cho", "Lệnh chờ", tk.cho.length)}
            {dongTab("xong", "Đã đóng", tk.xong.length)}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-[13px]">
            {hoiLai ? (
              <>
                <span className="text-chu-phu">Xoá hết lệnh, làm lại với</span>
                {VON.map((v) => (
                  <button key={v} type="button" onClick={() => { suaTk((_, nay) => taoTaiKhoan(v, nay)); setHoiLai(false); setTin(null); }} className={`so ${NUT_NHO}`}>${so(v, 0)}</button>
                ))}
                <button type="button" onClick={() => setHoiLai(false)} className="px-2 text-chu-phu hover:text-chu">Thôi</button>
              </>
            ) : (
              <button type="button" onClick={() => setHoiLai(true)} className={NUT_NHO}>Làm lại từ đầu</button>
            )}
          </div>
        </div>
        <div className="mt-3 overflow-x-auto">
          {tab === "mo" &&
            (tk.viThe.length === 0 ? trong("Chưa có vị thế nào. Chọn đồng, nhập số tiền rồi đặt thử một lệnh.") : (
              <table className="so w-full min-w-[820px] text-[13px]">
                <thead>
                  <tr className="border-b border-vien text-[12px] text-chu-phu">
                    <th className="py-2 text-left font-medium">Vị thế</th>
                    <th className={TH}>Ký quỹ</th><th className={TH}>Giá vào</th><th className={TH}>Giá nay</th><th className={TH}>Lãi lỗ</th>
                    <th className={TH}>Cắt lỗ / Chốt lời</th><th className={TH}>Thanh lý</th><th />
                  </tr>
                </thead>
                <tbody>
                  {tk.viThe.map((v) => {
                    const g = gia[v.ma];
                    const l = g ? laiTam(v, g) : 0;
                    const tl = giaThanhLy(v.giaVao, v.donBay, v.huong);
                    return (
                      <tr key={v.id} className="border-b border-vien last:border-b-0">
                        {cotDau(v)}
                        <td className={TD}>{usd(v.kyQuy)}</td>
                        <td className={TD}>{dinhDangGia(v.giaVao)}</td>
                        <td className={TD}>{g ? dinhDangGia(g) : "—"}</td>
                        <td className={`${TD} font-semibold ${mauLai(l)}`}>{lai(l)} <span className="font-normal">({pt((l / v.kyQuy) * 100)})</span></td>
                        <td className={`${TD} text-chu-phu`}>{v.catLo != null ? dinhDangGia(v.catLo) : "—"} / {v.chotLoi != null ? dinhDangGia(v.chotLoi) : "—"}</td>
                        <td className={`${TD} text-chu-phu`}>{tl != null ? dinhDangGia(tl) : "Không"}</td>
                        <td className={TD}>
                          <button type="button" disabled={!g} onClick={() => g && suaTk((t, nay) => dongViThe(t, v.id, g, nay))} className={`${NUT_NHO} disabled:opacity-40`}>Đóng</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ))}
          {tab === "cho" &&
            (tk.cho.length === 0 ? trong("Không có lệnh nào đang chờ khớp.") : (
              <table className="so w-full min-w-[640px] text-[13px]">
                <thead>
                  <tr className="border-b border-vien text-[12px] text-chu-phu">
                    <th className="py-2 text-left font-medium">Lệnh</th>
                    <th className={TH}>Ký quỹ</th><th className={TH}>Chờ giá</th><th className={TH}>Giá nay</th><th className={TH}>Cắt lỗ / Chốt lời</th><th className={TH}>Đặt lúc</th><th />
                  </tr>
                </thead>
                <tbody>
                  {tk.cho.map((c) => (
                    <tr key={c.id} className="border-b border-vien last:border-b-0">
                      {cotDau(c)}
                      <td className={TD}>{usd(c.kyQuy)}</td>
                      <td className={`${TD} font-semibold`}>{dinhDangGia(c.gia)}</td>
                      <td className={TD}>{gia[c.ma] ? dinhDangGia(gia[c.ma]) : "—"}</td>
                      <td className={`${TD} text-chu-phu`}>{c.catLo != null ? dinhDangGia(c.catLo) : "—"} / {c.chotLoi != null ? dinhDangGia(c.chotLoi) : "—"}</td>
                      <td className={`${TD} text-chu-phu`}>{luc(c.luc)}</td>
                      <td className={TD}><button type="button" onClick={() => suaTk((t) => huyLenh(t, c.id))} className={NUT_NHO}>Huỷ</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          {tab === "xong" &&
            (tk.xong.length === 0 ? trong("Chưa có lệnh nào đã đóng.") : (
              <table className="so w-full min-w-[720px] text-[13px]">
                <thead>
                  <tr className="border-b border-vien text-[12px] text-chu-phu">
                    <th className="py-2 text-left font-medium">Lệnh</th>
                    <th className={TH}>Ký quỹ</th><th className={TH}>Giá vào</th><th className={TH}>Giá ra</th><th className={TH}>Lãi lỗ sau phí</th><th className={TH}>Cách đóng</th><th className={TH}>Đóng lúc</th>
                  </tr>
                </thead>
                <tbody>
                  {tk.xong.map((x) => (
                    <tr key={x.id} className="border-b border-vien last:border-b-0">
                      {cotDau(x)}
                      <td className={TD}>{usd(x.kyQuy)}</td>
                      <td className={TD}>{dinhDangGia(x.giaVao)}</td>
                      <td className={TD}>{dinhDangGia(x.giaRa)}</td>
                      <td className={`${TD} font-semibold ${mauLai(x.lai)}`}>{lai(x.lai)} <span className="font-normal">({pt((x.lai / x.kyQuy) * 100)})</span></td>
                      <td className={`${TD} ${x.lyDo === "thanh-ly" ? "text-giam" : "text-chu-phu"}`}>{LY_DO[x.lyDo]}</td>
                      <td className={`${TD} text-chu-phu`}>{luc(x.dong)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
        </div>
      </section>
    </div>
  );
}

function KhungDat({ ma, giaNay, datXong }: { ma: string; giaNay: number | undefined; datXong: (cho: boolean) => void }) {
  const tk = useTaiKhoan();
  const [huong, setHuong] = useState<Huong>("long");
  const [cho, setCho] = useState(false);
  const [giaDat, setGiaDat] = useState("");
  const [kyQuy, setKyQuy] = useState("100");
  const [donBay, setDonBay] = useState(1);
  const [catLo, setCatLo] = useState("");
  const [chotLoi, setChotLoi] = useState("");
  const [loi, setLoi] = useState<string | null>(null);

  const doc = (x: string) => (x.trim() === "" ? null : Number(x));
  const y: YeuCau = { ma, huong, donBay, kyQuy: Number(kyQuy) || 0, catLo: doc(catLo), chotLoi: doc(chotLoi), gia: cho ? (doc(giaDat) ?? 0) : null };
  const giaVao = y.gia || giaNay;
  const giaTri = y.kyQuy * donBay;
  const tl = giaVao ? giaThanhLy(giaVao, donBay, huong) : null;
  const chieu = huong === "long" ? 1 : -1;
  // Lãi lỗ nếu chạm mức đã đặt, đã trừ phí hai đầu
  const neuCham = (g: number | null, phiRa: number) =>
    g && giaVao ? ((chieu * (g - giaVao)) / giaVao) * giaTri - giaTri * (cho ? PHI_CHO : PHI_NGAY) - giaTri * (g / giaVao) * phiRa : null;
  const mat = neuCham(y.catLo, PHI_NGAY);
  const duoc = neuCham(y.chotLoi, PHI_CHO);
  const toiDa = kyQuyToiDa(tk.tien, donBay);

  const dat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!giaNay) return;
    const l = kiemLenh(tk, y, giaNay);
    setLoi(l);
    if (l) return;
    // Đang có lệnh khác thì giữ mốc dò giá của chúng, kẻo sót quãng chưa khớp bù
    suaTk((t, nay) => (kiemLenh(t, y, giaNay) ? t : { ...datLenh(t, y, giaNay, nay), xet: dangCoLenh(t).length ? t.xet : nay }));
    setGiaDat("");
    setCatLo("");
    setChotLoi("");
    datXong(cho);
  };
  const oSo = (nhan: string, gt: string, dat1: (x: string) => void, goiY = "") => (
    <label className="block">
      <span className={NHAN}>{nhan}</span>
      <input type="number" inputMode="decimal" step="any" min="0" value={gt} placeholder={goiY} onChange={(e) => { dat1(e.target.value); setLoi(null); }} className={`${O} so`} />
    </label>
  );
  const goiY = (lech: number) => (giaVao ? String(Number((giaVao * (1 + chieu * lech)).toPrecision(4))) : "");

  return (
    <form onSubmit={dat} className="space-y-4 rounded-3xl bg-nen-phu p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-nen p-1">
        {(["long", "short"] as const).map((h) => (
          <button key={h} type="button" aria-pressed={huong === h} onClick={() => { setHuong(h); setLoi(null); }} className={`h-9 rounded-full font-semibold ${huong === h ? (h === "long" ? "bg-tang text-white" : "bg-giam text-white") : "text-chu-phu hover:text-chu"}`}>
            {tenHuong(h)}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-chu-phu">{huong === "long" ? `Lãi khi ${ma} tăng giá (Long).` : `Lãi khi ${ma} giảm giá (Short).`}</p>
      <div className="flex gap-1 rounded-full bg-nen p-1">
        <button type="button" aria-pressed={!cho} onClick={() => { setCho(false); setLoi(null); }} className={`flex-1 ${nut(!cho)}`}>Khớp ngay</button>
        <button type="button" aria-pressed={cho} onClick={() => { setCho(true); setLoi(null); }} className={`flex-1 ${nut(cho)}`}>Chờ giá</button>
      </div>
      {cho && oSo("Khớp khi giá tới (USDT)", giaDat, setGiaDat, goiY(-0.01))}
      <div>
        {oSo("Tiền ký quỹ (USDT)", kyQuy, setKyQuy)}
        <div className="mt-2 flex items-center gap-1 text-[12px]">
          {[25, 50, 100].map((p) => (
            <button key={p} type="button" onClick={() => { setKyQuy(String(Math.floor(toiDa * p) / 100)); setLoi(null); }} className={`so ${NUT_NHO}`}>{p}%</button>
          ))}
          <span className="so ml-auto text-chu-phu">Còn {usd(tk.tien)}</span>
        </div>
      </div>
      <div>
        <span className={NHAN}>Đòn bẩy</span>
        <div className="flex gap-1 rounded-full bg-nen p-1">
          {DON_BAY.map((d) => (
            <button key={d} type="button" aria-pressed={donBay === d} onClick={() => { setDonBay(d); setLoi(null); }} className={`so h-8 flex-1 rounded-full font-semibold ${donBay === d ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}>{d}x</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {oSo("Cắt lỗ ở giá", catLo, setCatLo, "Không đặt")}
        {oSo("Chốt lời ở giá", chotLoi, setChotLoi, "Không đặt")}
      </div>
      <dl className="so space-y-1.5 border-t border-vien pt-4 text-[13px]">
        {[
          ["Vị thế trị giá", usd(giaTri), ""],
          ["Phí mở lệnh", usd(giaTri * (cho ? PHI_CHO : PHI_NGAY)), ""],
          ["Bị thanh lý ở giá", tl != null ? dinhDangGia(tl) : giaVao ? "Không" : "—", ""],
          ...(mat != null ? [["Chạm cắt lỗ thì", lai(Math.max(mat, -y.kyQuy * (1 + donBay * PHI_NGAY))), mauTangGiam(mat)]] : []),
          ...(duoc != null ? [["Chạm chốt lời thì", lai(duoc), mauTangGiam(duoc)]] : []),
        ].map(([n, g, m]) => (
          <div key={n} className="flex justify-between gap-3">
            <dt className="text-chu-phu">{n}</dt>
            <dd className={`font-semibold ${m}`}>{g}</dd>
          </div>
        ))}
      </dl>
      {loi && <p role="alert" className="rounded-xl bg-nen px-3 py-2 text-[13px] text-giam">{loi}</p>}
      <button type="submit" disabled={!giaNay} className={`h-11 w-full rounded-full font-semibold text-white disabled:opacity-40 ${huong === "long" ? "bg-tang" : "bg-giam"}`}>
        {tenHuong(huong)} {ma} bằng tiền ảo
      </button>
    </form>
  );
}
