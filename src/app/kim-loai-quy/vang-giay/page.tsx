import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo, LuoiMo } from "@/components/KhungCho";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { DauTrang, LuoiSo, mauPt, ptVn, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { layBangVang } from "@/lib/mofi";
import { NGUON_DAI_HAN, vangThuc } from "@/lib/vang-dai-han";
import { GDP_THE_GIOI, HINH, KHO, layHopDongComex, OZ_MOI_TAN, so1980, THUOC_DO, tinhTyLe } from "@/lib/vang-giay";
import { viTriGiaThuc } from "@/lib/vang-mo-hinh";

export const metadata: Metadata = {
  title: "Vàng giấy và vàng thật: tỷ lệ 131:1 có đúng không",
  description: "Kiểm chứng tin vàng giấy gấp 131 lần vàng thật: tỷ lệ đo được, giá vàng có bị đè không, các thước đo giá trị của vàng và so với đỉnh, đáy năm 1980 sau lạm phát.",
};

export default function TrangVangGiay() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Vàng giấy"
        tieuDe="Vàng giấy có gấp 131 lần vàng thật?"
        moTa="Một bức hình lan truyền trên mạng nói rằng cứ 1 ounce vàng thật thì có 131 ounce “vàng giấy”, và nếu đổi hết giấy ra vàng thì giá phải là 360.713 USD mỗi ounce. Finlo đối chiếu với số liệu công khai."
      />
      <Suspense
        fallback={
          <>
            <LuoiMo so={4} />
            <BangMo dong={6} />
          </>
        }
      >
        <NoiDung />
      </Suspense>
    </div>
  );
}

// Một ô minh hoạ: mỗi vạch nhỏ là một ounce giấy, thỏi lớn là một ounce vàng thật
function MinhHoa({ nhan, so, phu, sai }: { nhan: string; so: number; phu: string; sai?: boolean }) {
  return (
    <div className="rounded-2xl bg-nen p-4 sm:p-5">
      <p className="text-[13px] text-chu-phu">{nhan}</p>
      <p className={`so mt-1 text-[32px] leading-tight font-bold tracking-[-0.03em] ${sai ? "text-chu-phu line-through decoration-2" : ""}`}>{soVn(so, so < 100 ? 1 : 0)} : 1</p>
      <div className="mt-4 flex min-h-[150px] items-start gap-5" aria-hidden>
        <div className="flex flex-1 flex-wrap gap-1.5">
          {Array.from({ length: Math.round(so) }, (_, i) => (
            <span key={i} className="h-4 w-2 rounded-[3px]" style={{ background: "var(--dung)", opacity: sai ? 0.4 : 1 }} />
          ))}
        </div>
        <span className="h-[120px] w-[54px] shrink-0 rounded-lg" style={{ background: "var(--dung)" }} />
      </div>
      <p className="mt-3 text-[12px] text-chu-phu">{phu}</p>
    </div>
  );
}

