"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { GiaChop } from "@/components/GiaChop";
import { useLuongBinance } from "@/lib/binance";
import { mauTangGiam, phanTram, usd } from "@/lib/dinh-dang";
import { useGiaoDien } from "@/lib/giao-dien";

// Hiệu ứng riêng của trang Tổng quan. Người dùng bật "giảm chuyển động" thì các phần này đứng yên.

const giamChuyenDong = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Bọc cả trang: ánh sáng chạy theo con trỏ, hắt lên viền các thẻ "vien-sang" ở gần; thẻ "the-kinh" nghiêng theo tay.
// Mỗi khung hình chỉ tính một lần dù chuột báo nhiều lần.
export function VungSang({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const goc = ref.current;
    if (!goc || giamChuyenDong()) return;
    let khung = 0;
    let x = 0;
    let y = 0;
    let duoi: Element | null = null;
    let sang: HTMLElement[] = [];
    let kinh: HTMLElement | null = null;

    const thaKinh = () => {
      kinh?.style.setProperty("--rx", "0deg");
      kinh?.style.setProperty("--ry", "0deg");
      kinh?.style.setProperty("--sang", "0");
      kinh = null;
    };
    const tat = () => {
      cancelAnimationFrame(khung);
      khung = 0;
      sang.forEach((t) => t.style.setProperty("--sang", "0"));
      sang = [];
      thaKinh();
    };
    const ve = () => {
      khung = 0;
      const TAM = 190; // ánh sáng với tới thẻ cách con trỏ chừng này
      // Đọc hết vị trí trước rồi mới ghi, để trình duyệt không phải tính lại bố cục nhiều lần
      const gan = [...goc.querySelectorAll<HTMLElement>(".vien-sang")]
        .map((t) => ({ t, r: t.getBoundingClientRect() }))
        .filter(({ r }) => x > r.left - TAM && x < r.right + TAM && y > r.top - TAM && y < r.bottom + TAM);
      const k = duoi?.closest<HTMLElement>(".the-kinh") ?? null;
      const rk = k?.getBoundingClientRect();
      const moi = gan.map(({ t }) => t);
      sang.filter((t) => !moi.includes(t)).forEach((t) => t.style.setProperty("--sang", "0"));
      for (const { t, r } of gan) {
        t.style.setProperty("--sx", `${x - r.left}px`);
        t.style.setProperty("--sy", `${y - r.top}px`);
        t.style.setProperty("--sang", "1");
      }
      sang = moi;
      if (k !== kinh) thaKinh();
      if (k && rk) {
        const u = (x - rk.left) / rk.width;
        const v = (y - rk.top) / rk.height;
        k.style.setProperty("--ry", `${(u - 0.5) * 16}deg`);
        k.style.setProperty("--rx", `${(0.5 - v) * 16}deg`);
        k.style.setProperty("--sx", `${u * 100}%`);
        k.style.setProperty("--sy", `${v * 100}%`);
        k.style.setProperty("--sang", "1");
        kinh = k;
      }
    };
    const di = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      duoi = e.target as Element;
      khung ||= requestAnimationFrame(ve);
    };
    // Ngón tay nhấc lên hoặc trang bắt đầu cuộn thì tắt, chuột thì chỉ tắt khi rời vùng
    const nhac = (e: PointerEvent) => e.pointerType !== "mouse" && tat();
    // Vẽ thử một lần mờ tới mức không thấy: card màn hình nạp sẵn kiểu vẽ mới ngay lúc trang đang tải,
    // nếu không lần rê chuột đầu tiên sẽ khựng gần nửa giây
    const thu = [goc.querySelector<HTMLElement>(".vien-sang"), goc.querySelector<HTMLElement>(".the-kinh")].filter((t) => t != null);
    thu.forEach((t) => t.style.setProperty("--sang", "0.01"));
    thu[1]?.style.setProperty("--ry", "0.05deg");
    const hen = setTimeout(() => {
      thu.filter((t) => !sang.includes(t) && t !== kinh).forEach((t) => t.style.setProperty("--sang", "0"));
      if (thu[1] && thu[1] !== kinh) thu[1].style.setProperty("--ry", "0deg");
    }, 400);
    goc.addEventListener("pointerdown", di);
    goc.addEventListener("pointermove", di);
    goc.addEventListener("pointerup", nhac);
    goc.addEventListener("pointercancel", tat);
    goc.addEventListener("pointerleave", tat);
    return () => {
      clearTimeout(hen);
      tat();
      goc.removeEventListener("pointerdown", di);
      goc.removeEventListener("pointermove", di);
      goc.removeEventListener("pointerup", nhac);
      goc.removeEventListener("pointercancel", tat);
      goc.removeEventListener("pointerleave", tat);
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

// Điện thoại (một cột): các thẻ con dính lại dưới đầu trang, thẻ sau trượt lên đè thẻ trước, thẻ trước thu nhỏ và tối dần.
// Không kéo dài trang thêm; màn hình rộng thì là lưới bình thường.
export function XepChong({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const goc = ref.current;
    if (!goc) return;
    const hep = window.matchMedia("(max-width: 639px) and (prefers-reduced-motion: no-preference)");
    let khung = 0;
    const ve = () => {
      khung = 0;
      const the = [...goc.children] as HTMLElement[];
      const tren = the.map((t) => t.offsetTop);
      the.forEach((t, i) => {
        const cach = tren[i + 1] - tren[i];
        const che = hep.matches && i < the.length - 1 ? Math.min(1, Math.max(0, 1 - (cach - 10) / t.offsetHeight)) : 0;
        const co = 1 - che * 0.06;
        t.style.scale = che ? String(co) : "";
        // Thẻ dưới cao hơn thẻ đè lên thì cắt phần thừa, không để lộ ở khe giữa hai thẻ
        t.style.clipPath = che ? `inset(-30px -20px ${Math.max(0, t.offsetHeight - (cach + 24) / co)}px)` : "";
        t.style.filter = che ? `brightness(${1 - che * 0.4})` : "";
      });
    };
    const cuon = () => {
      khung ||= requestAnimationFrame(ve);
    };
    // Chỉ nghe cuộn khi nhóm thẻ đang ở trên màn hình
    const io = new IntersectionObserver(([x]) => {
      if (x.isIntersecting && hep.matches) window.addEventListener("scroll", cuon, { passive: true });
      else window.removeEventListener("scroll", cuon);
      cuon();
    });
    io.observe(goc);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", cuon);
      cancelAnimationFrame(khung);
    };
  }, []);
  return (
    <div ref={ref} className={`xep-chong ${className}`}>
      {children}
    </div>
  );
}

