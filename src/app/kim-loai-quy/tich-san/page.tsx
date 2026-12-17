import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo } from "@/components/KhungCho";
import { DauTrang, mauPt, ptVn, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { TichSanVang } from "@/components/vang/TichSanVang";
import { layViMo } from "@/lib/mofi";
import { dotSutGiam, duLieuTichSan, loiNhuanCuon, NGUON_DAI_HAN } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "Tích sản vàng: mua đều mỗi tháng lời lỗ ra sao",
  description: "Công cụ mô phỏng tích luỹ vàng hằng tháng bằng đồng hoặc USD từ 1971, lợi nhuận theo thời gian nắm giữ và các đợt sụt giảm sâu nhất của vàng.",
};

export default function TrangTichSanVang() {
  const cuon = [1, 3, 5, 10, 15, 20].map((n) => loiNhuanCuon(n));
  const sut = dotSutGiam(6);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Tích sản"
        tieuDe="Tích sản vàng: mua đều mỗi tháng"
        moTa="Tích sản là mua đều một số tiền cố định mỗi tháng, không đoán đỉnh đáy. Chọn số tiền và năm bắt đầu để xem nếu đã tích vàng từ năm đó thì bây giờ có bao nhiêu, theo giá vàng thế giới thật từng tháng."
      />

      <The tieuDe="Công cụ mô phỏng" nguon={`${NGUON_DAI_HAN.gia}; tỷ giá bình quân năm: World Bank qua Mofi.`}>
        <Suspense fallback={<BangMo dong={4} />}>
          <CongCu />
        </Suspense>
      </The>

      <The
        tieuDe="Giữ vàng bao lâu thì ít rủi ro lỗ"
        moTa="Xét mọi thời điểm mua từ 8/1971 (khi giá vàng thả nổi), tính lợi nhuận kép mỗi năm (theo USD) nếu giữ đúng số năm ở cột đầu. Giữ càng lâu, khả năng lỗ càng giảm nhưng không bằng 0: người mua đỉnh 1980 giữ 20 năm vẫn lỗ."
        nguon={NGUON_DAI_HAN.gia}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Thời gian giữ</th>
                <th className="py-2 text-right font-medium">Tệ nhất / năm</th>
                <th className="py-2 text-right font-medium">Trung vị / năm</th>
                <th className="py-2 text-right font-medium">Tốt nhất / năm</th>
                <th className="py-2 text-right font-medium">Tỷ lệ lần bị lỗ</th>
              </tr>
            </thead>
            <tbody>
              {cuon.map((c) => (
                <tr key={c.nam} className="border-b border-vien/60">
                  <td className="py-2 font-semibold">
                    {c.nam} năm <span className="font-normal text-chu-phu">({soVn(c.soLan)} lần mua)</span>
                  </td>
                  <td className={`so py-2 text-right ${mauPt(c.thapNhat)}`}>{ptVn(c.thapNhat)}</td>
                  <td className={`so py-2 text-right font-semibold ${mauPt(c.trungVi)}`}>{ptVn(c.trungVi)}</td>
                  <td className={`so py-2 text-right ${mauPt(c.caoNhat)}`}>{ptVn(c.caoNhat)}</td>
                  <td className="py-2 text-right">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-1.5 w-20 rounded-full bg-nen">
                        <span className="block h-full rounded-full bg-giam" style={{ width: `${c.tyLeLo}%` }} />
                      </span>
                      <span className="so w-12">{soVn(c.tyLeLo, 0)}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The
        tieuDe="Những lần vàng giảm sâu nhất"
        moTa="Tính từ đỉnh trung bình tháng tới đáy, và bao lâu sau giá mới vượt lại đỉnh cũ. Đây là điều người tích sản vàng cần chuẩn bị tinh thần."
        nguon={NGUON_DAI_HAN.gia}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Đỉnh</th>
                <th className="py-2 text-left font-medium">Đáy</th>
                <th className="py-2 text-right font-medium">Mức giảm</th>
                <th className="py-2 text-right font-medium">Vượt lại đỉnh</th>
                <th className="py-2 text-right font-medium">Mất bao lâu</th>
              </tr>
            </thead>
            <tbody>
              {sut.map((d) => (
                <tr key={d.dinh} className="border-b border-vien/60">
                  <td className="so py-2">
                    {thangVn(d.dinh)} <span className="text-chu-phu">· {soVn(d.giaDinh)}</span>
                  </td>
                  <td className="so py-2">
                    {thangVn(d.day)} <span className="text-chu-phu">· {soVn(d.giaDay)}</span>
                  </td>
                  <td className="so py-2 text-right font-semibold text-giam">{ptVn(d.sut, 0)}</td>
                  <td className="so py-2 text-right">{d.hoiPhuc ? thangVn(d.hoiPhuc) : "chưa"}</td>
                  <td className="so py-2 text-right text-chu-phu">{d.soThang != null ? `${soVn(d.soThang / 12, 1)} năm` : "đang diễn ra"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The tieuDe="Nguyên tắc tích sản vàng">
        <ul className="list-disc space-y-2 pl-5 text-chu-phu marker:text-nhan">
          <li>
            <b className="text-chu">Vàng là tài sản giữ giá, không phải tài sản sinh lời.</b> Vàng không trả lãi hay cổ tức; lời lỗ chỉ đến từ giá. Nhiều nhà quản lý
            quỹ đề xuất để vàng chiếm khoảng 5 – 15% tài sản.
          </li>
          <li>
            <b className="text-chu">Chênh lệch mua – bán là chi phí lớn nhất.</b> Mua bán liên tục làm mất 1 – 3% mỗi lần ở vàng nhẫn, có lúc trên 5% ở vàng miếng.
            Tích sản nên giữ nhiều năm.
          </li>
          <li>
            <b className="text-chu">Chênh lệch với thế giới có thể biến mất.</b> Mua vàng miếng khi đang đắt hơn thế giới 15 – 20 triệu đồng/lượng là chịu thêm rủi ro
            chính sách. Xem trang Vàng ở Việt Nam.
          </li>
          <li>
            <b className="text-chu">Cất giữ an toàn, mua nơi uy tín, giữ hoá đơn.</b> Vàng nhẫn tròn trơn 9999 dễ bán lại, chênh lệch thấp hơn vàng trang sức.
          </li>
        </ul>
        <p className="mt-4 text-[12px] text-chu-phu">Số liệu quá khứ không bảo đảm kết quả tương lai. Đây là công cụ tham khảo, không phải khuyến nghị đầu tư.</p>
      </The>
    </div>
  );
}

async function CongCu() {
  await connection();
  const ty = await layViMo("tt-ty-gia-usd");
  const tyGia: Record<string, number> = {};
  (ty?.ky ?? []).forEach((k, i) => {
    const v = ty!.gt[i];
    if (v != null) tyGia[k.slice(0, 4)] = v;
  });
  const { thang, vang } = duLieuTichSan();
  return <TichSanVang thang={thang} vang={vang} tyGia={tyGia} />;
}
