import type { Metadata } from "next";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { DauTrang, LuoiSo, ptVn, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { NGUON_DAI_HAN, vangThuc } from "@/lib/vang-dai-han";
import { giaHopLy, MO_HINH_DEN, MO_HINH_TU, viTriGiaThuc } from "@/lib/vang-mo-hinh";

export const metadata: Metadata = {
  title: "Giá vàng hợp lý theo mô hình vĩ mô: vàng đang đắt hay rẻ",
  description: "Mô hình định giá vàng theo lợi suất thực 10 năm, chỉ số USD và lạm phát Mỹ, so với giá thật; giá vàng sau lạm phát so với lịch sử từ 1971.",
};

export default function TrangGiaHopLy() {
  const moi = giaHopLy("9999-12");
  const cu = giaHopLy(MO_HINH_DEN);
  const thuc = vangThuc("1971-08");
  const vt = viTriGiaThuc(thuc);
  const danhGia = (lech: number, sigma: number) => {
    const s = Math.log(1 + lech / 100) / sigma;
    if (s > 2) return "đắt hơn hẳn mô hình";
    if (s > 1) return "đắt hơn mô hình";
    if (s < -2) return "rẻ hơn hẳn mô hình";
    if (s < -1) return "rẻ hơn mô hình";
    return "quanh mức hợp lý";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Giá hợp lý"
        tieuDe="Vàng đang đắt hay rẻ so với vĩ mô"
        moTa="Giá vàng lâu dài chịu ảnh hưởng của ba thứ: lợi suất thực (chi phí cơ hội của việc giữ vàng), sức mạnh đồng USD và mặt bằng giá cả. Finlo dựng mô hình từ ba yếu tố này để xem giá vàng hiện tại lệch bao nhiêu so với mức mà vĩ mô giải thích được."
      />
      <LuoiSo
        o={[
          { nhan: `Giá thật ${thangVn(moi.cuoi.thang)}`, so: `${soVn(moi.cuoi.thuc)} USD`, phu: "trung bình tháng, mỗi ounce" },
          { nhan: "Giá hợp lý theo mô hình", so: `${soVn(moi.cuoi.hopLy)} USD`, phu: `vùng thường gặp ${soVn(moi.duoi.at(-1)!.value)} – ${soVn(moi.tren.at(-1)!.value)}` },
          { nhan: "Giá thật so với mô hình", so: ptVn(moi.cuoi.lech, 0), phu: danhGia(moi.cuoi.lech, moi.sigma), mau: moi.cuoi.lech > 0 ? "text-tang" : "text-giam" },
          { nhan: "Giá sau lạm phát", so: `cao hơn ${soVn(vt.phanViHienTai, 0)}%`, phu: "số tháng trong lịch sử từ 1971" },
        ]}
      />

      <The
        tieuDe="Giá thật và giá hợp lý theo mô hình"
        moTa={
          <>
            USD/ounce, thang logarit. Mô hình học trên {moi.soThangHoc} tháng từ {thangVn(MO_HINH_TU)} tới nay, giải thích được{" "}
            <b className="so text-chu">{soVn(moi.r2 * 100, 0)}%</b> biến động của giá vàng. Vùng giữa hai đường đứt là mức lệch thường gặp (khoảng 2/3 số tháng nằm
            trong vùng này).
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; ${NGUON_DAI_HAN.viMo}. Finlo tính bằng hồi quy tuyến tính trên logarit giá.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Giá thật", diem: moi.thuc, mau: "--dung" },
            { ten: "Giá hợp lý", diem: moi.hopLy, mau: "--chu" },
            { ten: "Cận trên", diem: moi.tren, mau: "--chu-phu", dut: true },
            { ten: "Cận dưới", diem: moi.duoi, mau: "--chu-phu", dut: true },
          ]}
          log
          cao={400}
        />
      </The>

      <The
        tieuDe="Vàng lệch khỏi mô hình bao nhiêu phần trăm"
        moTa="Cột dương: giá thật cao hơn mức vĩ mô giải thích được. Những lúc lệch lên rất cao (2011, 2026) thường do sợ hãi, chiến tranh hoặc ngân hàng trung ương mua mạnh, và về sau giá thường điều chỉnh."
        nguon={`${NGUON_DAI_HAN.gia}; ${NGUON_DAI_HAN.viMo}.`}
      >
        <BieuDoVangLs duong={[{ ten: "Lệch so với mô hình (%)", diem: moi.lech, kieu: "cot" }]} kieuSo="%" cao={260} />
      </The>

      <The tieuDe="Mỗi yếu tố tác động bao nhiêu" moTa="Theo mô hình, khi một yếu tố thay đổi và hai yếu tố còn lại đứng yên, giá vàng hợp lý thay đổi như sau.">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { ten: "Lợi suất thực 10 năm tăng 1 điểm %", so: moi.nhay.loiSuat, mo: "Trái phiếu trả lãi thật cao hơn thì giữ vàng (không lãi) kém hấp dẫn hơn." },
            { ten: "Chỉ số USD tăng 10%", so: moi.nhay.usd, mo: "USD mạnh làm vàng đắt hơn với người mua bằng tiền khác, nhu cầu giảm." },
            { ten: "Giá cả ở Mỹ tăng 10%", so: moi.nhay.cpi, mo: "Vàng giữ sức mua, nên đi lên cùng mặt bằng giá về dài hạn." },
          ].map((x) => (
            <div key={x.ten} className="rounded-2xl bg-nen p-4">
              <p className="text-[13px] text-chu-phu">{x.ten}</p>
              <p className={`so mt-1 text-[22px] font-bold ${x.so > 0 ? "text-tang" : "text-giam"}`}>{ptVn(x.so, 0)}</p>
              <p className="mt-1 text-[12px] text-chu-phu">{x.mo}</p>
            </div>
          ))}
        </div>
      </The>

      <The
        tieuDe="Khi quy luật cũ gãy: mô hình học tới 2021"
        moTa={
          <>
            Nếu chỉ học dữ liệu {thangVn(MO_HINH_TU)} – {thangVn(MO_HINH_DEN)} (trước khi ngân hàng trung ương mua vàng kỷ lục), mô hình nói giá hợp lý bây giờ chỉ khoảng{" "}
            <b className="so text-chu">{soVn(cu.cuoi.hopLy)} USD</b>, tức giá thật cao hơn <b className="so text-chu">{ptVn(cu.cuoi.lech, 0)}</b>. Lợi suất thực Mỹ
            tăng mạnh từ 2022 lẽ ra kéo vàng xuống, nhưng vàng lại tăng. Khoảng cách này là phần mà vĩ mô kiểu cũ không giải thích được: ngân hàng trung ương mua hơn
            1.000 tấn mỗi năm, các nước muốn bớt phụ thuộc vào USD sau khi dự trữ của Nga bị phong toả, và nhu cầu trú ẩn vì chiến tranh.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; ${NGUON_DAI_HAN.viMo}.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Giá thật", diem: cu.thuc, mau: "--dung" },
            { ten: "Mô hình học tới 2021", diem: cu.hopLy, mau: "--chu" },
          ]}
          log
          cao={320}
        />
      </The>

      <The
        tieuDe="Cách nhìn thứ hai: giá vàng sau lạm phát"
        moTa={
          <>
            Giá vàng quy về sức mua của đồng USD tháng gần nhất. Giá hiện tại <b className="so text-chu">{soVn(vt.cuoi)} USD</b> cao hơn{" "}
            <b className="so text-chu">{soVn(vt.phanViHienTai, 0)}%</b> số tháng từ 1971. Một nửa thời gian, giá thực nằm dưới {soVn(vt.trungVi)} USD. Giá thực cao
            không có nghĩa là sắp giảm ngay, nhưng những lần vàng ở vùng này trước đây (1980, 2011) đều kéo theo nhiều năm đi ngang hoặc giảm.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; CPI: FRED CPIAUCSL.`}
      >
        <BieuDoVangLs duong={[{ ten: "Giá vàng sau lạm phát", diem: thuc, kieu: "vung", mau: "--dung" }]} vach={{ gia: Math.round(vt.trungVi), ten: "Trung vị" }} log cao={320} />
      </The>

      <The tieuDe="Giới hạn của mô hình">
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-chu-phu">
          <li>Mô hình chỉ có ba yếu tố vĩ mô của Mỹ. Nhu cầu của ngân hàng trung ương, Trung Quốc, Ấn Độ và yếu tố địa chính trị không có trong đó.</li>
          <li>Dữ liệu lợi suất thực có từ 2003 và chỉ số USD rộng có từ 2006, nên mô hình chỉ học được khoảng 20 năm.</li>
          <li>Đây là công cụ để hiểu vàng đang được định giá theo câu chuyện nào, không phải tín hiệu mua bán.</li>
        </ul>
      </The>
    </div>
  );
}
