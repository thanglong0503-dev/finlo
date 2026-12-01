import Link from "next/link";
import type { DongBienDong, KetQuaBienDong } from "@/lib/bien-dong-fin-rating";

const ngayVN = (giay: number) => new Date(giay * 1000).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const so = (x: number) => x.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const dau = (x: number) => `${x > 0 ? "+" : "−"}${so(Math.abs(x))}`;

function Cot({ tieuDe, ds, tang }: { tieuDe: string; ds: DongBienDong[]; tang: boolean }) {
  return (
    <div className="min-w-0 rounded-3xl bg-nen-phu p-4 sm:p-5">
      <h3 className="font-bold">{tieuDe}</h3>
      {ds.length === 0 ? (
        <p className="mt-3 text-[14px] text-chu-phu">Tuần này không có mã nào.</p>
      ) : (
        <ul className="mt-2 divide-y divide-vien">
          {ds.map((d) => (
            <li key={d.ma} className="flex items-center gap-3 py-2.5">
              <Link prefetch={false} href={`/co-phieu/${d.ma}/fin-rating`} className="w-12 shrink-0 font-bold hover:text-nhan">
                {d.ma}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-chu-phu" title={d.ten}>
                  {d.tenNganh ?? d.ten}
                </p>
                {d.truc && (
                  <p className="truncate text-[12px] text-chu-phu">
                    {d.truc.ten}: {so(d.truc.cu)} → {so(d.truc.moi)}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="text-[13px] font-semibold sm:text-[14px]">
                  {so(d.diemCu)} → {so(d.diemMoi)}
                </p>
                <p className={`text-[12px] font-semibold ${tang ? "text-tang" : "text-giam"}`}>
                  {dau(d.chenh)} · <span className="max-sm:hidden">hạng </span>
                  <span className="sm:hidden">#</span>
                  {d.hangCu} → {d.hangMoi}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BienDongTuan({ kq }: { kq: KetQuaBienDong }) {
  return (
    <section id="bien-dong" className="scroll-mt-28">
      <h2 className="text-xl font-bold tracking-[-0.03em]">Biến động trong tuần</h2>
      <p className="mt-1 mb-3 text-[14px] text-chu-phu">
        So điểm lần chấm {ngayVN(kq.ngayMoi)} với lần {ngayVN(kq.ngayCu)}, chỉ tính mã giao dịch từ 1 tỷ đồng/phiên. Dòng nhỏ là trục đổi nhiều nhất, giúp biết vì sao điểm đổi.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <Cot tieuDe="Cải thiện mạnh nhất" ds={kq.tang} tang />
        <Cot tieuDe="Xấu đi nhiều nhất" ds={kq.giam} tang={false} />
      </div>
    </section>
  );
}
