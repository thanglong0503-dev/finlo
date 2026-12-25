import type { Metadata } from "next";
import Link from "next/link";
import { FundingCacSan } from "@/components/FundingCacSan";

export const metadata: Metadata = {
  title: "So phí funding các sàn",
  description: "Phí funding của Binance, OKX, Bybit, Bitget, Gate và Hyperliquid cho từng đồng, quy về cùng một ngày để biết giữ Long hay Short ở sàn nào rẻ hơn.",
};

export default function TrangFunding() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/tai-san-so" className="text-[13px] text-chu-phu hover:text-chu">
        ← Tài sản số
      </Link>
      <h1 className="mt-2 text-[32px] leading-[1.2] font-bold tracking-[-0.035em] sm:text-[40px]">So phí funding các sàn</h1>
      <p className="mt-1 max-w-3xl text-chu-phu">
        Funding là khoản phí hai phe Long và Short trả cho nhau khi giữ hợp đồng vĩnh cửu, trả theo từng kỳ. Cùng một đồng, mỗi sàn thu một mức khác nhau.
      </p>
      <FundingCacSan />
      <section className="mt-8 max-w-3xl text-[13px] leading-relaxed text-chu-phu">
        <h2 className="font-semibold text-chu">Cần biết khi đọc</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Phí được sàn chốt vào cuối mỗi kỳ, số đang hiện là ước tính của kỳ này và còn thay đổi. Một ngày được tính bằng cách nhân lên, coi như phí giữ nguyên.</li>
          <li>Mỗi sàn thu theo chu kỳ riêng: Hyperliquid mỗi giờ, các sàn khác 1, 4 hoặc 8 giờ tuỳ đồng.</li>
          <li>Mức lệch lớn chưa phải tiền kiếm được: còn phí giao dịch, trượt giá, rủi ro bị thanh lý một đầu và rủi ro của chính sàn.</li>
        </ul>
        <p className="mt-3">Trình duyệt của bạn lấy số trực tiếp từ từng sàn. Hợp đồng có đòn bẩy rủi ro rất cao; trang này chỉ để tham khảo, không phải khuyến nghị đầu tư.</p>
      </section>
    </div>
  );
}
