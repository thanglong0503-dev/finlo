"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DongDanhSach, GiaiThichDiem, KetQuaHoi, TaiChinhHoi, TheMaHoi, TongQuanHoi, TraLoi } from "@/lib/hoi-finlo-kieu";
import { useDanhMuc } from "@/lib/danh-muc";
import { mauTangGiam, phanTram } from "@/lib/dinh-dang";

// Khung Hỏi Finlo ở góc phải dưới: trông như nhắn tin nhưng trả lời bằng quy tắc cố định trên số liệu Finlo (không phải AI).
type TinNhan = { id: number; tu: "ban" | "finlo"; chu?: string; ket?: KetQuaHoi; loi?: string };
type MaGon = { ma: string; ten: string; san: string };

const KHOA_LUU = "finlo-hoi-v1";
const LOI_CHAO: TinNhan = {
  id: 0,
  tu: "finlo",
  ket: {
    traLoi: [{ loai: "chu", noiDung: "Chào bạn, gõ một mã cổ phiếu (ví dụ FPT) để xem kết luận tổng hợp của Finlo, hoặc chọn một gợi ý bên dưới." }],
    goiY: ["FPT", "Danh mục của tôi", "Mã tích sản", "Mã đầu cơ", "Ngân hàng rẻ", "Fin Rating tăng hạng", "Khối ngoại mua", "Mã tăng đột biến hôm nay", "Khuyến nghị CTCK mới", "Bản tin tài chính"],
    capNhat: "",
  },
};
const khongDau = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const so = (x: number) => x.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

function docLuu(): TinNhan[] {
  try {
    const t = JSON.parse(localStorage.getItem(KHOA_LUU) ?? "null");
    return Array.isArray(t) && t.length ? t : [LOI_CHAO];
  } catch {
    return [LOI_CHAO];
  }
}

