import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BanTinNoiDung } from "@/components/BanTinNoiDung";
import { KhoiMo, LuoiMo } from "@/components/KhungCho";
import duLieu from "@/data/ban-tin.json";
import { docKho } from "@/lib/kho-ngay";

export const metadata: Metadata = {
  title: "Bản tin cuối phiên",
  description: "Tóm tắt phiên giao dịch chứng khoán Việt Nam mỗi ngày: chỉ số, ngành, khối ngoại và tín hiệu kỹ thuật.",
};

export default function TrangBanTin() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-12">
      <p className="nhan-muc">Thị trường</p>
      <h1 className="mt-2 text-3xl leading-tight font-bold tracking-[-0.03em]">Bản tin cuối phiên</h1>
      <Suspense
        fallback={
          <div className="mt-6">
            <KhoiMo className="h-48" />
            <LuoiMo so={4} />
          </div>
        }
      >
        <MoiNhat />
      </Suspense>
    </div>
  );
}

// Bản tin mới được nạp lúc web đang chạy (xem kho-ngay.ts) nên đọc lúc có người xem
async function MoiNhat() {
  await connection();
  const { ds } = docKho("ban-tin", duLieu);
  return ds[0] ? <BanTinNoiDung b={ds[0]} cacNgay={ds.map((b) => b.ngay)} /> : <p className="mt-6 text-chu-phu">Chưa có bản tin.</p>;
}
