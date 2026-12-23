"use client";

import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useCallback, useEffect, useRef, useState } from "react";
import { useGiaoDien } from "@/lib/giao-dien";
import type { Nen } from "@/lib/mofi";

const KHOANG = [
  { nhan: "3T", ngay: 90 },
  { nhan: "6T", ngay: 180 },
  { nhan: "1N", ngay: 365 },
  { nhan: "5N", ngay: 365 * 5 },
  { nhan: "Tất cả", ngay: 0 },
];

// Đọc màu từ biến CSS để biểu đồ theo đúng giao diện sáng/tối
const mau = (ten: string) => getComputedStyle(document.documentElement).getPropertyValue(ten).trim();

// nenGanDay: đủ cho khoảng 1 năm, gửi kèm trang cho nhẹ. nguonDayDu: đường dẫn lấy toàn bộ lịch sử,
// chỉ tải khi người xem bấm 5N, Tất cả hoặc kéo biểu đồ lùi quá phần đã có (bỏ trống nếu đã gửi đủ).
export function BieuDoNen({ nenGanDay, nguonDayDu }: { nenGanDay: Nen[]; nguonDayDu?: string }) {
  const khung = useRef<HTMLDivElement>(null);
  const bieuDo = useRef<IChartApi | null>(null);
  const dangTai = useRef(false);
  // Đoạn đang xem lúc kéo lùi, để biểu đồ đứng yên khi phần lịch sử cũ được ghép vào
  const doanDangXem = useRef<{ from: Time; to: Time } | null>(null);
  const [dayDu, setDayDu] = useState<Nen[] | null>(null);
  const [taiVe, setTaiVe] = useState<"" | "dang" | "loi">("");
  const [khoang, setKhoang] = useState(365);
  // Đổi sáng/tối thì vẽ lại biểu đồ với màu mới
  const giaoDien = useGiaoDien();
  const nen = dayDu ?? nenGanDay;
  const conThieu = !!nguonDayDu && !dayDu;

  const taiDayDu = useCallback(async () => {
    if (!nguonDayDu || dangTai.current) return;
    dangTai.current = true;
    setTaiVe("dang");
    try {
      const r = await fetch(nguonDayDu);
      if (!r.ok) throw new Error();
      const ds = (await r.json()) as Nen[];
      if (!ds.length) throw new Error();
      setDayDu(ds);
      setTaiVe("");
    } catch {
      doanDangXem.current = null;
      setTaiVe("loi");
      dangTai.current = false; // tải xong thì giữ nguyên true: không cần tải lần nữa
    }
  }, [nguonDayDu]);

  useEffect(() => {
    if (!khung.current) return;
    const tang = mau("--tang");
    const giam = mau("--giam");

    const chart = createChart(khung.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: mau("--chu-phu"),
        fontFamily: "inherit",
      },
      grid: { vertLines: { color: mau("--vien") }, horzLines: { color: mau("--vien") } },
      rightPriceScale: { borderColor: mau("--vien") },
      timeScale: { borderColor: mau("--vien") },
      localization: { locale: "vi-VN" },
    });

    // Giá theo nghìn đồng, kiểu Việt Nam (1.234,56) cho cả nhãn và vạch chia trục
    const vietGia = (p: number) => (p / 1000).toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const nenSeries = chart.addSeries(CandlestickSeries, {
      priceFormat: { type: "custom", formatter: vietGia, tickmarksFormatter: (ds: number[]) => ds.map(vietGia), minMove: 10 },
      upColor: tang,
      downColor: giam,
      borderVisible: false,
      wickUpColor: tang,
      wickDownColor: giam,
    });
    nenSeries.setData(nen.map((n) => ({ ...n, time: n.time as UTCTimestamp })));

    // Khối lượng nằm ở 20% dưới cùng của biểu đồ
    // Ẩn nhãn khối lượng cuối trên trục để không đè lên nhãn giá (nhất là màn hình hẹp)
    const klSeries = chart.addSeries(HistogramSeries, {
      priceScaleId: "kl",
      priceFormat: { type: "volume" },
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chart.priceScale("kl").applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    klSeries.setData(
      nen.map((n) => ({
        time: n.time as UTCTimestamp,
        value: n.volume,
        color: (n.close >= n.open ? tang : giam) + "66",
      })),
    );

    bieuDo.current = chart;
    return () => {
      chart.remove();
      bieuDo.current = null;
    };
  }, [nen, giaoDien]);

  useEffect(() => {
    const chart = bieuDo.current;
    if (!chart || nen.length === 0) return;
    if (doanDangXem.current && dayDu) {
      chart.timeScale().setVisibleRange(doanDangXem.current);
      doanDangXem.current = null;
      return;
    }
    if (khoang === 0) {
      chart.timeScale().fitContent();
      return;
    }
    const cuoi = nen[nen.length - 1].time;
    chart.timeScale().setVisibleRange({
      from: (cuoi - khoang * 86400) as UTCTimestamp,
      to: cuoi as UTCTimestamp,
    });
  }, [khoang, nen, dayDu, giaoDien]);

  // Kéo lùi quá cây nến đầu tiên thì tải nốt lịch sử
  useEffect(() => {
    const chart = bieuDo.current;
    if (!chart || !conThieu) return;
    const khiKeo = (r: { from: number } | null) => {
      if (!r || r.from > -3 || dangTai.current) return;
      doanDangXem.current = chart.timeScale().getVisibleRange();
      void taiDayDu();
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(khiKeo);
    return () => chart.timeScale().unsubscribeVisibleLogicalRangeChange(khiKeo);
  }, [conThieu, taiDayDu, nen, giaoDien]);

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="flex w-fit gap-1 rounded-full bg-nen-noi p-1">
          {KHOANG.map((k) => (
            <button
              key={k.nhan}
              onClick={() => {
                doanDangXem.current = null;
                setKhoang(k.ngay);
                if (conThieu && (k.ngay === 0 || k.ngay > 365)) void taiDayDu();
              }}
              className={`h-7 rounded-full px-3 font-medium ${khoang === k.ngay ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}
            >
              {k.nhan}
            </button>
          ))}
        </div>
        {taiVe && <span className="text-[12px] text-chu-phu">{taiVe === "dang" ? "Đang tải lịch sử…" : "Chưa tải được, bấm lại để thử"}</span>}
      </div>
      <div ref={khung} className="h-[420px] w-full" />
    </div>
  );
}
