import type { Metadata } from "next";
import Link from "next/link";
import { BanDoLenh } from "@/components/BanDoLenh";

export const metadata: Metadata = {
  title: "Bản đồ sổ lệnh",
  description: "Tiền đang chờ mua, chờ bán Bitcoin, Ethereum và các đồng lớn nằm ở mức giá nào, thay đổi ra sao theo từng giây. Dữ liệu Binance.",
};

export default function TrangSoLenh() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/tai-san-so" className="text-[13px] text-chu-phu hover:text-chu">
        ← Tài sản số
      </Link>
      <h1 className="mt-2 text-[32px] leading-[1.2] font-bold tracking-[-0.035em] sm:text-[40px]">Bản đồ sổ lệnh</h1>
      <p className="mt-1 max-w-3xl text-chu-phu">Tiền đang chờ mua và chờ bán nằm ở mức giá nào. Vệt đậm kéo dài là lệnh lớn đứng yên một chỗ, giá có thể chững lại khi chạm tới.</p>
      <BanDoLenh />
      <section className="mt-8 max-w-3xl text-[13px] leading-relaxed text-chu-phu">
        <h2 className="font-semibold text-chu">Cần biết khi đọc</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Lệnh chờ có thể bị rút bất cứ lúc nào. Lệnh lớn vừa hiện vài giây rồi mất thường chỉ để doạ; xem cột &ldquo;Nằm đó&rdquo; để biết lệnh nào đứng lâu.</li>
          <li>Chỉ tính sổ lệnh giao ngay USDT trên Binance, chưa gồm sàn khác và hợp đồng phái sinh. Lệnh ẩn không hiện trên sổ.</li>
          <li>Bản đồ bắt đầu từ lúc mở trang và giữ 30 phút gần nhất. Chuyển sang tab khác thì tạm dừng.</li>
        </ul>
        <p className="mt-3">Thông tin chỉ để tham khảo, không phải khuyến nghị đầu tư.</p>
      </section>
    </div>
  );
}
