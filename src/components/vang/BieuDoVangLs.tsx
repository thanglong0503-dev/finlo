"use client";

import {
  AreaSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useGiaoDien } from "@/lib/giao-dien";

export type KieuSo = "usd" | "%" | "so" | "lan" | "trieu" | "tan";

export type DuongVang = {
  ten: string;
  diem: { time: string; value: number }[];
  mau?: string; // tên biến CSS, ví dụ "--nhan"
  truc?: "phai" | "trai";
  kieu?: "duong" | "cot" | "vung";
  dut?: boolean;
};

export type MocVang = { time: string; text: string; tren?: boolean; mau?: string };

const MAU_MAC_DINH = ["--nhan", "--chu", "--dung", "--san-gia", "--tran"];
const bien = (ten: string) => getComputedStyle(document.documentElement).getPropertyValue(ten).trim();

// Thêm độ trong suốt cho màu hex (kể cả dạng rút gọn #fff); màu dạng khác giữ nguyên
function trongSuot(mau: string, alpha: string) {
  const m = /^#([0-9a-f]{3})$/i.exec(mau);
  const day = m ? `#${[...m[1]].map((c) => c + c).join("")}` : mau;
  return /^#[0-9a-f]{6}$/i.test(day) ? day + alpha : day;
}

function dinhDang(kieu: KieuSo) {
  const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le });
  switch (kieu) {
    case "usd":
      return (x: number) => so(x, x < 10 ? 2 : 0);
    case "%":
      return (x: number) => `${so(x, 2)}%`;
    case "lan":
      return (x: number) => `${so(x, 1)}x`;
    case "trieu":
      return (x: number) => so(x / 1e6, 1);
    case "tan":
      return (x: number) => `${so(x)} t`;
    default:
      return (x: number) => so(x, 2);
  }
}

// Biểu đồ dùng chung cho các trang vàng: nhiều đường/cột, tuỳ chọn thang log, trục trái phải, mốc sự kiện
export function BieuDoVangLs({
  duong,
  kieuSo = "usd",
  kieuSoTrai,
  log = false,
  moc = [],
  cao = 360,
  vach,
  daoTrai = false,
}: {
  daoTrai?: boolean;
  duong: DuongVang[];
  kieuSo?: KieuSo;
  kieuSoTrai?: KieuSo;
  log?: boolean;
  moc?: MocVang[];
  cao?: number;
  vach?: { gia: number; ten: string };
}) {
  const khung = useRef<HTMLDivElement>(null);
  const giaoDien = useGiaoDien();
  const coTrai = duong.some((d) => d.truc === "trai");

  useEffect(() => {
    if (!khung.current) return;
    const vien = bien("--vien");
    const chart = createChart(khung.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: bien("--chu-phu"), fontFamily: "inherit" },
      grid: { vertLines: { visible: false }, horzLines: { color: vien } },
      rightPriceScale: { borderColor: vien, mode: log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal },
      leftPriceScale: { visible: coTrai, borderColor: vien, invertScale: daoTrai },
      timeScale: { borderColor: vien },
      localization: { locale: "vi-VN", priceFormatter: dinhDang(kieuSo) },
      handleScroll: { mouseWheel: false, pressedMouseMove: true },
      handleScale: { mouseWheel: false, pinch: true },
    });
    let dau: ISeriesApi<SeriesType> | null = null;
    duong.forEach((d, i) => {
      const mau = bien(d.mau ?? MAU_MAC_DINH[i % MAU_MAC_DINH.length]);
      const chung = {
        priceScaleId: d.truc === "trai" ? "left" : "right",
        priceLineVisible: false,
        lastValueVisible: true,
        title: "",
        ...(d.truc === "trai" ? { priceFormat: { type: "custom" as const, formatter: dinhDang(kieuSoTrai ?? kieuSo) } } : {}),
      };
      const data = d.diem.map((p) => ({ time: p.time as Time, value: p.value }));
      let s: ISeriesApi<SeriesType>;
      if (d.kieu === "cot") {
        const tang = bien("--tang");
        const giam = bien("--giam");
        s = chart.addSeries(HistogramSeries, { ...chung, color: mau });
        s.setData(data.map((p) => ({ ...p, color: d.mau ? mau : p.value >= 0 ? tang : giam })));
      } else if (d.kieu === "vung") {
        s = chart.addSeries(AreaSeries, { ...chung, lineColor: mau, topColor: trongSuot(mau, "55"), bottomColor: trongSuot(mau, "05"), lineWidth: 2 });
        s.setData(data);
      } else {
        s = chart.addSeries(LineSeries, { ...chung, color: mau, lineWidth: 2, lineStyle: d.dut ? LineStyle.Dashed : LineStyle.Solid });
        s.setData(data);
      }
      if (!dau) dau = s;
    });
    if (dau && moc.length) {
      const coThoiGian = new Set(duong[0].diem.map((p) => p.time));
      createSeriesMarkers(
        dau,
        moc
          .filter((m) => coThoiGian.has(m.time))
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((m) => ({
            time: m.time as Time,
            position: m.tren ? ("aboveBar" as const) : ("belowBar" as const),
            shape: m.tren ? ("arrowDown" as const) : ("arrowUp" as const),
            color: bien(m.mau ?? (m.tren ? "--giam" : "--tang")),
            text: m.text,
          })),
      );
    }
    if (dau && vach) {
      (dau as ISeriesApi<SeriesType>).createPriceLine({ price: vach.gia, color: bien("--chu-phu"), lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: vach.ten });
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [duong, kieuSo, kieuSoTrai, log, moc, vach, coTrai, daoTrai, giaoDien]);

  return (
    <div>
      {duong.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
          {duong.map((d, i) => (
            <span key={d.ten} className="flex items-center gap-2 text-chu-phu">
              <span className="inline-block h-0.5 w-4" style={{ background: `var(${d.mau ?? MAU_MAC_DINH[i % MAU_MAC_DINH.length]})` }} />
              {d.ten}
              {coTrai && <span className="text-[11px]">({d.truc === "trai" ? "trục trái" : "trục phải"})</span>}
            </span>
          ))}
        </div>
      )}
      <div ref={khung} style={{ height: cao }} className="w-full" />
    </div>
  );
}