export type SoMa = { tran: number; tang: number; dung: number; giam: number; san: number };

// Mỗi hạt là một mã có giao dịch: tăng trôi lên trên, giảm chìm xuống dưới. Rê tay vào thì dòng hạt rẽ ra.
// Chỉ chạy khi đang nhìn thấy; hình trang trí nên trình đọc màn hình bỏ qua (số nằm ngay bên dưới).
export function DongHat({ so }: { so: SoMa }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const giaoDien = useGiaoDien();
  const { tran, tang, dung, giam, san } = so;

  useEffect(() => {
    const c = ref.current;
    const but = c?.getContext("2d");
    if (!c || !but) return;
    const kieu = getComputedStyle(document.documentElement);
    const mau = (t: string) => kieu.getPropertyValue(t).trim();
    const nhom = (
      [
        [tran, "--tran", -1, 0.24],
        [tang - tran, "--tang", -1, 0.29],
        [dung, "--dung", 0, 0.5],
        [giam - san, "--giam", 1, 0.71],
        [san, "--san-gia", 1, 0.76],
      ] as const
    ).map(([n, m, huong, y]) => ({
      mau: mau(m),
      huong,
      hat: Array.from({ length: Math.max(0, n) }, () => ({
        x: Math.random(),
        y: y + (Math.random() - 0.5) * 0.24,
        v: 0.045 + Math.random() * 0.07, // phần bề ngang mỗi giây
        pha: Math.random() * 6.28,
        r: 0.7 + Math.random() * 0.8,
        dx: 0,
        dy: 0,
      })),
    }));
    let w = 0;
    let h = 0;
    let tay: { x: number; y: number } | null = null;
    let khung = 0;
    let truoc = 0;

    const ve = (luc: number) => {
      const s = Math.min(0.05, (luc - truoc) / 1000 || 0);
      but.clearRect(0, 0, w, h);
      for (const n of nhom) {
        but.fillStyle = n.mau;
        but.beginPath();
        for (const a of n.hat) {
          a.x = (a.x + a.v * s) % 1;
          const X = a.x * w;
          const Y = (a.y + n.huong * (a.x - 0.35) * 0.16 + Math.sin(luc / 1400 + a.pha + a.x * 7) * 0.022) * h;
          let fx = 0;
          let fy = 0;
          if (tay) {
            const kx = X - tay.x;
            const ky = Y - tay.y;
            const d = Math.hypot(kx, ky) || 1;
            if (d < 38) {
              fx = (kx / d) * (38 - d);
              fy = (ky / d) * (38 - d);
            }
          }
          const em = Math.min(1, s * 8);
          a.dx += (fx - a.dx) * em;
          a.dy += (fy - a.dy) * em;
          but.moveTo(X + a.dx + a.r, Y + a.dy);
          but.arc(X + a.dx, Y + a.dy, a.r, 0, 6.29);
        }
        but.fill();
      }
      truoc = luc;
    };
    // Màn hình 120–144 Hz cũng chỉ vẽ khoảng 60 lần mỗi giây cho đỡ tốn pin
    const lap = (luc: number) => {
      khung = requestAnimationFrame(lap);
      if (luc - truoc > 14) ve(luc);
    };
    const doCo = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      but.setTransform(dpr, 0, 0, dpr, 0, 0);
      ve(truoc);
    });
    doCo.observe(c);
    const io = new IntersectionObserver(([x]) => {
      cancelAnimationFrame(khung);
      if (x.isIntersecting && !giamChuyenDong()) khung = requestAnimationFrame(lap);
    });
    io.observe(c);
    const di = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      tay = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const roi = () => {
      tay = null;
    };
    c.addEventListener("pointermove", di);
    c.addEventListener("pointerdown", di);
    c.addEventListener("pointerleave", roi);
    c.addEventListener("pointercancel", roi);
    return () => {
      cancelAnimationFrame(khung);
      doCo.disconnect();
      io.disconnect();
      c.removeEventListener("pointermove", di);
      c.removeEventListener("pointerdown", di);
      c.removeEventListener("pointerleave", roi);
      c.removeEventListener("pointercancel", roi);
    };
  }, [tran, tang, dung, giam, san, giaoDien]);

  return <canvas ref={ref} aria-hidden className="dong-hat mt-2 block h-[88px] w-full" />;
}

