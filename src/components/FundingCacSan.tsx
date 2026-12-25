"use client";

import { useCallback, useState } from "react";
import { dinhDangGia, gon } from "@/lib/binance";
import { mauTangGiam } from "@/lib/dinh-dang";
import { haiDau, SAN, taiFunding, type BangFunding, type DongFunding, type PhiSan } from "@/lib/funding";
import { useLamMoi } from "@/lib/lam-moi";

const DON_VI = [
  { khoa: "ngay", ten: "Mỗi ngày", le: 4, tinh: (p: PhiSan) => p.ngay },
  { khoa: "ky", ten: "Mỗi kỳ", le: 4, tinh: (p: PhiSan) => p.ky },
  { khoa: "nam", ten: "Quy ra năm", le: 1, tinh: (p: PhiSan) => p.ngay * 365 },
] as const;
const SAP = [
  { khoa: "kl", ten: "Giao dịch nhiều" },
  { khoa: "chenh", ten: "Lệch nhau nhiều" },
  { khoa: "cao", ten: "Phí cao nhất" },
  { khoa: "thap", ten: "Phí âm nhất" },
] as const;
const SO_TIEN = [100, 1000, 10000];
const SO_DONG = 30;

const so = (x: number, le: number) => x.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
const pt = (x: number, le: number) => {
  const chu = so(Math.abs(x), le);
  return `${/[1-9]/.test(chu) ? (x > 0 ? "+" : "−") : ""}${chu}%`;
};
const nut = (dang: boolean) => `h-8 shrink-0 rounded-full px-4 font-medium whitespace-nowrap ${dang ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`;

