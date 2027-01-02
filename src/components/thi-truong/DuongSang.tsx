"use client";

import { AreaSeries, ColorType, createChart, LineSeries, type Time } from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useGiaoDien } from "@/lib/giao-dien";

type Diem = { time: number; value: number };

const mauBien = (ten: string) => getComputedStyle(document.documentElement).getPropertyValue(ten).trim();
// #rrggbb kèm độ trong suốt, vì thư viện biểu đồ vẽ lên canvas không hiểu color-mix
const trong = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

// Biểu đồ một đường có quầng sáng. Khi hiện ra, đường tự vẽ từ trái sang với một chấm sáng dẫn đầu, sau đó
// điểm cuối đập nhẹ. Lúc đang vẽ dùng một lớp SVG đè lên đúng toạ độ của biểu đồ; vẽ xong thì gỡ lớp đó,
// nên kéo, phóng to và xem giá vẫn như biểu đồ thường.
export function DuongSang({
  diem,
  tang,
  dinhDang,
  cao = 300,
  khiVe,
}: {
  diem: Diem[];
  tang: boolean;
  dinhDang: (x: number) => string;
  cao?: number;
  khiVe?: (x: number) => void; // giá ở đầu nét vẽ, để con số lớn chạy theo
}) {
  const khung = useRef<HTMLDivElement>(null);
  const lop = useRef<SVGSVGElement>(null);
  const cham = useRef<HTMLSpanElement>(null);
  const daVe = useRef(false);
  const goiVe = useRef(khiVe);
  useEffect(() => {
    goiVe.current = khiVe;
  });
  const giaoDien = useGiaoDien();

  useEffect(() => {
    const o = khung.current;
    const svg = lop.current;
    const nhip = cham.current;
    if (!o || !svg || !nhip || diem.length < 2) return;
    const mau = mauBien(tang ? "--tang" : "--giam");
    const chart = createChart(o, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: mauBien("--chu-phu"), fontFamily: "inherit" },
      grid: { vertLines: { visible: false }, horzLines: { color: mauBien("--vien") } },
      rightPriceScale: { borderColor: mauBien("--vien") },
      timeScale: { borderColor: mauBien("--vien") },
      localization: { locale: "vi-VN", priceFormatter: dinhDang },
    });
    const duLieu = diem.map((p) => ({ time: p.time as Time, value: p.value }));
    const quang = chart.addSeries(LineSeries, { lineWidth: 4, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    const chinh = chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false });
    quang.setData(duLieu);
    chinh.setData(duLieu);
    const hienThat = (hien: boolean) => {
      quang.applyOptions({ color: trong(mau, hien ? 0.28 : 0) });
      chinh.applyOptions({ lineColor: trong(mau, hien ? 1 : 0), topColor: trong(mau, hien ? 0.26 : 0), bottomColor: trong(mau, 0) });
    };
    chart.timeScale().fitContent();

    const toaDo = () => {
      const ds: [number, number][] = [];
      for (const p of duLieu) {
        const x = chart.timeScale().timeToCoordinate(p.time);
        const y = chinh.priceToCoordinate(p.value);
        if (x == null || y == null) return null;
        ds.push([x, y]);
      }
      return ds;
    };
    // Chấm đập ở điểm cuối đi theo khi kéo hoặc phóng to biểu đồ
    const datCham = () => {
      const cuoi = duLieu[duLieu.length - 1];
      const x = chart.timeScale().timeToCoordinate(cuoi.time);
      const y = chinh.priceToCoordinate(cuoi.value);
      const thay = x != null && y != null && x > 0 && x <= chart.timeScale().width();
      nhip.style.opacity = thay ? "1" : "0";
      if (thay) nhip.style.translate = `${x}px ${y}px`;
    };

    let hinh = 0;
    let dangVe = false;
    const xong = () => {
      cancelAnimationFrame(hinh);
      dangVe = false;
      daVe.current = true;
      svg.style.display = "none";
      hienThat(true);
      goiVe.current?.(duLieu[duLieu.length - 1].value);
      datCham();
    };
    const chay = () => {
      const ds = toaDo();
      if (!ds) return xong();
      const [nen, net, dau] = [...svg.children] as [SVGPathElement, SVGPathElement, SVGCircleElement];
      const d = ds.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
      for (const p of [nen, net]) {
        p.setAttribute("d", d);
        p.setAttribute("stroke", mau);
        p.style.strokeDasharray = "1 1";
        p.style.strokeDashoffset = "1";
      }
      const dai = net.getTotalLength();
      const lau = daVe.current ? 900 : 2200; // lần đầu vẽ thong thả, đổi chỉ số hoặc kỳ thì nhanh
      const batDau = performance.now();
      dangVe = true;
      svg.style.display = "block";
      const buoc = (luc: number) => {
        const t = Math.min(1, Math.max(0, (luc - batDau) / lau));
        const f = 1 - (1 - t) ** 2.4;
        const p = net.getPointAtLength(dai * f);
        nen.style.strokeDashoffset = net.style.strokeDashoffset = String(1 - f);
        dau.setAttribute("cx", String(p.x));
        dau.setAttribute("cy", String(p.y));
        const i = ds.findIndex(([x]) => x >= p.x - 0.5);
        goiVe.current?.(duLieu[i < 0 ? duLieu.length - 1 : i].value);
        if (t < 1) hinh = requestAnimationFrame(buoc);
        else xong();
      };
      hinh = requestAnimationFrame(buoc);
    };

    const nghi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let io: IntersectionObserver | undefined;
    nhip.style.opacity = "0";
    if (nghi) hienThat(true);
    else {
      hienThat(false);
      io = new IntersectionObserver(
        ([x]) => {
          if (!x.isIntersecting) return;
          io?.disconnect();
          // Chờ hai khung hình để biểu đồ xếp xong chỗ rồi mới lấy toạ độ
          hinh = requestAnimationFrame(() => (hinh = requestAnimationFrame(chay)));
        },
        { threshold: 0.3 },
      );
      io.observe(o);
    }
    // Đang vẽ mà người dùng kéo, phóng to hoặc xoay máy thì hiện luôn đường thật
    const doi = () => (dangVe ? xong() : daVe.current && datCham());
    chart.timeScale().subscribeVisibleLogicalRangeChange(doi);
    chart.timeScale().subscribeSizeChange(doi);
    return () => {
      cancelAnimationFrame(hinh);
      io?.disconnect();
      svg.style.display = "none";
      chart.remove();
    };
  }, [diem, tang, dinhDang, giaoDien]);

  return (
    <div className="relative w-full overflow-hidden" style={{ height: cao }}>
      <div ref={khung} className="h-full w-full" />
      <svg ref={lop} aria-hidden className="pointer-events-none absolute inset-0 z-[3] hidden h-full w-full">
        <path pathLength={1} fill="none" strokeWidth={8} strokeLinejoin="round" opacity={0.28} />
        <path pathLength={1} fill="none" strokeWidth={2} strokeLinejoin="round" />
        <circle r={4} className="fill-chu" />
      </svg>
      <span ref={cham} aria-hidden className="cham-nhip" style={{ background: tang ? "var(--tang)" : "var(--giam)", opacity: 0 }} />
    </div>
  );
}
