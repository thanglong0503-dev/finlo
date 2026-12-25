import type { Metadata } from "next";
import { Suspense } from "react";
import { KhoiMo } from "@/components/KhungCho";
import { ThuChienLuoc, type CaiDatThu } from "@/components/ThuChienLuoc";
import { QUY_TAC } from "@/lib/thu-chien-luoc";

export const metadata: Metadata = {
  title: "Thử chiến lược",
  description: "Chạy lại một quy tắc mua bán trên giá quá khứ của từng cổ phiếu: lãi lỗ bao nhiêu, có lúc sụt bao sâu, so với mua rồi giữ và VN-Index.",
};

export default function TrangThuChienLuoc({ searchParams }: PageProps<"/thu-chien-luoc">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="nhan-muc">Chứng khoán</p>
      <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-[-0.035em] sm:text-[40px]">Thử chiến lược</h1>
      <p className="mt-2 max-w-3xl text-chu-phu">Nếu mấy năm qua cứ làm đúng một quy tắc mua bán thì giờ còn bao nhiêu tiền? Chọn mã và quy tắc để xem.</p>
      <div className="mt-6">
        <Suspense fallback={<KhoiMo className="h-[560px] rounded-3xl" />}>
          <NoiDung searchParams={searchParams} />
        </Suspense>
      </div>
      <section className="mt-6 max-w-3xl text-[13px] leading-relaxed text-chu-phu">
        <h2 className="font-semibold text-chu">Cách tính</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Quy tắc xét theo giá đóng cửa, mua bán ở giá mở cửa phiên sau. Mỗi lần mua dùng hết số tiền đang có, theo lô 100 cổ phiếu.</li>
          <li>Đã trừ phí 0,15% mỗi chiều, thuế bán 0,1% và 0,1% trượt giá. Mua xong hai phiên sau mới được bán (T+2). Phiên trắng bên bán hoặc trắng bên mua thì không khớp.</li>
          <li>Giá đã điều chỉnh, coi như cổ tức được mua thêm cổ phiếu. Tiền mặt lúc chờ không tính lãi.</li>
          <li>Giá trước ngày 4/5/2023 được nhân lại cho liền mạch ở những mã bị lệch, sai số thường dưới 1%.</li>
          <li>Mã đã huỷ niêm yết không có trong danh sách, nên thử trên các mã còn lại thường cho kết quả đẹp hơn thực tế.</li>
        </ul>
        <p className="mt-3">Kết quả quá khứ không bảo đảm cho tương lai. Đây là công cụ tham khảo, không phải khuyến nghị mua bán. Dữ liệu giá từ Mofi.</p>
      </section>
    </div>
  );
}

async function NoiDung({ searchParams }: { searchParams: PageProps<"/thu-chien-luoc">["searchParams"] }) {
  const t = await searchParams;
  const lay = (k: string) => (Array.isArray(t[k]) ? t[k][0] : t[k]) ?? "";
  const qt = QUY_TAC.find((q) => q.khoa === lay("qt")) ?? QUY_TAC[1];
  const chon = (k: string, i: number) => (qt.thamSo[i]?.chon.includes(Number(lay(k))) ? Number(lay(k)) : qt.macDinh[i]);
  const trong = (k: string, ds: number[], macDinh: number) => (lay(k) !== "" && ds.includes(Number(lay(k))) ? Number(lay(k)) : macDinh);
  let [a, b] = [chon("a", 0), chon("b", 1)];
  if (qt.khoa === "ma-cat" && a >= b) [a, b] = qt.macDinh;
  const ma = lay("ma").toUpperCase();
  const dau: CaiDatThu = { ma: /^[A-Z0-9]{3}$/.test(ma) ? ma : "FPT", quyTac: qt.khoa, a, b, nam: trong("nam", [0, 3, 5, 10], 5), catLo: trong("cl", [0, 5, 7, 10, 15, 20], 0) };
  return <ThuChienLuoc dau={dau} />;
}
