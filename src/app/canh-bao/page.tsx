import type { Metadata } from "next";
import { BaoGiaClient } from "@/components/BaoGiaClient";

export const metadata: Metadata = {
  title: "Báo giá cổ phiếu, vàng, tiền số",
  description: "Đặt mức giá cho cổ phiếu, vàng hoặc tiền số, Finlo báo ngay trên trình duyệt khi giá chạm tới. Không cần tài khoản.",
};

export default function TrangCanhBao() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-12">
      <p className="nhan-muc">Công cụ</p>
      <h1 className="mt-2 text-3xl leading-tight font-bold tracking-[-0.03em]">Báo giá</h1>
      <p className="mt-2 text-chu-phu">Đặt mức giá, Finlo báo khi giá chạm tới. Mỗi mức báo một lần.</p>
      <BaoGiaClient />
      <div className="mt-6 space-y-1.5 text-[12px] text-chu-phu">
        <p>
          <b className="text-chu">Finlo phải đang mở thì mới báo được</b>, ở tab nào cũng được. Tắt hẳn trình duyệt hoặc khoá điện thoại lâu thì việc báo dừng lại, và lúc mở lại Finlo sẽ so
          giá ngay. Đừng dùng thay cho lệnh cắt lỗ ở công ty chứng khoán.
        </p>
        <p>Giá so mỗi phút một lần: cổ phiếu trong giờ giao dịch, tiền số cả ngày, vàng mỗi 5 phút. Giá nhích qua mức rồi quay lại giữa hai lần so có thể bị bỏ lỡ.</p>
        <p>Các mức chỉ lưu trong trình duyệt này. Finlo chỉ nhận tên mã để trả giá, không biết mức bạn đặt.</p>
      </div>
    </div>
  );
}
