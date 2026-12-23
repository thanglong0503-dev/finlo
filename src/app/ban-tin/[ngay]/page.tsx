import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BanTinNoiDung } from "@/components/BanTinNoiDung";
import { KhoiMo, LuoiMo } from "@/components/KhungCho";
import duLieu from "@/data/ban-tin.json";
import { ngayDayDu } from "@/lib/cuoi-phien";
import { docKho } from "@/lib/kho-ngay";

const tim = (ngay: string) => docKho("ban-tin", duLieu).ds.find((x) => x.ngay === ngay);

export async function generateMetadata({ params }: PageProps<"/ban-tin/[ngay]">): Promise<Metadata> {
  const { ngay } = await params;
  await connection();
  const b = tim(ngay);
  if (!b) return { title: "Bản tin cuối phiên" };
  return { title: `Bản tin phiên ${ngayDayDu(ngay)}`, description: b.tieuDe };
}

export default function TrangBanTinNgay({ params }: PageProps<"/ban-tin/[ngay]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-12">
      <Link href="/ban-tin" className="text-[12px] text-chu-phu hover:text-nhan">
        ← Bản tin mới nhất
      </Link>
      <h1 className="mt-2 text-3xl leading-tight font-bold tracking-[-0.03em]">Bản tin cuối phiên</h1>
      <Suspense
        fallback={
          <div className="mt-6">
            <KhoiMo className="h-48" />
            <LuoiMo so={4} />
          </div>
        }
      >
        <NoiDung params={params} />
      </Suspense>
    </div>
  );
}

// Phiên mới được nạp lúc web đang chạy nên không dựng sẵn trang theo ngày như trước
async function NoiDung({ params }: { params: Promise<{ ngay: string }> }) {
  const { ngay } = await params;
  await connection();
  const b = tim(ngay);
  if (!b) notFound();
  return <BanTinNoiDung b={b} cacNgay={docKho("ban-tin", duLieu).ds.map((x) => x.ngay)} />;
}
