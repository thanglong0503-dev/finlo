"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { chuGia, docBao, ghiBao, hienThongBao, khoaGia, layGiaBao, linkBao, tenBao, useBao, type MucBao } from "@/lib/canh-bao";
import { dangTrongGioGiaoDich } from "@/lib/lich-nghi";

const MOT_PHUT = 60_000;

// Chạy ngầm ở mọi trang: có mức giá đang chờ thì mỗi phút so giá một lần, chạm mức thì báo. Không đặt mức nào thì không tốn gì.
export function CanhGia() {
  const cho = useBao().filter((b) => !b.bao);
  const khoa = [...new Set(cho.map(khoaGia))].sort().join(",");
  const [vuaBao, datVuaBao] = useState<MucBao[]>([]);

  useEffect(() => {
    if (!khoa) return;
    let luot = 0;
    const kiem = async () => {
      const trongGio = dangTrongGioGiaoDich();
      const lanDau = luot === 0;
      const xemVang = luot % 5 === 0; // giá vàng đổi chậm, 5 phút hỏi một lần
      luot++;
      const can = docBao().filter((b) => !b.bao && (b.loai === "ts" || (b.loai === "ck" ? lanDau || trongGio : xemVang)));
      if (!can.length) return;
      const gia = await layGiaBao(can);
      // Đọc lại ngay trước khi ghi: tab Finlo khác có thể đã báo rồi
      const cham: MucBao[] = [];
      const moi = docBao().map((b) => {
        const g = gia.get(khoaGia(b));
        if (b.bao || g == null || (b.huong === "len" ? g < b.muc : g > b.muc)) return b;
        const x = { ...b, bao: { luc: Date.now(), gia: g } };
        cham.push(x);
        return x;
      });
      if (!cham.length || !ghiBao(moi)) return;
      datVuaBao((c) => [...cham, ...c].slice(0, 4));
      for (const b of cham) void hienThongBao(`${tenBao(b)} đã ${b.huong === "len" ? "lên" : "xuống"} ${chuGia(b, b.bao!.gia)}`, `Mức bạn đặt: ${chuGia(b, b.muc)}`, linkBao(b), `gia-${b.id}`);
    };
    void kiem();
    const id = setInterval(() => void kiem(), MOT_PHUT);
    return () => clearInterval(id);
  }, [khoa]);

  if (!vuaBao.length) return null;
  return (
    <div role="alert" className="fixed inset-x-3 top-[72px] z-50 space-y-2 sm:right-4 sm:left-auto sm:w-80">
      {vuaBao.map((b) => (
        <div key={b.id} className="flex items-start gap-3 rounded-2xl border border-vien bg-nen-phu p-4 shadow-2xl">
          <Link href={linkBao(b)} className="min-w-0 flex-1">
            <p className="font-semibold">
              {tenBao(b)} đã {b.huong === "len" ? "lên" : "xuống"} <span className={`so ${b.huong === "len" ? "text-tang" : "text-giam"}`}>{chuGia(b, b.bao!.gia)}</span>
            </p>
            <p className="so mt-0.5 text-[12px] text-chu-phu">Mức bạn đặt: {chuGia(b, b.muc)}</p>
          </Link>
          <button type="button" onClick={() => datVuaBao((c) => c.filter((x) => x.id !== b.id))} className="text-[13px] text-chu-phu hover:text-chu">
            Đóng
          </button>
        </div>
      ))}
    </div>
  );
}
