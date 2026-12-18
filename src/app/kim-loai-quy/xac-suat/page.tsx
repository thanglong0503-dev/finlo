import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo } from "@/components/KhungCho";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { CotNgang, DauTrang, LuoiSo, mauPt, ptVn, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { layViMo } from "@/lib/mofi";
import { chuoi, NGUON_DAI_HAN, THANG } from "@/lib/vang-dai-han";
import { boDieuKien, loiNhuanToi, nonXacSuat, phanBo, thongKe, type MaDieuKien } from "@/lib/vang-mo-hinh";
import { vangVndThang } from "@/lib/vang-vnd";

export const metadata: Metadata = {
  title: "Mua vàng hôm nay, sau 1, 3, 5 năm lời lỗ ra sao: xác suất theo lịch sử",
  description: "Nón xác suất giá vàng 5 năm tới, khả năng lỗ theo thời gian nắm giữ và theo tình thế lúc mua (đỉnh mới, tăng nóng, sau giảm sâu), tính từ giá vàng thật từ 1971.",
};

const TU = "1971-08"; // vàng thả nổi
const KY_HAN = [6, 12, 24, 36, 60, 120];
const tenKy = (h: number) => (h < 12 ? `${h} tháng` : `${h / 12} năm`);

export default function TrangXacSuat() {
  const v = chuoi("vang", TU).map((d) => d.value);
  const thang = THANG.slice(THANG.indexOf(TU));
  const dk = boDieuKien(v);
  const maNay = (["dinhMoi", "tangNong", "giamSau"] as MaDieuKien[]).find((m) => dk[m].dung(v.length - 1)) ?? "binhThuong";
  const bang = KY_HAN.map((h) => thongKe(v, h));
  const non = nonXacSuat(v, thang, 60);
  const lichSu = chuoi("vang", `${Number(thang.at(-1)!.slice(0, 4)) - 8}-01`);
  const phan12 = phanBo(loiNhuanToi(v, 12));
  const dinh = Math.max(...v);
  const cachDinh = (v.at(-1)! / dinh - 1) * 100;
  const tk = (h: number) => bang.find((b) => b.h === h)!;
  const cuoiNon = (k: keyof typeof non) => non[k].at(-1)!.value;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Xác suất"
        tieuDe="Mua vàng hôm nay, vài năm nữa sẽ ra sao"
        moTa={`Không ai biết trước giá vàng, nhưng lịch sử cho biết các khả năng. Trang này xét mọi tháng mua vàng từ 8/1971 tới nay (${v.length} tháng) và xem người mua tháng đó sau 1, 3, 5 năm lời lỗ bao nhiêu.`}
      />
      <LuoiSo
        o={[
          { nhan: "Giữ 1 năm: khả năng lỗ", so: `${soVn(tk(12).tyLeLo, 0)}%`, phu: `trung vị ${ptVn(tk(12).p50, 0)}` },
          { nhan: "Giữ 3 năm: khả năng lỗ", so: `${soVn(tk(36).tyLeLo, 0)}%`, phu: `trung vị ${ptVn(tk(36).p50, 0)}` },
          { nhan: "Giữ 5 năm: khả năng lỗ", so: `${soVn(tk(60).tyLeLo, 0)}%`, phu: `trung vị ${ptVn(tk(60).p50, 0)}` },
          { nhan: "Tình thế bây giờ", so: dk[maNay].ten, phu: `giá ${thangVn(thang.at(-1)!)} cách đỉnh ${ptVn(cachDinh, 0)}` },
        ]}
      />

      <The
        tieuDe="Nón xác suất: giá vàng 5 năm tới theo lịch sử"
        moTa={
          <>
            USD/ounce. Từ giá trung bình tháng {thangVn(thang.at(-1)!)}, các đường cho biết giá sẽ ở đâu nếu lặp lại lời lỗ của quá khứ. Cứ 10 lần thì khoảng 8 lần
            giá nằm giữa hai đường ngoài cùng. Sau 5 năm: trường hợp xấu (10% tệ nhất) khoảng <b className="so text-chu">{soVn(cuoiNon("p10"))}</b>, trung vị{" "}
            <b className="so text-chu">{soVn(cuoiNon("p50"))}</b>, trường hợp tốt (10% tốt nhất) khoảng <b className="so text-chu">{soVn(cuoiNon("p90"))}</b>.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}. Finlo tính.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Giá đã qua", diem: lichSu, kieu: "vung", mau: "--dung" },
            { ten: "Tốt (90%)", diem: non.p90, mau: "--tang", dut: true },
            { ten: "Khá tốt (75%)", diem: non.p75, mau: "--san-gia", dut: true },
            { ten: "Trung vị", diem: non.p50, mau: "--chu" },
            { ten: "Khá xấu (25%)", diem: non.p25, mau: "--tran", dut: true },
            { ten: "Xấu (10%)", diem: non.p10, mau: "--giam", dut: true },
          ]}
          log
          cao={400}
        />
      </The>

      <The
        tieuDe="Giữ càng lâu, khả năng lỗ càng giảm"
        moTa="Theo USD. Cột xấu là mức lời lỗ mà 10% trường hợp tệ hơn; cột tốt là mức mà chỉ 10% trường hợp tốt hơn."
        nguon={NGUON_DAI_HAN.gia}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Giữ</th>
                <th className="py-2 text-right font-medium">Số lần xét</th>
                <th className="py-2 text-right font-medium">Khả năng lỗ</th>
                <th className="py-2 text-right font-medium">Xấu (10%)</th>
                <th className="py-2 text-right font-medium">Trung vị</th>
                <th className="py-2 text-right font-medium">Tốt (90%)</th>
              </tr>
            </thead>
            <tbody>
              {bang.map((b) => (
                <tr key={b.h} className="border-b border-vien/60">
                  <td className="py-2 font-semibold">{tenKy(b.h)}</td>
                  <td className="so py-2 text-right text-chu-phu">{soVn(b.soLan)}</td>
                  <td className="so py-2 text-right font-semibold">{soVn(b.tyLeLo, 0)}%</td>
                  <td className={`so py-2 text-right ${mauPt(b.p10)}`}>{ptVn(b.p10, 0)}</td>
                  <td className={`so py-2 text-right ${mauPt(b.p50)}`}>{ptVn(b.p50, 0)}</td>
                  <td className={`so py-2 text-right ${mauPt(b.p90)}`}>{ptVn(b.p90, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The
        tieuDe="Mua lúc nào thì rủi ro hơn"
        moTa="Cùng một khoảng thời gian giữ, kết quả khác nhau tuỳ tình thế lúc mua. Dòng tô đậm là tình thế của tháng gần nhất."
        nguon={`${NGUON_DAI_HAN.gia}. Finlo tính.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Lúc mua</th>
                <th className="py-2 text-right font-medium">Số tháng</th>
                {[12, 36, 60].map((h) => (
                  <th key={h} className="py-2 text-right font-medium" colSpan={2}>
                    Giữ {h / 12} năm: lỗ · trung vị
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(dk) as MaDieuKien[]).map((m) => {
                const dong = [12, 36, 60].map((h) => thongKe(v, h, dk[m].dung));
                const soThang = v.filter((_, i) => dk[m].dung(i)).length;
                return (
                  <tr key={m} className={`border-b border-vien/60 ${m === maNay ? "bg-nen" : ""}`}>
                    <td className="py-2 pl-2">
                      <p className={m === maNay ? "font-bold text-nhan" : "font-semibold"}>{dk[m].ten}</p>
                      <p className="text-[12px] text-chu-phu">{dk[m].mo}</p>
                    </td>
                    <td className="so py-2 text-right text-chu-phu">{soVn(soThang)}</td>
                    {dong.flatMap((d) => [
                      <td key={`${d.h}l`} className="so py-2 text-right font-semibold">
                        {d.soLan ? `${soVn(d.tyLeLo, 0)}%` : "—"}
                      </td>,
                      <td key={`${d.h}m`} className={`so py-2 pr-2 text-right ${mauPt(d.p50)}`}>
                        {d.soLan ? ptVn(d.p50, 0) : "—"}
                      </td>,
                    ])}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-chu-phu">
          Nhóm &quot;sau khi giảm sâu&quot; có nhiều tháng thuộc giai đoạn 1981 – 2001, khi vàng giảm kéo dài 20 năm, nên kết quả kém. Nhóm &quot;lập đỉnh mới&quot; ít
          tháng hơn nên dễ lệch hơn.
        </p>
      </The>

      <The tieuDe="Giữ 1 năm thì lời lỗ thường rơi vào đâu" moTa="Tỷ lệ số lần (theo USD) mà lợi nhuận sau 12 tháng rơi vào từng khoảng." nguon={NGUON_DAI_HAN.gia}>
        <CotNgang ds={phan12.map((p) => ({ ten: p.ten, gt: p.lo ? -p.pt : p.pt }))} dinhDang={(x) => `${soVn(Math.abs(x), 1)}%`} phu={(i) => `${phan12[i].soLan} lần`} />
      </The>

      <The tieuDe="Tính bằng đồng (từ 1991)" moTa="Người mua bằng đồng còn được thêm phần tỷ giá USD/VND đi lên, nên khả năng lỗ thấp hơn tính theo USD." nguon={`${NGUON_DAI_HAN.gia}; tỷ giá bình quân năm: World Bank qua Mofi.`}>
        <Suspense fallback={<BangMo dong={5} />}>
          <BangVnd />
        </Suspense>
      </The>

      <The tieuDe="Đọc số này thế nào">
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-chu-phu">
          <li>Đây là thống kê quá khứ, không phải dự báo. Tương lai có thể tốt hơn hoặc tệ hơn mọi lần trong lịch sử.</li>
          <li>Các khoảng giữ chồng lên nhau (mua tháng 1 và tháng 2 cùng năm cho kết quả gần giống nhau), nên số lần thật sự độc lập ít hơn nhiều so với số tháng xét.</li>
          <li>Dùng giá trung bình tháng của vàng thế giới, chưa tính chênh lệch mua – bán (thường 2 – 4% với vàng miếng) và chênh lệch vàng trong nước với thế giới.</li>
        </ul>
      </The>
    </div>
  );
}

async function BangVnd() {
  await connection();
  const tyGia = await layViMo("tt-ty-gia-usd");
  const vnd = vangVndThang(tyGia).map((d) => d.value);
  if (vnd.length < 60) return <p className="text-chu-phu">Chưa lấy được tỷ giá.</p>;
  const bang = [12, 36, 60, 120].map((h) => thongKe(vnd, h));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-[13px]">
        <thead className="text-chu-phu">
          <tr className="border-b border-vien">
            <th className="py-2 text-left font-medium">Giữ</th>
            <th className="py-2 text-right font-medium">Khả năng lỗ</th>
            <th className="py-2 text-right font-medium">Xấu (10%)</th>
            <th className="py-2 text-right font-medium">Trung vị</th>
            <th className="py-2 text-right font-medium">Tốt (90%)</th>
          </tr>
        </thead>
        <tbody>
          {bang.map((b) => (
            <tr key={b.h} className="border-b border-vien/60">
              <td className="py-2 font-semibold">{tenKy(b.h)}</td>
              <td className="so py-2 text-right font-semibold">{soVn(b.tyLeLo, 0)}%</td>
              <td className={`so py-2 text-right ${mauPt(b.p10)}`}>{ptVn(b.p10, 0)}</td>
              <td className={`so py-2 text-right ${mauPt(b.p50)}`}>{ptVn(b.p50, 0)}</td>
              <td className={`so py-2 text-right ${mauPt(b.p90)}`}>{ptVn(b.p90, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