async function NoiDung() {
  await connection();
  const [vang, comex] = await Promise.all([layBangVang(), layHopDongComex()]);
  const gia = vang.theGioi.usdOz;
  const t = tinhTyLe(comex);
  const m = so1980();
  const thuc = vangThuc("1971-08");
  const vt = viTriGiaThuc(thuc);
  const lech = (x: number) => (x / gia - 1) * 100;
  const giaGoc = HINH.gia / HINH.tyLe;
  const tongGiaTri = KHO.daKhaiThacTan * OZ_MOI_TAN * HINH.gia;

  // Câu kết luận đi theo giá thật: hai cách chọn CPI cho hai mức đỉnh, giữa hai mức (nới 3%) thì coi là xấp xỉ
  const [thap, cao] = [Math.min(m.dinh, m.dinhTheoNam), Math.max(m.dinh, m.dinhTheoNam)];
  const soDinh = gia > cao * 1.03 ? "cao hơn đỉnh" : gia < thap * 0.97 ? "thấp hơn đỉnh" : "xấp xỉ bằng đỉnh";

  const tyLe = [
    { ten: "Con số trong bức hình", so: HINH.tyLe, giai: "Không tìm thấy cách tính nào được công bố." },
    { ten: "Mọi loại giấy / riêng vàng sẵn sàng giao ở COMEX", so: t.leChuDich, giai: "Cố tình so lệch: lấy giấy của cả thế giới chia cho kho của một sàn." },
    { ten: "Hợp đồng và quyền chọn COMEX / vàng sẵn sàng giao ở COMEX", so: t.comex, giai: "Cách so công bằng hơn: giấy và kho cùng một sàn." },
    { ten: "Riêng hợp đồng tương lai COMEX / vàng sẵn sàng giao ở COMEX", so: t.comexTuongLai, giai: "Như trên nhưng bỏ quyền chọn." },
    { ten: "Mọi loại giấy / kho London và COMEX", so: t.tatCaKho, giai: "Gồm phái sinh OTC, COMEX và cả quỹ ETF vốn có vàng thật đứng sau." },
    { ten: "Mọi loại giấy / toàn bộ vàng đã khai thác", so: t.tatCaDaKhaiThac, giai: "Vàng đã khai thác gồm cả nữ trang, vàng miếng và kho ngân hàng trung ương." },
  ];

  const thuocDo = [
    { ten: "Giá thực trung vị từ 1971 (đã trừ lạm phát)", tu: vt.trungVi, yeu: "Giả định vàng luôn quay về mức cũ. Quỹ ETF và ngân hàng trung ương có thể đã nâng mặt bằng giá.", nhom: "lich-su" as const },
    ...THUOC_DO,
  ];

  const bang80: { ten: string; goc: number; nay: number; phu: string }[] = [
    { ten: "Đỉnh 21/01/1980", goc: 850, nay: m.dinh, phu: "theo CPI tháng 1/1980" },
    { ten: "Đỉnh 21/01/1980", goc: 850, nay: m.dinhTheoNam, phu: "theo CPI trung bình cả năm 1980" },
    { ten: "Trung bình năm 1980", goc: m.trungBinhGoc, nay: m.trungBinh, phu: "" },
    { ten: "Đáy năm 1980 (18/03)", goc: 481.5, nay: m.day, phu: "giá gốc từ nguồn thứ cấp" },
    { ten: "Đáy năm 2001", goc: 255.95, nay: m.day2001, phu: "giá gốc từ nguồn thứ cấp" },
  ];

  return (
    <>
      <LuoiSo
        o={[
          { nhan: "Tỷ lệ trong bức hình", so: "131 : 1", phu: "không có cách tính kèm theo" },
          { nhan: "Tỷ lệ đo được ở COMEX", so: `${soVn(t.comex, 1)} : 1`, phu: `hợp đồng ngày ${comex.ngay}, kho ngày ${KHO.comexNgay}` },
          { nhan: "Giấy so với kho lớn", so: `${soVn(t.tatCaKho, 1)} : 1`, phu: "kho London và COMEX cộng lại" },
          { nhan: "So với đỉnh 1980 sau lạm phát", so: ptVn(lechSo(gia, m.dinh), 1), phu: `giá nay ${soVn(gia)} USD, ${soDinh}` },
        ]}
      />

      <The
        tieuDe="Bức hình nói gì, số liệu nói gì"
        moTa="Mỗi vạch nhỏ là 1 ounce vàng giấy: hợp đồng tương lai và quyền chọn. Thỏi lớn là 1 ounce vàng thật."
        nguon={`CFTC, báo cáo vị thế COMEX ngày ${comex.ngay}${comex.tuDong ? " (Finlo đọc tự động, CFTC ra số mỗi tuần)" : ""}; kho COMEX qua MetalCharts, ${KHO.comexNgay}.`}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <MinhHoa nhan="Bức hình lan truyền" so={HINH.tyLe} phu="Gộp hợp đồng, quyền chọn, hoán đổi, phái sinh và ETF, không nói lấy số ở đâu." sai />
          <MinhHoa nhan="Đo được ở sàn COMEX, New York" so={t.comex} phu={`${soVn(comex.caQuyenChon, 1)} triệu ounce hợp đồng trên ${soVn(KHO.comexSanSang, 1)} triệu ounce vàng sẵn sàng giao.`} />
        </div>
      </The>

      <The
        tieuDe="360.713 USD từ đâu ra"
        moTa={
          <>
            Lấy 360.713 chia 131 được <b className="so text-chu">{soVn(giaGoc, 0)} USD</b>, đúng vùng giá vàng cuối tháng 1/2025. Tác giả nhiều khả năng chỉ lấy giá lúc đó nhân với 131.
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { ten: "Làm lại phép nhân với giá hôm nay", so: `${soVn(gia * HINH.tyLe)} USD`, mo: "Giá vàng đổi thì “giá trị thực” đổi theo. Con số này không cho biết vàng đáng giá bao nhiêu." },
            { ten: "Nếu giá thật sự là 360.713 USD", so: `${soVn(tongGiaTri / GDP_THE_GIOI, 0)} lần GDP`, mo: "Toàn bộ vàng đã khai thác sẽ trị giá gấp chừng đó lần GDP cả thế giới năm 2025." },
            { ten: "Lỗi trong lý lẽ", so: "Quên bên bán", mo: "Hợp đồng nào cũng có người nhận vàng và người nợ đúng số vàng đó. Đòi vàng thật thì bên bán phải giao, không phải tất cả cùng đi mua." },
          ].map((x) => (
            <div key={x.ten} className="rounded-2xl bg-nen p-4">
              <p className="text-[13px] text-chu-phu">{x.ten}</p>
              <p className="so mt-1 text-[22px] leading-tight font-bold">{x.so}</p>
              <p className="mt-1 text-[12px] text-chu-phu">{x.mo}</p>
            </div>
          ))}
        </div>
      </The>

      <The
        tieuDe="Các cách tính tỷ lệ giấy trên vàng thật"
        moTa="Tỷ lệ lớn hay nhỏ tuỳ lấy cái gì chia cho cái gì. Các số có ngày khác nhau nên chỉ đúng về độ lớn."
        nguon={`CFTC (${comex.ngay}); MetalCharts (${KHO.comexNgay}); LBMA, ${soVn(KHO.londonTan)} tấn (${KHO.londonNgay}); BIS, phái sinh OTC ${soVn(KHO.otcTyUsd)} tỷ USD danh nghĩa (${KHO.otcNgay}); Hội đồng Vàng Thế giới: ETF ${soVn(KHO.etfTan)} tấn (${KHO.etfNgay}), đã khai thác ${soVn(KHO.daKhaiThacTan)} tấn (${KHO.daKhaiThacNgay}). Finlo tính.`}
      >
        <div className="divide-y divide-vien/60">
          {tyLe.map((x, i) => (
            <div key={x.ten} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-3 first:pt-0">
              <p className={`leading-snug ${i === 0 ? "text-chu-phu" : "font-semibold"}`}>{x.ten}</p>
              <p className="so text-right text-lg font-bold whitespace-nowrap">{soVn(x.so, x.so < 0.1 ? 2 : x.so < 10 ? 1 : 0)} : 1</p>
              <span className="col-span-2 h-2 rounded-full bg-nen">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(0.6, (x.so / HINH.tyLe) * 100)}%`, background: i === 0 ? "var(--chu-phu)" : "var(--dung)" }} />
              </span>
              <p className="col-span-2 text-[12px] text-chu-phu">{x.giai}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-chu-phu">
          <b className="text-chu">Chỗ còn mờ:</b> không có số liệu công khai về tài khoản vàng không phân bổ, loại tài khoản mà ngân hàng nợ khách một lượng vàng chứ không giữ riêng thỏi nào. Nhiều vàng
          trong kho London cũng thuộc về ngân hàng trung ương và quỹ, không sẵn để giao cho người khác. Tỷ lệ so với phần vàng thật sự sẵn có vì vậy cao hơn, nhưng chưa ai đo được.
        </p>
      </The>

      <The tieuDe="Giá vàng có bị đè không" moTa="Có ba chuyện khác nhau hay bị gộp làm một.">
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              nhan: "Đã chứng minh",
              mau: "text-tang",
              ten: "Ngân hàng thao túng ngắn hạn",
              mo: "JPMorgan trả 920 triệu USD năm 2020 vì đặt lệnh giả rồi huỷ trong kim loại quý và trái phiếu Mỹ. Lệnh giả đẩy giá cả lên lẫn xuống, ví dụ trong hồ sơ chỉ kéo dài vài giây. Barclays bị phạt vì ép giá chuẩn trong một buổi chiều năm 2012.",
            },
            {
              nhan: "Có thật trong lịch sử",
              mau: "text-chu",
              ten: "Nhà nước từng ghìm giá công khai",
              mo: "Từ 1961 tới 1968, tám ngân hàng trung ương cùng bán vàng để giữ giá quanh 35 USD. Liên minh vỡ tháng 3/1968: muốn ghìm giá thì phải liên tục có vàng thật để bán ra.",
            },
            {
              nhan: "Chưa chứng minh",
              mau: "text-chu-phu",
              ten: "Đè giá bí mật nhiều năm",
              mo: "Finlo không tìm thấy cơ quan nào kết luận như vậy, cũng không có ước tính đáng tin nào về mức giá “nếu không bị đè”. Nếu giá giấy thấp giả tạo, vàng thật phải đắt hơn hẳn ở khắp nơi, nhưng Thượng Hải chỉ cao hơn khoảng 0,25% (nguồn thứ cấp).",
            },
          ].map((x) => (
            <div key={x.ten} className="rounded-2xl bg-nen p-4">
              <p className={`text-[12px] font-semibold ${x.mau}`}>{x.nhan}</p>
              <p className="mt-1 leading-snug font-bold">{x.ten}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-chu-phu">{x.mo}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-chu-phu">
          Riêng ở Việt Nam, vàng miếng SJC đắt hơn thế giới nhiều là do nhập khẩu phải theo hạn mức và giấy phép, không phải vì đó là “giá thật” của vàng thế giới.
        </p>
      </The>

      <The
        tieuDe="Vậy vàng đáng giá bao nhiêu"
        moTa={
          <>
            Không có một con số duy nhất. Vàng không trả lãi nên chỉ có thể so với một cái mốc. Cột phải là chênh lệch so với giá hiện tại, <b className="so text-chu">{soVn(gia)} USD</b>.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; CPI và tiền cơ sở: FRED; chi phí khai thác, kịch bản 2027: Hội đồng Vàng Thế giới; tỷ lệ vàng/M2: MeltValue; vàng của Mỹ: Bộ Tài chính Mỹ; mục tiêu ngân hàng: Golden Ark Reserve tổng hợp. Số nhập tay tính tới 12/2026.`}
      >
        <div className="divide-y divide-vien/60">
          {thuocDo.map((x) => {
            const a = lech(x.tu);
            const b = x.den ? lech(x.den) : null;
            return (
              <div key={x.ten} className="grid grid-cols-[1fr_auto] gap-x-4 py-3 first:pt-0">
                <div>
                  <p className="leading-snug font-semibold">{x.ten}</p>
                  <p className="mt-0.5 text-[12px] text-chu-phu">{x.yeu}</p>
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="so font-bold">{x.den ? `${soVn(x.tu)} – ${soVn(x.den)}` : soVn(x.tu)}</p>
                  <p className={`so text-[12px] ${b == null || a * b > 0 ? mauPt(a) : "text-chu-phu"}`}>{b == null ? ptVn(a, 0) : `${ptVn(a, 0)} tới ${ptVn(b, 0)}`}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-chu-phu">
          Mốc lịch sử và chi phí cho kết quả thấp, các con số rất cao chỉ xuất hiện khi người tính tự chọn tỷ lệ bảo chứng. Mức cao nhất trong bảng vẫn chưa bằng một phần mười của 360.713 USD.
        </p>
      </The>

      <The
        tieuDe="Vàng bây giờ là đỉnh hay đáy của năm 1980"
        moTa={
          <>
            Quy về sức mua đô la tháng {thangVn(m.thang)}, giá hiện tại <b className="text-chu">{soDinh}</b> năm 1980 và gấp <b className="so text-chu">{soVn(gia / m.day, 1)} lần</b> đáy năm đó.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; CPI Mỹ: FRED CPIAUCSL. Đường biểu đồ là trung bình tháng nên thấp hơn đỉnh trong ngày.`}
      >
        <BieuDoVangLs duong={[{ ten: "Giá vàng sau lạm phát", diem: thuc, kieu: "vung", mau: "--dung" }]} vach={{ gia: Math.round(m.dinh), ten: "Đỉnh ngày 21/01/1980" }} cao={340} />
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Mốc</th>
                <th className="py-2 pl-3 text-right font-medium">Giá lúc đó</th>
                <th className="py-2 pl-3 text-right font-medium">Ra USD nay</th>
                <th className="py-2 pl-3 text-right font-medium">Giá nay gấp</th>
              </tr>
            </thead>
            <tbody>
              {bang80.map((x) => (
                <tr key={x.ten + x.phu} className="border-b border-vien/60">
                  <td className="py-2">
                    <span className="font-semibold">{x.ten}</span>
                    {x.phu && <span className="block text-[12px] text-chu-phu">{x.phu}</span>}
                  </td>
                  <td className="so py-2 pl-3 whitespace-nowrap text-right">{soVn(x.goc, 0)}</td>
                  <td className="so py-2 pl-3 whitespace-nowrap text-right font-semibold">{soVn(x.nay)}</td>
                  <td className="so py-2 pl-3 whitespace-nowrap text-right">{soVn(gia / x.nay, 2)} lần</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The tieuDe="Điều đáng để ý hơn tỷ lệ">
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-chu-phu">
          <li>Câu hỏi hữu ích là ai đang nợ mình vàng và họ có giao được không. Vàng cầm tay, chứng chỉ quỹ và tài khoản vàng có thể cùng giá trong ngày thường, nhưng rủi ro khác nhau khi thị trường căng thẳng.</li>
          <li>Người mua đúng đỉnh tháng 1/1980 phải chờ tới năm 2025 giá mới lần đầu vượt lại đỉnh cũ sau lạm phát.</li>
          <li>Hợp đồng COMEX, giá vàng và lạm phát trên trang này tự cập nhật. Số về kho vàng, phái sinh OTC và các mức dự báo được nhập tay, có ghi ngày.</li>
          <li>Thông tin để tham khảo, không phải khuyến nghị mua bán.</li>
        </ul>
      </The>
    </>
  );
}

const lechSo = (a: number, b: number) => (a / b - 1) * 100;
