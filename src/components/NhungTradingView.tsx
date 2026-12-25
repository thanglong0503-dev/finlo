"use client";

import { useEffect, useRef, useState } from "react";
import { useGiaoDien } from "@/lib/giao-dien";

// Nhúng khung chính thức của TradingView. Điều khoản của họ bắt buộc giữ logo trong khung và dòng ghi nguồn bên dưới.
// Mỗi khung nặng vài MB nên chỉ tải khi người xem cuộn tới gần; dữ liệu đi thẳng TradingView tới trình duyệt.

type Loai = "advanced-chart" | "market-quotes" | "stock-heatmap" | "symbol-info" | "symbol-profile" | "financials";

export function NhungTradingView({ loai, cauHinh, cao, tieuDe, className = "" }: { loai: Loai; cauHinh: Record<string, unknown>; cao: number; tieuDe: string; className?: string }) {
  const toi = useGiaoDien() === "toi";
  const hop = useRef<HTMLDivElement>(null);
  const [gan, setGan] = useState(false);
  const chuoi = JSON.stringify({
    ...cauHinh,
    locale: "vi_VN",
    width: "100%",
    height: "100%",
    ...(loai === "advanced-chart" ? { autosize: true, theme: toi ? "dark" : "light", backgroundColor: toi ? "#111312" : "#f4f5f4" } : { colorTheme: toi ? "dark" : "light", isTransparent: true }),
  });

  useEffect(() => {
    const el = hop.current;
    if (!el || gan) return;
    const xem = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setGan(true), { rootMargin: "300px" });
    xem.observe(el);
    return () => xem.disconnect();
  }, [gan]);

  useEffect(() => {
    const el = hop.current;
    if (!el || !gan) return;
    // Script của TradingView đọc cấu hình từ chính nội dung thẻ script rồi vẽ vào ô cùng cha với nó.
    // Mỗi lần tải dùng một ô cha riêng: đổi màu nền lúc script chưa tải xong thì nó vẫn chạy, và cần còn thẻ cha để không báo lỗi.
    const cha = document.createElement("div");
    cha.className = "tradingview-widget-container h-full! w-full!";
    const cho = document.createElement("div");
    cho.className = "tradingview-widget-container__widget";
    cho.style.cssText = "height:100%;width:100%";
    const s = document.createElement("script");
    s.src = `https://s3.tradingview.com/external-embedding/embed-widget-${loai}.js`;
    s.async = true;
    // Khung hẹp chia hai cột thì tên chỉ tiêu bị cắt cụt, nên trên điện thoại dùng kiểu thẻ vuốt ngang
    s.textContent = loai === "financials" && el.clientWidth < 440 ? JSON.stringify({ ...JSON.parse(chuoi), displayMode: "adaptive" }) : chuoi;
    cha.append(cho, s);
    el.append(cha);
    return () => cha.remove();
  }, [gan, loai, chuoi]);

  return (
    <div className={className}>
      {/* Script tự đổi kích thước ô chứa nó, nên chiều cao phải giữ ở khung ngoài.
          Trang nền tối mà khung bên trong khai báo nền sáng thì trình duyệt lót nền trắng; colorScheme "normal" để khung trong suốt thật. */}
      <div className="w-full overflow-hidden" style={{ height: cao }}>
        <div ref={hop} role="region" aria-label={tieuDe} className="h-full w-full" style={{ colorScheme: "normal" }} />
      </div>
      <p className="mt-1.5 text-right text-[11px] text-chu-phu">
        Dữ liệu và khung hiển thị từ{" "}
        <a href="https://vn.tradingview.com/" target="_blank" rel="noopener nofollow" className="underline hover:text-chu">
          TradingView
        </a>
      </p>
    </div>
  );
}