export function FundingCacSan() {
  const [bang, setBang] = useState<BangFunding | null>(null);
  const [loi, setLoi] = useState(false);
  const [ma, setMa] = useState("BTC");
  const [long, setLong] = useState(true);
  const [tien, setTien] = useState(1000);
  const [donVi, setDonVi] = useState<(typeof DON_VI)[number]["khoa"]>("ngay");
  const [sap, setSap] = useState<(typeof SAP)[number]["khoa"]>("kl");
  const [tim, setTim] = useState("");
  const [het, setHet] = useState(false);

  const tai = useCallback(() => {
    taiFunding((b) => {
      setLoi(false);
      // Làm mới: đợi đủ sàn mới thay bảng đã đủ, để các cột không trống rồi đầy lại
      setBang((cu) => (cu && !cu.cho.length && b.cho.length ? cu : b));
    }).catch(() => setLoi(true));
  }, []);
  // Tiền số chạy 24/7; phí đổi chậm nên hai phút một lần là đủ
  useLamMoi(tai, 120_000, { chiTrongPhien: false, taiNgay: true });

  if (!bang)
    return loi ? (
      <p className="mt-6 rounded-3xl bg-nen-phu p-8 text-center text-chu-phu">Không kết nối được với sàn nào. Một số mạng công ty chặn các sàn tiền số; thử đổi mạng rồi tải lại trang.</p>
    ) : (
      <div className="mt-6 h-[640px] animate-pulse rounded-3xl bg-nen-phu" />
    );

  const dv = DON_VI.find((d) => d.khoa === donVi)!;
  const chon = bang.ds.find((d) => d.ma === ma) ?? bang.ds[0];
  const xepHang = SAN.flatMap((s) => (chon.san[s.khoa] ? [{ ...s, phi: chon.san[s.khoa]! }] : []))
    // usd > 0: được nhận, < 0: phải trả
    .map((x) => ({ ...x, usd: ((long ? -1 : 1) * x.phi.ngay * tien) / 100 }))
    .sort((a, b) => b.usd - a.usd);
  const lonNhat = Math.max(...xepHang.map((x) => Math.abs(x.usd)), 1e-9);
  const tuKhoa = tim.trim().toUpperCase();
  const giaTri = (d: DongFunding) => (sap === "kl" ? d.kl : sap === "chenh" ? haiDau(d).chenh : sap === "cao" ? haiDau(d).cao.ngay : -haiDau(d).thap.ngay);
  const loc = bang.ds.filter((d) => !tuKhoa || d.ma.includes(tuKhoa)).sort((a, b) => giaTri(b) - giaTri(a));
  const hien = het ? loc : loc.slice(0, SO_DONG);
  const usd = (x: number) => `$${so(Math.abs(x), 3)}`;
  // Nhiều sàn hay cùng một mức phí: gọi tên hết, không chọn đại một sàn
  const cungMuc = (goc: number) => xepHang.filter((x) => usd(x.usd) === usd(goc) && x.usd >= 0 === goc >= 0).map((x) => x.ten).join(", ");
  const [nhat, bet] = [xepHang[0].usd, xepHang[xepHang.length - 1].usd];
  const nhanTra = (x: number) => <b className={`so ${mauTangGiam(x)}`}>{x >= 0 ? "nhận" : "trả"} {usd(x)}</b>;

  return (
    <div className="mt-6 space-y-4">
      <section className="rounded-3xl bg-nen-phu p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <label>
            <span className="sr-only">Đồng</span>
            <select value={chon.ma} onChange={(e) => setMa(e.target.value)} className="h-10 rounded-full border border-vien bg-nen px-4 font-semibold outline-none focus:border-nhan">
              {[...bang.ds].sort((a, b) => b.kl - a.kl).map((d) => (
                <option key={d.ma} value={d.ma}>{d.ma}</option>
              ))}
            </select>
          </label>
          <div className="flex gap-1 rounded-full bg-nen p-1">
            <button type="button" aria-pressed={long} onClick={() => setLong(true)} className={nut(long)}>Giữ Long</button>
            <button type="button" aria-pressed={!long} onClick={() => setLong(false)} className={nut(!long)}>Giữ Short</button>
          </div>
          <div className="flex gap-1 rounded-full bg-nen p-1">
            {SO_TIEN.map((x) => (
              <button key={x} type="button" aria-pressed={tien === x} onClick={() => setTien(x)} className={`so ${nut(tien === x)}`}>${so(x, 0)}</button>
            ))}
          </div>
        </div>
        <p className="mt-4 text-[18px] leading-relaxed">
          Giữ {long ? "Long" : "Short"} {chon.ma} trị giá ${so(tien, 0)} trong một ngày:{" "}
          {cungMuc(nhat) === cungMuc(bet) ? (
            <>các sàn như nhau, {nhanTra(nhat)}.</>
          ) : (
            <>lợi nhất ở <b>{cungMuc(nhat)}</b>, {nhanTra(nhat)}; thiệt nhất ở <b>{cungMuc(bet)}</b>, {nhanTra(bet)}.</>
          )}
        </p>
        <ul className="mt-4 space-y-2">
          {xepHang.map((x) => (
            <li key={x.khoa} className="grid grid-cols-[88px_1fr_104px] items-center gap-3 sm:grid-cols-[110px_1fr_120px_150px]">
              <span className="font-semibold">{x.ten}</span>
              {/* Trục 0 ở giữa: trả nằm bên trái, nhận nằm bên phải */}
              <span className="relative h-3 rounded-full bg-nen" aria-hidden>
                <span className="absolute inset-y-0 left-1/2 w-px bg-vien" />
                <span
                  className={`absolute inset-y-0 rounded-full ${x.usd >= 0 ? "left-1/2 bg-tang" : "right-1/2 bg-giam"}`}
                  style={{ width: `${(Math.abs(x.usd) / lonNhat) * 50}%` }}
                />
              </span>
              <span className={`so text-right font-semibold ${mauTangGiam(x.usd)}`}>{x.usd >= 0 ? "nhận" : "trả"} {usd(x.usd)}</span>
              <span className="so hidden text-right text-[13px] text-chu-phu sm:block">{pt(x.phi.ky, 4)} mỗi {so(x.phi.gio, 0)} giờ</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-nen-phu p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-[20px] font-bold tracking-[-0.02em]">Phí của từng đồng</h2>
          <input
            value={tim}
            onChange={(e) => setTim(e.target.value)}
            placeholder="Tìm đồng, ví dụ SOL"
            aria-label="Tìm đồng"
            className="h-10 w-full rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan sm:w-52"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-nen p-1 [scrollbar-width:none]">
            {SAP.map((s) => (
              <button key={s.khoa} type="button" aria-pressed={sap === s.khoa} onClick={() => setSap(s.khoa)} className={nut(sap === s.khoa)}>{s.ten}</button>
            ))}
          </div>
          <div className="flex gap-1 rounded-full bg-nen p-1">
            {DON_VI.map((d) => (
              <button key={d.khoa} type="button" aria-pressed={donVi === d.khoa} onClick={() => setDonVi(d.khoa)} className={nut(donVi === d.khoa)}>{d.ten}</button>
            ))}
          </div>
        </div>
        {bang.cho.length > 0 && <p className="mt-3 text-[13px] text-chu-phu">Đang chờ: {bang.cho.map((k) => SAN.find((s) => s.khoa === k)!.ten).join(", ")}.</p>}
        {bang.loi.length > 0 && <p className="mt-3 text-[13px] text-chu-phu">Chưa kết nối được: {bang.loi.map((k) => SAN.find((s) => s.khoa === k)!.ten).join(", ")}.</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="so w-full min-w-[860px] text-[13px]">
            <thead>
              <tr className="border-b border-vien text-[12px] text-chu-phu">
                <th className="sticky left-0 z-10 bg-nen-phu py-2 pr-3 text-left font-medium">Đồng</th>
                <th className="py-2 pl-3 text-right font-medium">Giá</th>
                <th className="py-2 pl-3 text-right font-medium">Giao dịch 24 giờ</th>
                {SAN.map((s) => (
                  <th key={s.khoa} className="py-2 pl-3 text-right font-medium">{s.ten}</th>
                ))}
                <th className="py-2 pl-3 text-right font-medium" title="Sàn cao nhất trừ sàn thấp nhất, tính theo ngày">Lệch mỗi ngày</th>
              </tr>
            </thead>
            <tbody>
              {hien.map((d) => {
                const { thap, cao, chenh } = haiDau(d);
                return (
                  <tr key={d.ma} className="border-b border-vien last:border-b-0">
                    <td className="sticky left-0 bg-nen-phu py-2 pr-3 text-left">
                      <button type="button" onClick={() => { setMa(d.ma); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="font-semibold hover:text-nhan">{d.ma}</button>
                    </td>
                    <td className="py-2 pl-3 text-right">{dinhDangGia(d.gia)}</td>
                    <td className="py-2 pl-3 text-right text-chu-phu">${gon(d.kl)}</td>
                    {SAN.map((s) => {
                      const p = d.san[s.khoa];
                      if (!p) return <td key={s.khoa} className="py-2 pl-3 text-right text-chu-phu">—</td>;
                      // In đậm mức thấp nhất và cao nhất; nhiều sàn cùng một mức thì thôi, đậm hết là rối
                      const cung = Object.values(d.san).filter((x) => Math.abs(x.ngay - p.ngay) < 5e-5).length;
                      const dau = chenh > 5e-5 && cung <= 2 && Math.min(p.ngay - thap.ngay, cao.ngay - p.ngay) < 5e-5;
                      return (
                        <td key={s.khoa} title={`${pt(p.ky, 4)} mỗi ${so(p.gio, 0)} giờ`} className={`py-2 pl-3 text-right ${mauTangGiam(p.ky)} ${dau ? "font-bold" : ""}`}>
                          {pt(dv.tinh(p), dv.le)}
                        </td>
                      );
                    })}
                    <td className="py-2 pl-3 text-right font-semibold">{so(chenh, 4)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loc.length === 0 && <p className="py-8 text-center text-chu-phu">Không có đồng nào khớp &ldquo;{tim}&rdquo;.</p>}
        </div>
        {loc.length > SO_DONG && (
          <button type="button" onClick={() => setHet((x) => !x)} className="mt-3 rounded-full bg-nen-noi px-4 py-2 font-semibold hover:text-nhan">
            {het ? "Thu gọn" : `Xem cả ${loc.length} đồng`}
          </button>
        )}
        <p className="mt-3 text-[12px] text-chu-phu">
          Số dương: Long trả cho Short. Số âm: Short trả cho Long. Chữ đậm là sàn thấp nhất và cao nhất. Cập nhật lúc {new Date(bang.luc).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}, hai phút một lần.
        </p>
      </section>
    </div>
  );
}
