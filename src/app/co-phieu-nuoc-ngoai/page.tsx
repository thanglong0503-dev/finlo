import type { Metadata } from "next";
import Link from "next/link";
import { BanDoNhietMy, BangGiaNgoai, TimNuocNgoai } from "@/components/CoPhieuNgoai";
import { NHOM_NGOAI } from "@/lib/nuoc-ngoai";

export const metadata: Metadata = {
  title: "Cổ phiếu nước ngoài",
  description: "Giá và biểu đồ cổ phiếu Mỹ, Nhật, Trung Quốc, Hàn Quốc: Apple, Nvidia, Tesla, Toyota, Samsung, Alibaba, VinFast, kèm hồ sơ công ty bằng tiếng Việt.",
};

export default function TrangCoPhieuNgoai() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="nhan-muc">Chứng khoán</p>
      <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-[-0.035em] sm:text-[40px]">Cổ phiếu nước ngoài</h1>
      <p className="mt-2 max-w-3xl text-chu-phu">Theo dõi các công ty lớn của Mỹ, Nhật, Trung Quốc, Hàn Quốc. Bấm vào một công ty để xem biểu đồ, số liệu tài chính và hồ sơ.</p>
      <div className="mt-5">
        <TimNuocNgoai />
      </div>
      <section className="mt-8">
        <BangGiaNgoai />
      </section>
      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-[-0.03em]">Bản đồ nhiệt S&P 500</h2>
        <p className="mt-1 mb-4 max-w-3xl text-chu-phu">500 công ty lớn của Mỹ. Ô càng to thì công ty càng lớn, xanh là tăng, đỏ là giảm so với phiên trước.</p>
        <BanDoNhietMy />
      </section>
      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-[-0.03em]">Tất cả công ty</h2>
        <div className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {NHOM_NGOAI.map((n) => (
            <div key={n.khoa}>
              <p className="text-[13px] font-semibold text-chu-phu">{n.ten}</p>
              <ul className="mt-2 space-y-1">
                {n.ds.map((x) => (
                  <li key={x.ma}>
                    <Link href={`/co-phieu-nuoc-ngoai/${x.ma}`} prefetch={false} className="hover:text-nhan">
                      {x.ten} <span className="text-[12px] text-chu-phu">{x.ma}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-10 max-w-3xl text-[13px] leading-relaxed text-chu-phu">
        <h2 className="font-semibold text-chu">Cần biết khi xem</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Giá sàn Mỹ trễ khoảng 15 phút. Giá sàn Trung Quốc và Frankfurt là giá cuối ngày.</li>
          <li>Công ty Nhật, Hàn, Trung Quốc phần lớn được xem qua bản niêm yết ở Mỹ hoặc Frankfurt, vì sàn trong nước của họ không cho hiện giá miễn phí. Giá này tính bằng USD hoặc euro và khác giá ở nước nhà.</li>
          <li>Sàn Mỹ mở cửa từ 21:30 tới 4:00 sáng giờ Việt Nam, mùa hè sớm hơn một giờ.</li>
        </ul>
        <p className="mt-3">Trang này chỉ để theo dõi thông tin, không phải khuyến nghị mua bán. Finlo không nhận đặt lệnh.</p>
      </section>
    </div>
  );
}
