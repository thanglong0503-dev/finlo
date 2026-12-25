import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangGiaClient } from "@/components/BangGiaClient";
import { BangMo } from "@/components/KhungCho";
import { layBangGia, layLogo } from "@/lib/mofi";

export const metadata: Metadata = { title: "Bảng giá cổ phiếu" };

export default function TrangBangGia() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="nhan-muc">Chứng khoán</p>
      <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-[-0.035em] sm:text-[40px]">Bảng giá cổ phiếu</h1>
      <Suspense fallback={<BangMo dong={14} />}>
        <DuLieuBangGia />
      </Suspense>
    </div>
  );
}

// Chỉ gửi kèm trang 50 mã đầu đang hiện; trình duyệt tải đủ danh sách ngay sau đó (gói để sẵn, máy chủ không phải dựng lại)
const SO_DAU = 50;

async function DuLieuBangGia() {
  // Tải lúc có người truy cập (đã cache ~1 phút), không tải lúc build
  await connection();
  const [bangGia, logo] = await Promise.all([layBangGia(), layLogo().catch(() => ({}) as Record<string, string>)]);
  const dau = bangGia.coPhieu.slice(0, SO_DAU);
  const logoDau = Object.fromEntries(dau.flatMap((cp) => (logo[cp.ma] ? [[cp.ma, logo[cp.ma]]] : [])));
  return <BangGiaClient duLieuDau={{ ...bangGia, coPhieu: dau }} tongMa={bangGia.coPhieu.length} logoDau={logoDau} />;
}
