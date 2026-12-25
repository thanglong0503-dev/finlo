"use client";

import { useEffect, useState } from "react";
import type { MucNgang } from "@/components/bieu-do/BieuDoTuongTac";
import type { NenCB } from "@/lib/chi-bao";

// Thanh điều khiển tua lại biểu đồ: kéo tới một ngày trong quá khứ, cho nến chạy từng cây, mua bán thử để tự kiểm tra.
const TOC_DO = [
  { nen: 1, ten: "Chậm" },
  { nen: 3, ten: "Vừa" },
  { nen: 10, ten: "Nhanh" },
]; // số nến mỗi giây, máy yếu thì chậm hơn

const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const mau = (x: number) => (x > 0 ? "text-tang" : x < 0 ? "text-giam" : "");
const NUT = "h-8 shrink-0 rounded-full bg-nen-noi px-3 text-[12px] font-semibold hover:text-nhan disabled:opacity-40 disabled:hover:text-chu";

export function ThanhTua({
  nen,
  viTri,
  coGio,
  giaHien,
  datViTri,
  datMucVao,
}: {
  nen: NenCB[];
  viTri: number; // số nến đang hiện
  coGio: boolean;
  giaHien: (x: number) => string;
  datViTri: (i: number | null) => void;
  datMucVao: (m: MucNgang | null) => void;
}) {
  const [chay, setChay] = useState(false);
  const [tocDo, setTocDo] = useState(1);
  const [vao, setVao] = useState<{ gia: number; tai: number } | null>(null);
  const [xong, setXong] = useState<number[]>([]); // lãi lỗ % từng lần mua bán thử
  // Nến trực tiếp vẫn thêm vào cuối trong lúc tua; chỉ tua trong phần có sẵn khi mở
  const [tong] = useState(nen.length);
  const het = viTri >= tong;
  const dangChay = chay && !het;

  useEffect(() => {
    if (!dangChay) return;
    const id = setTimeout(() => datViTri(viTri + 1), 1000 / tocDo);
    return () => clearTimeout(id);
  }, [dangChay, tocDo, viTri, datViTri]);

  const x = nen[viTri - 1];
  const lai = vao ? (x.close / vao.gia - 1) * 100 : 0;
  const tongLai = (xong.reduce((s, l) => s * (1 + l / 100), 1) - 1) * 100;

  const boThu = () => {
    setVao(null);
    datMucVao(null);
  };
  const toi = (i: number) => {
    // Lùi về trước lúc mua thì lệnh thử không còn nghĩa
    if (vao && i < vao.tai) boThu();
    datViTri(i);
  };
  const nhay = (i: number) => {
    setChay(false);
    boThu();
    setXong([]);
    datViTri(i);
  };
  const muaBan = () => {
    if (vao) {
      setXong((d) => [...d, lai]);
      boThu();
    } else {
      setVao({ gia: x.close, tai: viTri });
      datMucVao({ gia: x.close, mau: "--nhan", nhan: "Mua thử" });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-vien bg-nen-phu px-3 py-2 text-[12px]">
      <span className="so w-[118px] font-semibold">
        {new Date(x.time * 1000).toLocaleString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          ...(coGio ? { hour: "2-digit", minute: "2-digit" } : {}),
        })}
      </span>
      <input
        type="range"
        min={Math.min(30, tong)}
        max={tong}
        value={Math.min(viTri, tong)}
        onChange={(e) => {
          setChay(false);
          toi(Number(e.target.value));
        }}
        aria-label="Kéo tới thời điểm muốn xem"
        className="h-8 min-w-[140px] flex-1 accent-[var(--nhan)]"
      />
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => toi(viTri - 1)} disabled={viTri <= 30} aria-label="Lùi một nến" title="Lùi một nến" className={NUT}>‹</button>
        <button type="button" onClick={() => setChay(!dangChay)} disabled={het} className={`${NUT} w-[62px] bg-chu! text-nen! hover:opacity-85`}>{dangChay ? "Dừng" : "Chạy"}</button>
        <button type="button" onClick={() => toi(viTri + 1)} disabled={het} aria-label="Tới một nến" title="Tới một nến" className={NUT}>›</button>
        <select value={tocDo} onChange={(e) => setTocDo(Number(e.target.value))} aria-label="Tốc độ" className="h-8 rounded-full border border-vien bg-nen px-2 outline-none focus:border-nhan">
          {TOC_DO.map((t) => (
            <option key={t.nen} value={t.nen}>{t.ten}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => nhay(Math.floor(tong * (0.2 + Math.random() * 0.6)))}
          title="Nhảy tới một thời điểm bất kỳ để tập đoán"
          className={NUT}
        >
          Ngẫu nhiên
        </button>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={muaBan} disabled={!vao && het} className={`${NUT} ${vao ? "bg-giam! text-white!" : "bg-tang! text-white!"} hover:opacity-85`}>
          {vao ? "Bán" : "Mua thử"}
        </button>
        {vao && (
          <span className="so text-chu-phu">
            Mua {giaHien(vao.gia)}, đang <b className={mau(lai)}>{pt(lai)}</b>
          </span>
        )}
        {xong.length > 0 && (
          <span className="so text-chu-phu" title="Lãi lỗ cộng dồn, chưa trừ phí">
            {xong.length} lần: <b className={mau(tongLai)}>{pt(tongLai)}</b>
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          datMucVao(null);
          datViTri(null);
        }}
        className={`${NUT} ml-auto`}
      >
        Thoát
      </button>
    </div>
  );
}
