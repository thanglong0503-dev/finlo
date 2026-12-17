"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const GOC = "/kim-loai-quy";
export const TAB_VANG = [
  { duoi: "", nhan: "Giá hôm nay" },
  { duoi: "/lich-su", nhan: "Lịch sử & chu kỳ" },
  { duoi: "/vi-mo", nhan: "Vĩ mô" },
  { duoi: "/viet-nam", nhan: "Vàng ở Việt Nam" },
  { duoi: "/tich-san", nhan: "Tích sản vàng" },
  { duoi: "/khai-thac", nhan: "Khai thác & cung cầu" },
  { duoi: "/du-tru", nhan: "Dự trữ các nước" },
];

// Thanh tab các trang vàng: dính dưới header khi cuộn, cuộn ngang trên điện thoại
export function TabVang() {
  const pathname = usePathname();
  return (
    <nav className="sticky top-[60px] z-10 border-b border-vien bg-nen">
      <div className="mx-auto flex max-w-6xl overflow-x-auto px-4 [scrollbar-width:none]">
        {TAB_VANG.map((t, i) => {
          const href = GOC + t.duoi;
          const dang = pathname === href;
          return (
            <Link
              key={t.duoi}
              href={href}
              prefetch={false}
              aria-current={dang ? "page" : undefined}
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
