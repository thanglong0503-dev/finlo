"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GOC_VANG, TRANG_VANG } from "@/lib/trang-vang";

// Thanh tab các trang vàng: dính dưới header khi cuộn, cuộn ngang khi không đủ chỗ
export function TabVang() {
  const pathname = usePathname();
  return (
    <nav className="sticky top-[60px] z-10 border-b border-vien bg-nen">
      <div className="mx-auto flex max-w-6xl overflow-x-auto px-4 [scrollbar-width:none]">
        {TRANG_VANG.map((t, i) => {
          const href = GOC_VANG + t.duoi;
          const dang = pathname === href;
          return (
            <Link
              key={t.duoi}
              href={href}
              prefetch={false}
              aria-current={dang ? "page" : undefined}
              // Trang đang mở tự cuộn vào giữa thanh tab trên điện thoại
              ref={dang ? (el) => el?.scrollIntoView({ block: "nearest", inline: "center" }) : undefined}
              className={`relative shrink-0 px-3 py-3 font-semibold whitespace-nowrap first:pl-0 ${dang ? "text-chu" : "text-chu-phu hover:text-chu"}`}
            >
              {t.nhan}
              {dang && <span className={`absolute right-3 bottom-0 h-0.5 bg-nhan ${i === 0 ? "left-0" : "left-3"}`} />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
