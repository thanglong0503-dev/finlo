"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

// Ngăn kéo dùng chung. Điện thoại: trượt từ dưới lên, vuốt đầu ngăn xuống để đóng.
// Máy tính: "phai" là cột bên phải, không khoá trang phía sau; "duoi" là tấm rộng ở đáy màn hình.
export function NganKeo({
  tieuDe,
  nhan,
  dong,
  chan,
  kieu = "duoi",
  children,
}: {
  tieuDe: ReactNode;
  nhan: string; // tên ngăn cho trình đọc màn hình
  dong: () => void;
  chan?: ReactNode; // phần luôn nằm ở đáy ngăn
  kieu?: "duoi" | "phai";
  children: ReactNode;
}) {
  const khung = useRef<HTMLDialogElement>(null);
  const keo = useRef<{ y: number; dy: number } | null>(null);
  const [dangDong, setDangDong] = useState(false);

  // Người dùng tắt hiệu ứng thì không có lúc "chạy xong hiệu ứng", phải đóng ngay
  const tat = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) dong();
    else setDangDong(true);
  }, [dong]);

  useEffect(() => {
    const d = khung.current;
    if (!d) return;
    const cot = kieu === "phai" && window.matchMedia("(min-width: 768px)").matches;
    if (cot) d.show();
    else d.showModal();
    d.focus(); // không để trình duyệt tự khoanh viền nút đầu tiên trong ngăn
    const goc = document.documentElement.style;
    if (!cot) {
      // Giữ chỗ thanh cuộn để trang phía sau không giật sang ngang
      if (window.innerWidth > document.documentElement.clientWidth) goc.scrollbarGutter = "stable";
      goc.overflow = "hidden";
    }
    return () => {
      goc.overflow = "";
      goc.scrollbarGutter = "";
      d.close(); // trả con trỏ bàn phím về chỗ cũ
    };
  }, [kieu]);

  // Cột bên phải không phải hộp thoại khoá trang nên trình duyệt không tự đóng khi bấm Esc
  useEffect(() => {
    if (kieu !== "phai") return;
    const phim = (e: KeyboardEvent) => e.key === "Escape" && tat();
    document.addEventListener("keydown", phim);
    return () => document.removeEventListener("keydown", phim);
  }, [kieu, tat]);

  const buong = () => {
    const k = keo.current;
    keo.current = null;
    const d = khung.current;
    if (!k || !d) return;
    d.style.transform = "";
    if (k.dy > 90) tat();
  };

  return (
    <dialog
      ref={khung}
      tabIndex={-1}
      aria-label={nhan}
      onCancel={(e) => {
        e.preventDefault();
        tat();
      }}
      onClick={(e) => e.target === e.currentTarget && tat()}
      onAnimationEnd={(e) => e.target === e.currentTarget && dangDong && dong()}
      className={`ngan fixed inset-x-0 top-auto bottom-0 z-50 m-0 max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl border border-vien bg-nen p-0 text-chu outline-none backdrop:bg-black/60 open:flex ${
        kieu === "phai"
          ? "ngan-phai md:top-[60px] md:right-0 md:left-auto md:h-[calc(100dvh-60px)] md:max-h-none md:w-[400px] md:rounded-none md:border-y-0 md:border-r-0"
          : "md:mx-auto md:max-w-4xl"
      } ${dangDong ? "ngan-dong" : ""}`}
    >
      <div
        className="shrink-0 touch-none px-4 pt-2 md:touch-auto md:pt-4"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button,a")) return;
          keo.current = { y: e.clientY, dy: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const k = keo.current;
          if (!k || !khung.current) return;
          k.dy = Math.max(0, e.clientY - k.y);
          khung.current.style.transform = `translateY(${k.dy}px)`;
        }}
        onPointerUp={buong}
        onPointerCancel={buong}
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-vien md:hidden" />
        <div className="flex items-center justify-between gap-3 pb-3">
          <div className="min-w-0 flex-1">{tieuDe}</div>
          <button type="button" onClick={tat} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-nen-noi text-chu-phu hover:text-chu">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {chan && <div className="shrink-0 border-t border-vien px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{chan}</div>}
    </dialog>
  );
}
