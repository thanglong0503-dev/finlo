"use client";

import { useLayoutEffect, useRef } from "react";

// Đổi cách sắp xếp thì từng dòng trượt từ chỗ cũ sang chỗ mới, nhìn ra mã nào nhảy lên, mã nào tụt xuống.
// Chỉ chạy cho các dòng đang nằm trong màn hình nên bảng 1.500 mã vẫn nhẹ.
// Dùng: gắn ref vào <tbody>, mỗi <tr> có data-ma, gọi ghi() ngay trước khi đổi sắp xếp.
// Ý tưởng tham khảo Lucian UX/UI Prompt #317 (MIT).
export function useTruotDong(khoa: string) {
  const than = useRef<HTMLTableSectionElement>(null);
  const choCu = useRef<Map<string, number> | null>(null);

  const ghi = () => {
    if (!than.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    choCu.current = new Map([...than.current.rows].map((r) => [r.dataset.ma ?? "", r.getBoundingClientRect().top]));
  };

  useLayoutEffect(() => {
    const cu = choCu.current;
    choCu.current = null;
    if (!cu || !than.current) return;
    const cao = window.innerHeight;
    // Đo hết rồi mới chạy: đo xen kẽ với gắn hiệu ứng làm trình duyệt phải tính lại bố cục nhiều lần
    const hien: { dong: HTMLTableRowElement; doi: number | null }[] = [];
    for (const dong of than.current.rows) {
      const o = dong.getBoundingClientRect();
      if (o.top > cao) break;
      if (o.bottom < 0) continue;
      const truoc = cu.get(dong.dataset.ma ?? "");
      hien.push({ dong, doi: truoc == null ? null : truoc - o.top });
    }
    for (const { dong, doi } of hien) {
      if (doi === 0) continue;
      // Nền đặc để hai dòng băng qua nhau không chồng chữ; dòng từ ngoài màn hình vào
      // thì chờ các dòng kia gần về chỗ mới hiện dần
      const nen = { backgroundColor: "var(--nen)" };
      dong.animate(
        doi == null || Math.abs(doi) > cao
          ? [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }]
          : [
              { ...nen, transform: `translateY(${doi}px)` },
              { ...nen, transform: "none" },
            ],
        { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    }
  }, [khoa]);

  return { than, ghi };
}
