import type { Metadata } from "next";
import Link from "next/link";
import { GiaoDichThu } from "@/components/GiaoDichThu";

export const metadata: Metadata = {
  title: "Giao dịch thử bằng tiền ảo",
  description: "Tập mua bán Bitcoin, Ethereum với 10.000 USDT ảo theo giá thật: đòn bẩy, cắt lỗ, chốt lời, thanh lý. Không cần tài khoản, không mất tiền.",
};

export default function TrangGiaoDichThu() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/tai-san-so" className="text-[13px] text-chu-phu hover:text-chu">
        ← Tài sản số
      </Link>
      <h1 className="mt-2 text-[32px] leading-[1.2] font-bold tracking-[-0.035em] sm:text-[40px]">Giao dịch thử</h1>
      <p className="mt-1 max-w-3xl text-chu-phu">Tập mua bán bằng tiền ảo theo giá thật của Binance. Không cần đăng ký, không nối với sàn nào, không mất tiền.</p>
      <GiaoDichThu />
      <section className="mt-8 max-w-3xl text-[13px] leading-relaxed text-chu-phu">
        <h2 className="font-semibold text-chu">Cách tính</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Giá giao ngay USDT trên Binance, xét mỗi giây. Phí 0,05% cho lệnh khớp ngay, 0,02% cho lệnh chờ giá và chốt lời.</li>
          <li>Mỗi vị thế có ký quỹ riêng: lỗ gần hết ký quỹ thì bị thanh lý và mất trọn khoản đó, không ảnh hưởng vị thế khác.</li>
          <li>Đóng trang rồi quay lại, Finlo dò lại giá quãng vắng mặt để khớp bù cắt lỗ, chốt lời, thanh lý. Khi không rõ giá chạm mức nào trước thì tính mức xấu hơn.</li>
          <li>Chưa tính phí funding và trượt giá, nên kết quả ngoài đời thường kém hơn một chút.</li>
          <li>Mọi thứ lưu trong trình duyệt này. Xoá dữ liệu trình duyệt hoặc đổi máy là mất.</li>
        </ul>
        <p className="mt-3">Lãi bằng tiền ảo không bảo đảm lãi bằng tiền thật. Giao dịch có đòn bẩy rủi ro rất cao; trang này để tập, không phải khuyến nghị đầu tư.</p>
      </section>
    </div>
  );
}