export type CoinGon = { ma: string; ten: string; gia: number; pt: number };
const LUONG_COIN = ["btcusdt@miniTicker", "ethusdt@miniTicker"];

// Bitcoin, Ethereum: số từ máy chủ hiện trước, sau đó nhảy theo Binance cho khớp với dải giá trên đầu trang
export function OTienSo({ ds }: { ds: CoinGon[] }) {
  const [song, datSong] = useState<Record<string, { gia: number; pt: number }>>({});
  const nhanTin = useCallback((_: string, duLieu: unknown) => {
    const x = duLieu as { s: string; c: string; o: string };
    const gia = Math.round(Number(x.c));
    const mo = Number(x.o);
    const ma = x.s.replace(/USDT$/, "");
    datSong((cu) => (cu[ma]?.gia === gia ? cu : { ...cu, [ma]: { gia, pt: mo ? (Number(x.c) / mo - 1) * 100 : 0 } }));
  }, []);
  useLuongBinance(LUONG_COIN, nhanTin);
  return ds.map((c) => {
    const { gia, pt } = song[c.ma] ?? c;
    return (
      <Link key={c.ma} href={`/tai-san-so/${c.ma}`} className="bg-nen-phu px-4 py-3 hover:bg-nen-noi">
        <p className="text-[11px] text-chu-phu">{c.ten}</p>
        <p className="mt-0.5 text-[15px] font-semibold">
          <GiaChop gia={Math.round(gia)} className="so">
            {usd(Math.round(gia))}
          </GiaChop>{" "}
          USD
        </p>
        <p className={`so text-[12px] ${mauTangGiam(pt)}`}>
          {phanTram(pt)} <span className="text-[11px] text-chu-phu">24 giờ</span>
        </p>
      </Link>
    );
  });
}
