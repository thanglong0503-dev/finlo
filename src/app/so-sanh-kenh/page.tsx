import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { KhoiMo } from "@/components/KhungCho";
import { SoSanhKenh } from "@/components/SoSanhKenh";
import { DauTrang, The } from "@/components/vang/KhoiVang";
import { layKenhThang } from "@/lib/kenh-dau-tu";
import { NGUON_DAI_HAN } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "So sánh kênh đầu tư: vàng, VN-Index, tiết kiệm, USD, Bitcoin",
  description: "Cùng một số tiền bỏ vào vàng, chứng khoán, tiết kiệm, USD hay Bitcoin từ năm bạn chọn thì nay còn bao nhiêu, có thắng lạm phát không.",
};

export default function TrangSoSanhKenh() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <DauTrang nhan="Công cụ" tieuDe="Tiền để đâu thì hơn?" moTa="Cùng một số tiền, bỏ vào vàng, chứng khoán, tiết kiệm, USD hay Bitcoin từ năm bạn chọn, đến nay còn bao nhiêu và có thắng nổi giá cả không." />
      <Suspense fallback={<KhoiMo className="mt-6 h-[1150px] sm:h-[960px]" />}>
        <NoiDung />
      </Suspense>
      <KichBanVang />
      <p className="mt-6 text-[12px] text-chu-phu">Kết quả quá khứ không nói trước tương lai. Thông tin để tham khảo, không phải khuyến nghị đầu tư.</p>
    </div>
  );
}

async function NoiDung() {
  await connection();
  const d = await layKenhThang().catch(() => null);
  if (!d) return <p className="mt-6 rounded-2xl border border-vien p-6 text-chu-phu">Chưa lấy được số liệu, bạn thử lại sau ít phút.</p>;
  return (
    <>
      <SoSanhKenh d={d} />
      <The tieuDe="Số này tính thế nào" nguon={`vàng: ${NGUON_DAI_HAN.gia}; VN-Index: Mofi; tỷ giá, lãi huy động, lạm phát: Ngân hàng Thế giới và Vietcombank qua Mofi; Bitcoin: Binance.`}>
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] text-chu-phu">
          <li>Vàng tính theo giá thế giới. Mua vàng miếng trong nước còn chịu chênh lệch mua bán và phần đắt hơn thế giới, nên lời thật thường thấp hơn.</li>
          <li>VN-Index chưa cộng cổ tức nên người giữ cổ phiếu thật được nhỉnh hơn. Từng cổ phiếu có thể khác xa chỉ số.</li>
          <li>
            Lãi huy động bình quân của nguồn chỉ có tới năm {d.namLaiCuoi}, các năm sau dùng mức bạn nhập ở trên. Lạm phát có tới {d.namLpCuoi}, sau đó dùng lại mức của năm cuối.
          </li>
          <li>Vàng và VN-Index lấy giá bình quân tháng; Bitcoin lấy giá cuối tháng. Chưa trừ thuế, phí giao dịch và phí giữ hộ.</li>
        </ul>
      </The>
    </>
  );
}

// Kết quả mô phỏng lập ngày 21/12/2026: mỗi kịch bản 3.000 đường giá ghép từ các đoạn 12 tháng có thật của giá vàng 1980–2026.
const GIA_LUC_LAP = 3657;
const KICH_BAN = [
  { ten: "AI phát triển tốt, kinh tế bùng nổ", kn: 25, thap: 1990, giua: 2927, cao: 4384, vi: "Năng suất tăng, lạm phát dịu, lãi suất thực cao. Vàng thường yếu trong giai đoạn như vậy." },
  { ten: "AI tiến đều, không có biến cố lớn", kn: 40, thap: 2813, giua: 4587, cao: 7221, vi: "Vàng đi theo nhịp lịch sử từ 1980." },
  { ten: "Bong bóng AI vỡ, suy thoái", kn: 20, thap: 3266, giua: 4995, cao: 7851, vi: "Lãi suất giảm, người ta tìm nơi trú ẩn, như 2000–2003 và 2008–2009." },
  { ten: "Tấn công mạng lớn vào tài chính, sau đó khắc phục được", kn: 12, thap: 3014, giua: 4854, cao: 7875, vi: "Giá bật lên khi có chuyện rồi trả lại một phần. Những ngày đầu vẫn có thể rơi vì người ta bán vàng lấy tiền mặt." },
  { ten: "Vàng giấy mất niềm tin", kn: 3, thap: 3442, giua: 5551, cao: 8965, vi: "Một phần người giữ vàng giấy đòi vàng thật. Hiếm, chưa từng xảy ra ở quy mô lớn." },
];
const TOI_DA = 9000;
const usd = (x: number) => x.toLocaleString("vi-VN");

function KichBanVang() {
  const vt = (x: number) => `${(x / TOI_DA) * 100}%`;
  return (
    <The
      tieuDe="AI và giá vàng: năm kịch bản đến cuối 2031"
      moTa={
        <>
          Giá vàng thế giới sau 5 năm theo mô phỏng lập ngày 21/12/2026, khi giá là {usd(GIA_LUC_LAP)} USD/oz. Thanh là vùng chứa 80% kết quả, vạch đậm là mức giữa, vạch đứt là giá lúc lập.
        </>
      }
      nguon="mô phỏng của Finlo trên giá vàng tháng 1980–11/2026 của Ngân hàng Thế giới."
    >
      <ul className="space-y-5">
        {KICH_BAN.map((k) => (
          <li key={k.ten}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="font-semibold">{k.ten}</p>
              <p className="so text-[13px] text-chu-phu">khả năng ước lượng {k.kn}%</p>
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-nen" role="img" aria-label={`Từ ${usd(k.thap)} đến ${usd(k.cao)}, mức giữa ${usd(k.giua)} USD/oz`}>
              <span className="absolute inset-y-0 rounded-full bg-dung/50" style={{ left: vt(k.thap), width: vt(k.cao - k.thap) }} />
              <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-chu" style={{ left: vt(k.giua) }} />
              <span className="absolute -inset-y-1 border-l border-dashed border-chu-phu" style={{ left: vt(GIA_LUC_LAP) }} />
            </div>
            <p className="so mt-1.5 text-[13px]">
              {usd(k.thap)} – {usd(k.cao)} USD/oz, giữa <b>{usd(k.giua)}</b>
            </p>
            <p className="mt-0.5 text-[13px] text-chu-phu">{k.vi}</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[13px] text-chu-phu">
        <b className="text-chu">Đọc thế nào cho đúng:</b> cột khả năng và độ mạnh của mỗi biến cố là phán đoán, không có dữ liệu nào chứng minh. Gộp cả năm kịch bản, mức giữa khoảng 4.250 USD nhưng vùng 80%
        trải từ khoảng 2.500 đến 7.100, nghĩa là giá thấp hơn hôm nay vẫn hoàn toàn có thể. Xem thêm{" "}
        <Link href="/kim-loai-quy/xac-suat" className="text-nhan hover:underline">
          xác suất lời lỗ của vàng theo lịch sử
        </Link>
        .
      </p>
    </The>
  );
}