export function HoiFinlo() {
  const duong = usePathname();
  const [mo, setMo] = useState(false);
  const [tin, setTin] = useState<TinNhan[]>([LOI_CHAO]);
  const [daDoc, setDaDoc] = useState(false);
  const [nhap, setNhap] = useState("");
  const [dangHoi, setDangHoi] = useState(false);
  const [dsMa, setDsMa] = useState<MaGon[]>([]);
  const [chonGoiY, setChonGoiY] = useState(0);
  const [diChuyen, setDiChuyen] = useState(false);
  const cuon = useRef<HTMLDivElement>(null);
  const o = useRef<HTMLInputElement>(null);
  const soTin = useRef(1);
  const danhMuc = useDanhMuc();

  // Lịch sử trò chuyện lưu trên máy người dùng; chỉ đọc khi mở khung lần đầu
  function moKhung() {
    if (!daDoc) {
      setTin(docLuu());
      setDaDoc(true);
    }
    setMo(true);
    if (!dsMa.length)
      fetch("/api/danh-sach-ma")
        .then((r) => r.json())
        .then((d) => Array.isArray(d) && setDsMa(d))
        .catch(() => {});
  }

  useEffect(() => {
    if (!daDoc) return;
    try {
      localStorage.setItem(KHOA_LUU, JSON.stringify(tin.slice(-24)));
    } catch {}
  }, [tin, daDoc]);

  useEffect(() => {
    if (!mo) return;
    const khung = cuon.current;
    const cuoi = [...(khung?.querySelectorAll<HTMLElement>("[data-cau-hoi]") ?? [])].pop();
    if (!khung) return;
    const dich = dangHoi || !cuoi ? khung.scrollHeight : cuoi.offsetTop - 12;
    khung.scrollTo({ top: dich, behavior: "smooth" });
  }, [tin, mo, dangHoi]);

  useEffect(() => {
    if (!mo) return;
    o.current?.focus();
    const thoat = (e: KeyboardEvent) => e.key === "Escape" && setMo(false);
    window.addEventListener("keydown", thoat);
    return () => window.removeEventListener("keydown", thoat);
  }, [mo]);

  // Gợi ý mã khi gõ: khớp đầu mã hoặc tên không dấu
  const goiYMa = useMemo(() => {
    const k = khongDau(nhap.trim());
    const tuCuoi = k.split(/\s+/).pop() ?? "";
    if (tuCuoi.length < 2 || !dsMa.length) return [];
    const K = tuCuoi.toUpperCase();
    const theoMa = dsMa.filter((d) => d.ma.startsWith(K));
    const theoTen = k.length >= 3 ? dsMa.filter((d) => !d.ma.startsWith(K) && khongDau(d.ten).includes(k)) : [];
    return [...theoMa.sort((a, b) => a.ma.length - b.ma.length), ...theoTen].slice(0, 6);
  }, [nhap, dsMa]);

  async function hoi(cau: string) {
    const c = cau.trim();
    if (!c || dangHoi) return;
    setNhap("");
    setChonGoiY(0);
    // Mã tin tăng dần; cộng thêm độ dài lịch sử để không trùng tin đã lưu từ lần trước
    const id = tin.length * 1000 + soTin.current++ * 2;
    setTin((t) => [...t, { id, tu: "ban", chu: c }]);
    setDangHoi(true);
    try {
      // Hỏi về danh mục: gửi kèm danh mục đang lưu trong trình duyệt (chỉ lúc hỏi); danh mục trống thì máy chủ hướng dẫn cách thêm
      const veDanhMuc = /(^|\s)danh muc(\s|$)/.test(khongDau(c)) && danhMuc.length > 0;
      const r = veDanhMuc
        ? await fetch("/api/hoi/danh-muc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ds: danhMuc, cau: c }) })
        : await fetch(`/api/hoi?q=${encodeURIComponent(c)}`);
      const d = await r.json();
      setTin((t) => [...t, r.ok ? { id: id + 1, tu: "finlo", ket: d } : { id: id + 1, tu: "finlo", loi: d.loi ?? "Có lỗi, thử lại sau." }]);
    } catch {
      setTin((t) => [...t, { id: id + 1, tu: "finlo", loi: "Không kết nối được Finlo, kiểm tra mạng rồi thử lại." }]);
    } finally {
      setDangHoi(false);
    }
  }

  function chonMa(m: MaGon) {
    const tu = nhap.trim().split(/\s+/);
    tu[tu.length - 1] = m.ma;
    const cau = tu.join(" ");
    // Gõ đúng một mã thì hỏi luôn, còn đang viết câu (so sánh…) thì chỉ điền mã
    if (tu.length === 1) hoi(cau);
    else setNhap(cau + " ");
    o.current?.focus();
  }

  // Trạm biểu đồ dùng cả góc dưới màn hình nên không hiện nút
  if (duong?.startsWith("/bieu-do")) return null;

  return (
    <>
      {!mo && (
        <button
          onClick={moKhung}
          className="fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2 rounded-full bg-chu pr-5 pl-2 font-semibold max-sm:w-12 max-sm:justify-center max-sm:pr-2 text-nen shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5"
          aria-label="Mở Hỏi Finlo"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-[12px] font-bold">
            <span className="text-white">F</span>
            <span className="text-[#19C26B]">L</span>
          </span>
          <span className="max-sm:hidden">Hỏi Finlo</span>
        </button>
      )}

      {mo && (
        <div
          role="dialog"
          aria-label="Hỏi Finlo"
          className="fixed inset-0 z-50 flex flex-col bg-nen sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(680px,calc(100dvh-90px))] sm:w-[420px] sm:rounded-3xl sm:border sm:border-vien sm:shadow-[0_16px_60px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center gap-3 border-b border-vien px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-vien bg-black text-[14px] font-bold">
              <span className="text-white">F</span>
              <span className="text-[#19C26B]">L</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-bold">Hỏi Finlo</p>
              <p className="truncate text-[12px] text-chu-phu">Trả lời bằng số liệu tổng hợp của Finlo</p>
            </div>
            <button
              onClick={() => setTin([LOI_CHAO])}
              className="rounded-full px-3 py-1.5 text-[12px] text-chu-phu hover:bg-nen-noi hover:text-chu"
              title="Xoá lịch sử trò chuyện"
            >
              Xoá
            </button>
            <button onClick={() => setMo(false)} className="grid h-8 w-8 place-items-center rounded-full text-chu-phu hover:bg-nen-noi hover:text-chu" aria-label="Đóng">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
          </div>

          <div ref={cuon} className="relative flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {tin.map((t, i) =>
              t.tu === "ban" ? (
                <div key={t.id} data-cau-hoi className="flex justify-end">
                  <p className="max-w-[80%] rounded-2xl rounded-br-md bg-nen-noi px-3.5 py-2 text-[14px]">{t.chu}</p>
                </div>
              ) : (
                <div key={t.id} className="space-y-2">
                  {t.loi && <p className="rounded-2xl bg-nen-phu px-3.5 py-2.5 text-[14px] text-giam">{t.loi}</p>}
                  {t.ket?.traLoi.map((x, j) => (
                    <TraLoiHien key={j} x={x} />
                  ))}
                  {t.ket && i === tin.length - 1 && !dangHoi && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {t.ket.goiY.map((g) => (
                        <button key={g} onClick={() => hoi(g)} className="rounded-full border border-vien px-3 py-1 text-[12px] hover:border-nhan hover:text-nhan">
                          {g}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {dangHoi && (
              <div className="flex gap-1 px-1 py-2" aria-label="Đang tổng hợp">
                {[0, 1, 2].map((k) => (
                  <span key={k} className="h-2 w-2 animate-bounce rounded-full bg-chu-phu" style={{ animationDelay: `${k * 120}ms` }} />
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              // Enter chọn gợi ý khi đang gõ dở một mã (FP -> FPT) hoặc đã dùng phím mũi tên; còn lại gửi nguyên câu
              const g = goiYMa[chonGoiY];
              const go = khongDau(nhap.trim()).toUpperCase();
              if (g && !go.includes(" ") && go !== g.ma && (diChuyen || g.ma.startsWith(go))) chonMa(g);
              else hoi(nhap);
            }}
            className="relative border-t border-vien p-3"
          >
            {goiYMa.length > 0 && (
              <ul className="absolute right-3 bottom-full left-3 mb-2 overflow-hidden rounded-2xl border border-vien bg-nen shadow-lg">
                {goiYMa.map((m, k) => (
                  <li key={m.ma}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chonMa(m)}
                      className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] ${k === chonGoiY ? "bg-nen-noi" : "hover:bg-nen-phu"}`}
                    >
                      <span className="w-12 shrink-0 font-bold">{m.ma}</span>
                      <span className="min-w-0 flex-1 truncate text-chu-phu">{m.ten}</span>
                      <span className="shrink-0 text-[11px] text-chu-phu">{m.san}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-2 rounded-full border border-vien bg-nen-phu pr-1.5 pl-4 focus-within:border-nhan">
              <input
                ref={o}
                value={nhap}
                onChange={(e) => {
                  setNhap(e.target.value);
                  setChonGoiY(0);
                  setDiChuyen(false);
                }}
                onKeyDown={(e) => {
                  if (!goiYMa.length) return;
                  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                  e.preventDefault();
                  setDiChuyen(true);
                  const buoc = e.key === "ArrowDown" ? 1 : -1;
                  setChonGoiY((c) => (c + buoc + goiYMa.length) % goiYMa.length);
                }}
                placeholder="Gõ mã, ví dụ FPT, hoặc: ngân hàng rẻ"
                maxLength={200}
                className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none sm:text-[14px]"
              />
              <button
                type="submit"
                disabled={!nhap.trim() || dangHoi}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-chu text-nen disabled:opacity-30"
                aria-label="Gửi"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-chu-phu">Tổng hợp tự động từ dữ liệu Finlo, không phải khuyến nghị đầu tư.</p>
          </form>
        </div>
      )}
    </>
  );
}

function TraLoiHien({ x }: { x: TraLoi }) {
  if (x.loai === "chu")
    return (
      <div className="rounded-2xl rounded-bl-md bg-nen-phu px-3.5 py-2.5 text-[14px]">
        <p className="whitespace-pre-line">{x.noiDung}</p>
        {x.link && (
          <Link href={x.link.href} prefetch={false} className="mt-2 inline-block text-[13px] font-semibold text-nhan">
            {x.link.nhan} →
          </Link>
        )}
      </div>
    );
  if (x.loai === "ai")
    return (
      <div className="rounded-2xl rounded-bl-md border border-nhan/40 bg-nen-phu px-3.5 py-2.5 text-[14px]">
        <p className="mb-1 text-[11px] font-semibold tracking-wide text-nhan uppercase">AI tóm tắt từ số liệu Finlo</p>
        <p className="whitespace-pre-line">{x.noiDung}</p>
        {x.link && (
          <Link href={x.link.href} prefetch={false} className="mt-2 inline-block text-[13px] font-semibold text-nhan">
            {x.link.nhan} →
          </Link>
        )}
      </div>
    );
  if (x.loai === "the") return <TheHoi m={x.the} />;
  if (x.loai === "tin") return <TinHoiHien x={x} />;
  if (x.loai === "danh-muc") return <DanhMucHoi x={x} />;
  if (x.loai === "giai-thich-diem") return <GiaiThichDiemHoi g={x.g} />;
  if (x.loai === "tai-chinh") return <TaiChinhHoiHien t={x.t} />;
  if (x.loai === "so-sanh") return <SoSanhHoi ds={x.the} />;
  if (x.loai === "thi-truong") return <TongQuanHoiHien t={x.t} />;
  if (x.loai === "gia")
    return (
      <div className="rounded-2xl border border-vien p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] text-chu-phu">{x.san}</p>
            <Link href={`/co-phieu/${x.ma}`} prefetch={false} className="text-xl font-bold hover:text-nhan">
              {x.ma}
            </Link>
            <p className="truncate text-[12px] text-chu-phu">{x.ten}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold tabular-nums">{so(x.gia / 1000)}</p>
            {x.phanTram != null && <p className={`text-[12px] tabular-nums ${mauTangGiam(x.phanTram)}`}>{phanTram(x.phanTram)}</p>}
          </div>
        </div>
        <p className="mt-2 text-[13px] text-chu-phu">{x.loiDan}</p>
      </div>
    );
  return <DanhSachHoi x={x} />;
}

const MAU_CHAM = { tot: "bg-tang", xau: "bg-giam", trung: "bg-chu-phu/50" } as const;

function ketLuanNgan(m: TheMaHoi) {
  if (m.hangTichSan) return { chu: `Đạt điều kiện Tích sản, hạng ${m.hangTichSan}`, mau: "text-tang" };
  if (m.hangDauCo) return { chu: `Đạt điều kiện Đầu cơ, hạng ${m.hangDauCo}`, mau: "text-tang" };
  if (m.dongThuan.xau > m.dongThuan.tot) return { chu: "Nhiều nguồn cảnh báo hơn ủng hộ", mau: "text-giam" };
  return { chu: "Chưa vào danh sách Tích sản hay Đầu cơ", mau: "text-dung" };
}

function TheHoi({ m }: { m: TheMaHoi }) {
  const ungHo = m.nhanDinh.filter((x) => x.huong === "tot");
  const canhBao = m.nhanDinh.filter((x) => x.huong === "xau");
  const thuTu = [...ungHo, ...m.nhanDinh.filter((x) => x.huong === "trung"), ...canhBao];
  const nguonUngHo = [...new Set(ungHo.map((x) => x.nguon))];
  const kl = ketLuanNgan(m);
  return (
    <article className="rounded-2xl border border-vien p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] text-chu-phu">
            {m.tenNganh ? `${m.tenNganh} · ` : ""}
            {m.san}
          </p>
          <Link href={`/co-phieu/${m.ma}`} prefetch={false} className="text-xl font-bold hover:text-nhan">
            {m.ma}
          </Link>
          <p className="truncate text-[12px] text-chu-phu" title={m.ten}>
            {m.ten}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums">{so(m.gia / 1000)}</p>
          {m.phanTram != null && <p className={`text-[12px] tabular-nums ${mauTangGiam(m.phanTram)}`}>{phanTram(m.phanTram)}</p>}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        {[
          ["Fin Rating", so(m.finRating)],
          ["Tích sản · Đầu cơ", `${so(m.diemTichSan)} · ${so(m.diemDauCo)}`],
        ].map(([a, b]) => (
          <div key={a} className="rounded-xl bg-nen-phu px-1 py-1.5">
            <p className="text-[10px] text-chu-phu">{a}</p>
            <p className="text-[13px] font-bold tabular-nums">{b}</p>
          </div>
        ))}
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Ủng hộ / cảnh báo</p>
          <p className="text-[13px] font-bold tabular-nums">
            <span className="text-tang">{m.dongThuan.tot}</span> / <span className={m.dongThuan.xau ? "text-giam" : ""}>{m.dongThuan.xau}</span>
          </p>
        </div>
      </div>

      <p className={`mt-3 text-[13px] font-semibold ${kl.mau}`}>{kl.chu}</p>
      <p className="mt-1 text-[13px]">
        {nguonUngHo.length ? `${nguonUngHo.length} nguồn ủng hộ (${nguonUngHo.join(", ").toLowerCase()})` : "Chưa nguồn nào ủng hộ"}
        {canhBao.length ? `, ${canhBao.length} nguồn cảnh báo cần lưu ý.` : ", không nguồn nào cảnh báo."}
      </p>

      <ul className="mt-2.5 space-y-1.5">
        {thuTu.map((x, i) => (
          <li key={i} className="flex gap-2 text-[12.5px] leading-snug">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${MAU_CHAM[x.huong]}`} />
            <span>
              {x.href ? (
                <Link href={x.href} prefetch={false} className="font-semibold hover:text-nhan">
                  {x.nguon}
                </Link>
              ) : (
                <span className="font-semibold">{x.nguon}</span>
              )}
              <span className="text-chu-phu">: {x.cau}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
        <Link href={`/co-phieu/${m.ma}/phan-tich`} prefetch={false} className="rounded-full bg-nen-noi px-3 py-1.5 font-semibold hover:bg-vien">
          Phân tích đầy đủ
        </Link>
        <Link href={`/bieu-do?loai=ck&ma=${m.ma}`} prefetch={false} className="rounded-full bg-nen-noi px-3 py-1.5 font-semibold hover:bg-vien">
          Biểu đồ
        </Link>
      </div>
    </article>
  );
}

function SoSanhHoi({ ds }: { ds: TheMaHoi[] }) {
  const dong: [string, (m: TheMaHoi) => string, (m: TheMaHoi) => number][] = [
    ["Giá", (m) => so(m.gia / 1000), () => 0],
    ["Hôm nay", (m) => (m.phanTram == null ? "–" : phanTram(m.phanTram)), () => 0],
    ["Fin Rating", (m) => so(m.finRating), (m) => m.finRating],
    ["Điểm tích sản", (m) => so(m.diemTichSan), (m) => m.diemTichSan],
    ["Điểm đầu cơ", (m) => so(m.diemDauCo), (m) => m.diemDauCo],
    ["Nguồn ủng hộ", (m) => String(m.dongThuan.tot), (m) => m.dongThuan.tot],
    ["Nguồn cảnh báo", (m) => String(m.dongThuan.xau), (m) => -m.dongThuan.xau],
  ];
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-2xl border border-vien">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-nen-phu">
              <th className="px-3 py-2 text-left font-normal text-chu-phu">So sánh</th>
              {ds.map((m) => (
                <th key={m.ma} className="px-2 py-2 text-right">
                  <Link href={`/co-phieu/${m.ma}`} prefetch={false} className="font-bold hover:text-nhan">
                    {m.ma}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dong.map(([ten, hien, diem]) => {
              const max = Math.max(...ds.map(diem));
              const coSoSanh = ds.some((m) => diem(m) !== 0) && new Set(ds.map(diem)).size > 1;
              return (
                <tr key={ten} className="border-t border-vien">
                  <td className="px-3 py-1.5 text-chu-phu">{ten}</td>
                  {ds.map((m) => (
                    <td
                      key={m.ma}
                      className={`px-2 py-1.5 text-right tabular-nums ${coSoSanh && diem(m) === max ? "font-bold text-tang" : ""} ${ten === "Hôm nay" && m.phanTram != null ? mauTangGiam(m.phanTram) : ""}`}
                    >
                      {hien(m)}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr className="border-t border-vien">
              <td className="px-3 py-1.5 text-chu-phu">Kết luận</td>
              {ds.map((m) => (
                <td key={m.ma} className={`px-2 py-1.5 text-right text-[11px] ${ketLuanNgan(m).mau}`}>
                  {m.hangTichSan ? `Tích sản #${m.hangTichSan}` : m.hangDauCo ? `Đầu cơ #${m.hangDauCo}` : "Chưa vào DS"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {ds.map((m) => (
        <TheHoi key={m.ma} m={m} />
      ))}
    </div>
  );
}

// Danh sách bài báo: tiêu đề mở bài gốc ở tab mới, kèm nguồn, ngày và các mã được nhắc tới
function TinHoiHien({ x }: { x: Extract<TraLoi, { loai: "tin" }> }) {
  const ngay = (iso: string) => (iso ? new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "");
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">{x.tieuDe}</p>
      <p className="mt-0.5 text-[12px] text-chu-phu">{x.moTa}</p>
      <ul className="mt-2 divide-y divide-vien">
        {x.ds.map((t, i) => (
          <li key={`${t.link ?? t.tieuDe}-${i}`} className="py-2">
            {t.link ? (
              <a href={t.link} target="_blank" rel="noopener noreferrer nofollow" className="text-[13.5px] leading-snug font-semibold hover:text-nhan">
                {t.tieuDe}
              </a>
            ) : (
              <p className="text-[13.5px] leading-snug font-semibold">{t.tieuDe}</p>
            )}
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-chu-phu">
              <span>{t.nguon}</span>
              {t.luc && <span className="tabular-nums">{ngay(t.luc)}</span>}
              {t.ma.slice(0, 4).map((m) => (
                <Link key={m} href={`/co-phieu/${m}`} prefetch={false} className="rounded-full bg-nen-phu px-2 py-0.5 font-semibold text-chu hover:text-nhan">
                  {m}
                </Link>
              ))}
            </p>
          </li>
        ))}
      </ul>
      {x.xemThem && (
        <Link href={x.xemThem.href} prefetch={false} className="mt-2 inline-block text-[12px] font-semibold text-nhan">
          {x.xemThem.nhan} →
        </Link>
      )}
    </div>
  );
}

function DanhSachHoi({ x }: { x: Extract<TraLoi, { loai: "danh-sach" }> }) {
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">{x.tieuDe}</p>
      <p className="mt-0.5 text-[12px] text-chu-phu">{x.moTa}</p>
      <ol className="mt-3 divide-y divide-vien">
        {x.ds.map((d: DongDanhSach, i) => (
          <li key={`${d.ma}-${i}`}>
            <Link href={`/co-phieu/${d.ma}`} prefetch={false} className="flex items-center gap-2.5 py-2 hover:text-nhan">
              <span className="w-4 shrink-0 text-[12px] text-chu-phu tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold">{d.ma}</span>
                <span className="block truncate text-[11px] text-chu-phu">{d.ten}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[13px] font-semibold tabular-nums">{d.chiSo}</span>
                <span className={`block text-[11px] tabular-nums ${d.phanTram != null ? mauTangGiam(d.phanTram) : "text-chu-phu"}`}>
                  {d.gia > 0 ? so(d.gia / 1000) : "—"}
                  {d.phanTram != null ? ` ${phanTram(d.phanTram)}` : ""}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-[11px] text-chu-phu">Cột phải: {x.tenChiSo.toLowerCase()}, giá và thay đổi hôm nay. Bấm mã để xem chi tiết.</p>
      {x.xemThem && (
        <Link href={x.xemThem.href} prefetch={false} className="mt-2 inline-block text-[12px] font-semibold text-nhan">
          {x.xemThem.nhan} →
        </Link>
      )}
    </div>
  );
}

const MAU_LUU_Y = { tot: "bg-tang", xau: "bg-giam", trung: "bg-dung" } as const;

function DanhMucHoi({ x }: { x: Extract<TraLoi, { loai: "danh-muc" }> }) {
  const { tong } = x;
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">Danh mục của bạn</p>
      <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Lãi/lỗ chung</p>
          <p className={`text-[13px] font-bold tabular-nums ${tong.laiLo != null ? mauTangGiam(tong.laiLo) : ""}`}>{tong.laiLo != null ? phanTram(tong.laiLo) : "–"}</p>
        </div>
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Fin Rating bình quân</p>
          <p className="text-[13px] font-bold tabular-nums">{tong.finRatingTb != null ? so(tong.finRatingTb) : "–"}</p>
        </div>
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Tốt / cần lưu ý</p>
          <p className="text-[13px] font-bold tabular-nums">
            <span className="text-tang">{tong.soTot}</span> / <span className={tong.soCanhBao ? "text-giam" : ""}>{tong.soCanhBao}</span>
          </p>
        </div>
      </div>

      <table className="mt-3 w-full text-[12.5px]">
        <thead>
          <tr className="text-[11px] text-chu-phu">
            <th className="pb-1 text-left font-normal">Mã</th>
            <th className="pb-1 text-left font-normal">Tỷ trọng</th>
            <th className="pb-1 text-right font-normal">Lãi/lỗ</th>
            <th className="pb-1 text-right font-normal">Fin Rating</th>
          </tr>
        </thead>
        <tbody>
          {x.dong.map((d) => (
            <tr key={d.ma} className="border-t border-vien">
              <td className="py-1.5">
                <Link href={`/co-phieu/${d.ma}`} prefetch={false} className="font-bold hover:text-nhan">
                  {d.ma}
                </Link>
                {d.hangTichSan ? <span className="ml-1 text-[10px] text-tang">TS</span> : d.hangDauCo ? <span className="ml-1 text-[10px] text-dung">ĐC</span> : null}
              </td>
              <td className="py-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-nen-phu">
                    <div className="h-full rounded-full bg-nhan" style={{ width: `${Math.min(100, d.tyTrong)}%` }} />
                  </div>
                  <span className="tabular-nums">{d.tyTrong.toLocaleString("vi-VN", { maximumFractionDigits: 0 })}%</span>
                </div>
              </td>
              <td className={`py-1.5 text-right tabular-nums ${d.laiLo != null ? mauTangGiam(d.laiLo) : ""}`}>{d.laiLo != null ? phanTram(d.laiLo) : "–"}</td>
              <td className="py-1.5 text-right tabular-nums">
                {d.finRating != null ? so(d.finRating) : "–"}
                {d.chenhTuan != null && d.chenhTuan !== 0 && (
                  <span className={`block text-[10px] ${d.chenhTuan > 0 ? "text-tang" : "text-giam"}`}>
                    {d.chenhTuan > 0 ? "+" : "−"}
                    {so(Math.abs(d.chenhTuan))} tuần này
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {x.nganh.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {x.nganh.map((n) => (
            <span key={n.ten} className="rounded-full bg-nen-phu px-2.5 py-1 text-[11px]">
              {n.ten} <span className="font-semibold tabular-nums">{n.tyTrong.toLocaleString("vi-VN", { maximumFractionDigits: 0 })}%</span>
            </span>
          ))}
        </div>
      )}

      {x.luuY.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {x.luuY.map((l, i) => (
            <li key={i} className="flex gap-2 text-[12.5px] leading-snug">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${MAU_LUU_Y[l.muc]}`} />
              <span>{l.cau}</span>
            </li>
          ))}
        </ul>
      )}
      {x.canBang && (
        <div className="mt-3 rounded-xl bg-nen-phu p-3">
          <p className="text-[12.5px]">{x.canBang.lyDo}</p>
          <ul className="mt-2 divide-y divide-vien">
            {x.canBang.ds.map((d) => (
              <li key={d.ma}>
                <Link href={`/co-phieu/${d.ma}`} prefetch={false} className="flex items-center gap-2.5 py-1.5 hover:text-nhan">
                  <span className="w-10 shrink-0 text-[13px] font-bold">{d.ma}</span>
                  <span className="min-w-0 flex-1 truncate text-[11px] text-chu-phu">{d.ten}</span>
                  <span className="shrink-0 text-[12px] tabular-nums">FR {so(d.finRating)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[11px] text-chu-phu">Tỷ trọng theo giá hiện tại. TS: trong danh sách Tích sản, ĐC: Đầu cơ. Danh mục chỉ gửi lên lúc hỏi để chấm, Finlo không lưu.</p>
      <Link href="/danh-muc" prefetch={false} className="mt-2 inline-block text-[12px] font-semibold text-nhan">
        Mở Danh mục →
      </Link>
    </div>
  );
}

const mauDoi = (a: number, b: number) => (b > a ? "text-tang" : b < a ? "text-giam" : "text-chu-phu");

function GiaiThichDiemHoi({ g }: { g: GiaiThichDiem }) {
  const doi = g.diemMoi - g.diemCu;
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">Vì sao Fin Rating của {g.ma} đổi</p>
      <p className="mt-0.5 text-[12px] text-chu-phu">So hai lần chấm gần nhất. Thứ hạng chỉ tiêu tính từ 0 đến 100 so với các mã cùng nhóm.</p>
      <div className="mt-3 grid grid-cols-2 gap-1.5 text-center">
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Fin Rating</p>
          <p className="text-[13px] font-bold tabular-nums">
            {so(g.diemCu)} → {so(g.diemMoi)} <span className={mauDoi(g.diemCu, g.diemMoi)}>({doi >= 0 ? "+" : "−"}{so(Math.abs(doi))})</span>
          </p>
        </div>
        <div className="rounded-xl bg-nen-phu px-1 py-1.5">
          <p className="text-[10px] text-chu-phu">Hạng toàn thị trường</p>
          <p className={`text-[13px] font-bold tabular-nums ${mauDoi(g.hangMoi, g.hangCu)}`}>
            {g.hangCu} → {g.hangMoi}
          </p>
        </div>
      </div>
      <table className="mt-3 w-full text-[12.5px]">
        <tbody>
          {g.truc.map((t) => (
            <tr key={t.ten} className="border-t border-vien">
              <td className="py-1.5 text-chu-phu">
                {t.ten} <span className="text-[10px]">· {t.trongSo}%</span>
              </td>
              <td className={`py-1.5 text-right tabular-nums ${mauDoi(t.cu, t.moi)}`}>
                {so(t.cu)} → {so(t.moi)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {g.chiTieuDoi.length > 0 && (
        <>
          <p className="mt-3 text-[12px] font-semibold">Chỉ tiêu đổi nhiều nhất</p>
          <ul className="mt-1.5 space-y-1.5">
            {g.chiTieuDoi.map((c) => (
              <li key={c.ten} className="flex gap-2 text-[12.5px] leading-snug">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${c.diemMoi > c.diemCu ? "bg-tang" : "bg-giam"}`} />
                <span>
                  <span className="font-semibold">{c.ten}</span>
                  <span className="text-chu-phu">
                    : {c.cu} → {c.moi}, thứ hạng {c.diemCu} → {c.diemMoi}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-[12px] text-chu-phu">
        <span className="font-semibold text-tang">Mạnh nhất:</span> {g.manh.map((c) => `${c.ten} (${c.giaTri})`).join(", ")}.{" "}
        <span className="font-semibold text-giam">Yếu nhất:</span> {g.yeu.map((c) => `${c.ten} (${c.giaTri})`).join(", ")}.
      </p>
      <Link href={`/co-phieu/${g.ma}/fin-rating`} prefetch={false} className="mt-2 inline-block text-[12px] font-semibold text-nhan">
        Chi tiết Fin Rating {g.ma} →
      </Link>
    </div>
  );
}

const tyHien = (x: number | null) => (x == null ? "–" : x.toLocaleString("vi-VN", { maximumFractionDigits: x >= 100 || x <= -100 ? 0 : 1 }));

function TaiChinhHoiHien({ t }: { t: TaiChinhHoi }) {
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">Kết quả kinh doanh {t.ma}</p>
      <p className="mt-0.5 text-[12px] text-chu-phu">Đơn vị tỷ đồng; % so với cùng kỳ năm trước. Lợi nhuận sau thuế của công ty mẹ.</p>
      <table className="mt-3 w-full text-[12.5px]">
        <thead>
          <tr className="text-[11px] text-chu-phu">
            <th className="pb-1 text-left font-normal">Quý</th>
            <th className="pb-1 text-right font-normal">{t.nhanDoanhThu}</th>
            <th className="pb-1 text-right font-normal">Lợi nhuận</th>
          </tr>
        </thead>
        <tbody>
          {t.quy.map((k) => (
            <tr key={k.ky} className="border-t border-vien">
              <td className="py-1.5">{k.ky}</td>
              <td className="py-1.5 text-right tabular-nums">
                {tyHien(k.doanhThu)}
                {k.dtCungKy != null && <span className={`block text-[10px] ${mauTangGiam(k.dtCungKy)}`}>{phanTram(k.dtCungKy)}</span>}
              </td>
              <td className="py-1.5 text-right tabular-nums">
                {tyHien(k.loiNhuan)}
                {k.lnCungKy != null && <span className={`block text-[10px] ${mauTangGiam(k.lnCungKy)}`}>{phanTram(k.lnCungKy)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {t.chiSo.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {t.chiSo.map((c) => (
            <span key={c.ten} className="rounded-full bg-nen-phu px-2.5 py-1 text-[11px]">
              {c.ten} <span className="font-semibold tabular-nums">{c.giaTri}</span>
            </span>
          ))}
        </div>
      )}
      <Link href={`/co-phieu/${t.ma}/tai-chinh`} prefetch={false} className="mt-3 inline-block text-[12px] font-semibold text-nhan">
        Báo cáo tài chính đầy đủ →
      </Link>
    </div>
  );
}

const tyGon = (x: number) => `${x.toLocaleString("vi-VN", { maximumFractionDigits: x >= 100 ? 0 : 1 })} tỷ`;

function DsMa({ ten, ds, giaTri }: { ten: string; ds: TongQuanHoi["maTang"]; giaTri?: boolean }) {
  return ds.length ? (
    <div>
      <p className="mb-1 text-[11px] text-chu-phu">{ten}</p>
      <ul className="space-y-0.5">
        {ds.map((m) => (
          <li key={m.ma} className="flex justify-between gap-2 text-[12.5px]">
            <Link href={`/co-phieu/${m.ma}`} prefetch={false} className="font-semibold hover:text-nhan">
              {m.ma}
            </Link>
            <span className="tabular-nums">
              {giaTri && <span className="mr-1.5 text-chu-phu">{tyGon(m.giaTri)}</span>}
              <span className={mauTangGiam(m.phanTram)}>{phanTram(m.phanTram)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
}

// Tổng quan thị trường: chỉ số, độ rộng, thanh khoản, ngành, mã ảnh hưởng, khối ngoại, mã nổi bật
function TongQuanHoiHien({ t }: { t: TongQuanHoi }) {
  const tong = t.doRong.tang + t.doRong.giam + t.doRong.dung || 1;
  return (
    <div className="rounded-2xl border border-vien p-4">
      <p className="font-bold">Tổng quan thị trường</p>
      <p className="mt-0.5 text-[12px] text-chu-phu">{t.nhan}</p>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {t.chiSo.map((c) => (
          <div key={c.ma} className="rounded-xl bg-nen-phu px-2.5 py-2">
            <p className="text-[11px] text-chu-phu">{c.ten}</p>
            <p className="text-[15px] font-bold tabular-nums">
              {c.diem.toLocaleString("vi-VN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p className={`text-[11.5px] tabular-nums ${mauTangGiam(c.phanTram)}`}>
              {c.thayDoi > 0 ? "+" : c.thayDoi < 0 ? "−" : ""}
              {Math.abs(c.thayDoi).toLocaleString("vi-VN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              ({phanTram(c.phanTram)})
            </p>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <div className="flex h-2 overflow-hidden rounded-full bg-nen-noi">
          <div className="bg-tang" style={{ width: `${(t.doRong.tang / tong) * 100}%` }} />
          <div className="bg-dung" style={{ width: `${(t.doRong.dung / tong) * 100}%` }} />
          <div className="bg-giam" style={{ width: `${(t.doRong.giam / tong) * 100}%` }} />
        </div>
        <p className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[12px] tabular-nums">
          <span className="text-tang">
            {t.doRong.tang} tăng
            {t.doRong.tran ? ` · ${t.doRong.tran} trần` : ""}
          </span>
          <span className="text-dung">{t.doRong.dung} đứng</span>
          <span className="text-giam">
            {t.doRong.giam} giảm{t.doRong.san ? ` · ${t.doRong.san} sàn` : ""}
          </span>
        </p>
        <p className="mt-1 text-[12px] text-chu-phu">
          Giá trị khớp <span className="font-semibold text-chu tabular-nums">{tyGon(t.giaTri)}</span>
          {t.soVoiTb != null && <span className={mauTangGiam(t.soVoiTb)}> ({phanTram(t.soVoiTb)} so bình quân 20 phiên)</span>}
        </p>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed">{t.nhanXet}</p>

      {(t.nganhTang.length > 0 || t.nganhGiam.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...t.nganhTang, ...t.nganhGiam].map((n) => (
            <span key={n.ten} className="rounded-full bg-nen-phu px-2.5 py-1 text-[11px]">
              {n.ten} <span className={`font-semibold tabular-nums ${mauTangGiam(n.phanTram)}`}>{phanTram(n.phanTram)}</span>
            </span>
          ))}
        </div>
      )}

      {(t.keoLen.length > 0 || t.keoXuong.length > 0) && (
        <div className="mt-3">
          <p className="mb-1 text-[11px] text-chu-phu">Ảnh hưởng tới VN-Index (điểm, ước tính)</p>
          <div className="flex flex-wrap gap-1.5">
            {[...t.keoLen, ...t.keoXuong].map((x) => (
              <Link key={x.ma} href={`/co-phieu/${x.ma}`} prefetch={false} className="rounded-full bg-nen-phu px-2.5 py-1 text-[11px] hover:bg-vien">
                {x.ma}{" "}
                <span className={`font-semibold tabular-nums ${mauTangGiam(x.diem)}`}>
                  {x.diem > 0 ? "+" : "−"}
                  {Math.abs(x.diem).toLocaleString("vi-VN", {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
        <DsMa ten="Tăng mạnh (từ 5 tỷ)" ds={t.maTang} />
        <DsMa ten="Giảm mạnh (từ 5 tỷ)" ds={t.maGiam} />
        <div className="col-span-2">
          <DsMa ten="Giao dịch nhiều nhất" ds={t.maGiaTri} giaTri />
        </div>
      </div>

      {t.ngoai && (
        <div className="mt-3 rounded-xl bg-nen-phu px-3 py-2 text-[12px]">
          <p>
            Khối ngoại{" "}
            <span className={`font-semibold tabular-nums ${mauTangGiam(t.ngoai.mua - t.ngoai.ban)}`}>
              {t.ngoai.mua >= t.ngoai.ban ? "mua" : "bán"} ròng {tyGon(Math.abs(t.ngoai.mua - t.ngoai.ban))}
            </span>
            <span className="text-chu-phu">
              {" "}
              (mua {tyGon(t.ngoai.mua)}, bán {tyGon(t.ngoai.ban)})
            </span>
          </p>
          {t.ngoai.muaRong.length > 0 && <p className="mt-0.5 text-chu-phu">Mua ròng: {t.ngoai.muaRong.map((x) => `${x.ma} ${tyGon(x.rong)}`).join(", ")}</p>}
          {t.ngoai.banRong.length > 0 && <p className="mt-0.5 text-chu-phu">Bán ròng: {t.ngoai.banRong.map((x) => `${x.ma} ${tyGon(-x.rong)}`).join(", ")}</p>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
        <Link href="/thi-truong" prefetch={false} className="rounded-full bg-nen-noi px-3 py-1.5 font-semibold hover:bg-vien">
          Tổng quan thị trường
        </Link>
        <Link href="/ban-tin" prefetch={false} className="rounded-full bg-nen-noi px-3 py-1.5 font-semibold hover:bg-vien">
          Bản tin cuối phiên
        </Link>
        <Link href="/bang-gia" prefetch={false} className="rounded-full bg-nen-noi px-3 py-1.5 font-semibold hover:bg-vien">
          Bảng giá
        </Link>
      </div>
    </div>
  );
}
