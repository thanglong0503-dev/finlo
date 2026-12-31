"use client";

import { flushSync } from "react-dom";
import { datGiaoDien, type GiaoDien, useGiaoDien } from "@/lib/giao-dien";

// Màu mới loang tròn ra từ nút vừa bấm. Trình duyệt chưa hỗ trợ hoặc người dùng tắt hiệu ứng thì đổi ngay.
// Ý tưởng tham khảo Lucian UX/UI Prompt #219 (MIT).
function doiLoang(g: GiaoDien, nut: HTMLElement) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return datGiaoDien(g);
  const o = nut.getBoundingClientRect();
  const x = o.left + o.width / 2;
  const y = o.top + o.height / 2;
  const xa = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document
    .startViewTransition(() => flushSync(() => datGiaoDien(g)))
    .ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${xa}px at ${x}px ${y}px)`] },
        { duration: 480, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {}); // bấm liên tiếp: lượt trước bị huỷ, màu vẫn đổi đúng
}

// Nút đổi sáng/tối trên thanh đen; biểu tượng nét mảnh, vuông theo phong cách Finlo
export function NutGiaoDien() {
  const giaoDien = useGiaoDien();
  const toi = giaoDien === "toi";
  return (
    <button
      onClick={(e) => doiLoang(toi ? "sang" : "toi", e.currentTarget)}
      aria-label={toi ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={toi ? "Giao diện sáng" : "Giao diện tối"}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-toi-phu text-chu-toi-phu hover:text-chu-toi"
    >
      {toi ? (
        // Mặt trời
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3" />
        </svg>
      ) : (
        // Mặt trăng
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M13.5 9.5A6 6 0 0 1 6.5 2.5a6 6 0 1 0 7 7z" />
        </svg>
      )}
    </button>
  );
}
