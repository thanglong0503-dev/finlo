import type { Metadata } from "next";
import { CotNgang, DauTrang, LuoiSo, soVn, The } from "@/components/vang/KhoiVang";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { DU_TRU, DU_TRU_THOI_DIEM, NHTW_MUA_RONG } from "@/lib/vang-kien-thuc";
import { vangCuoi } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "Dự trữ vàng của các nước và ngân hàng trung ương mua vàng",
  description: "Kho vàng của từng quốc gia (tấn), tỷ trọng vàng trong dự trữ ngoại hối, giá trị theo giá hiện tại và lượng vàng ngân hàng trung ương mua ròng mỗi năm.",
};

const NGUON = `Hội đồng Vàng Thế giới (WGC), tổng hợp trên Wikipedia "Gold reserve", số đến ${DU_TRU_THOI_DIEM}`;
const OZ_MOI_TAN = 32150.75;

export default function TrangDuTruVang() {
  const gia = vangCuoi().gia;
  const nuoc = DU_TRU.filter((d) => !d.toChuc);
  const tongTop = DU_TRU.reduce((s, d) => s + d.tan, 0);
  const theoTyTrong = nuoc.filter((d) => d.tyTrong != null).sort((a, b) => b.tyTrong! - a.tyTrong!);
  const giaTri = (tan: number) => (tan * OZ_MOI_TAN * gia) / 1e9;
  const ba = NHTW_MUA_RONG.slice(-3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Dự trữ"
        tieuDe="Kho vàng của các quốc gia"
        moTa="Vàng là tài sản dự trữ duy nhất không phải nợ của ai, không thể bị in thêm và khó bị phong toả nếu cất trong nước. Từ năm 2022, ngân hàng trung ương các nước mua vàng nhiều nhất trong hơn nửa thế kỷ."
      />

      <LuoiSo
        o={[
          { nhan: "Mỹ đang giữ", so: `${soVn(8133)} tấn`, phu: `≈ ${soVn(giaTri(8133), 0)} tỷ USD theo giá hiện tại` },
          { nhan: `${DU_TRU.length} nước và tổ chức lớn nhất`, so: `${soVn(tongTop)} tấn`, phu: `≈ ${soVn(giaTri(tongTop) / 1000, 2)} nghìn tỷ USD` },
          { nhan: `NHTW mua ròng ${ba.map((b) => b.nam).join(", ")}`, so: ba.map((b) => soVn(b.tan)).join(" · "), phu: "tấn mỗi năm, đều trên 1.000 tấn" },
          { nhan: "Việt Nam", so: "Không công bố", phu: "Ngân hàng Nhà nước chưa công bố số dự trữ vàng" },
        ]}
      />

      <The tieuDe="Lượng vàng dự trữ chính thức" moTa={`Tấn. Cột cuối là giá trị theo giá vàng trung bình tháng gần nhất (${soVn(gia)} USD/oz).`} nguon={NGUON}>
        <CotNgang
          ds={DU_TRU.slice(0, 25).map((d) => ({ ten: d.ten, gt: d.tan, noiBat: ["Trung Quốc", "Nga", "Ấn Độ", "Ba Lan", "Thổ Nhĩ Kỳ"].includes(d.ten) }))}
          dinhDang={(x) => `${soVn(x)} t`}
          phu={(i) => `${soVn(giaTri(DU_TRU[i].tan), 0)} tỷ USD`}
        />
        <p className="mt-3 text-[12px] text-chu-phu">Tô xanh: các nước mua vàng nhiều nhất những năm gần đây.</p>
      </The>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <The tieuDe="Vàng chiếm bao nhiêu % dự trữ ngoại hối" moTa="Các nước châu Âu và Mỹ giữ phần lớn dự trữ bằng vàng; Trung Quốc, Nhật Bản, Ấn Độ chủ yếu giữ ngoại tệ." nguon={NGUON}>
          <CotNgang
            ds={theoTyTrong.slice(0, 16).map((d) => ({ ten: d.ten, gt: d.tyTrong! }))}
            dinhDang={(x) => `${soVn(x, 1)}%`}
          />
        </The>
        <The tieuDe="Nước giữ ít vàng trong dự trữ" moTa="Dư địa mua thêm còn lớn, đây là lý do thị trường kỳ vọng ngân hàng trung ương tiếp tục mua." nguon={NGUON}>
          <CotNgang ds={[...theoTyTrong].reverse().slice(0, 16).map((d) => ({ ten: d.ten, gt: d.tyTrong!, noiBat: true }))} dinhDang={(x) => `${soVn(x, 1)}%`} />
        </The>
      </div>

      <The
        tieuDe="Ngân hàng trung ương mua ròng vàng mỗi năm"
        moTa="Tấn. Thập niên 1990 các ngân hàng trung ương châu Âu bán ròng, kéo giá vàng xuống đáy. Từ 2010 họ chuyển sang mua ròng, và từ 2022 (sau khi dự trữ ngoại tệ của Nga bị phong toả) mua trên 1.000 tấn mỗi năm, gấp đôi trung bình 10 năm trước đó."
        nguon="WGC Gold Demand Trends, làm tròn; WGC có thể điều chỉnh lại số các năm trước."
      >
        <BieuDoVangLs duong={[{ ten: "Mua ròng (tấn)", diem: NHTW_MUA_RONG.map((x) => ({ time: `${x.nam}-07-01`, value: x.tan })), kieu: "cot", mau: "--nhan" }]} kieuSo="tan" cao={280} />
      </The>

      <The tieuDe="Bảng đầy đủ" nguon={NGUON}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">#</th>
                <th className="py-2 text-left font-medium">Quốc gia / tổ chức</th>
                <th className="py-2 text-right font-medium">Tấn</th>
                <th className="py-2 text-right font-medium">Giá trị (tỷ USD)</th>
                <th className="py-2 text-right font-medium">% dự trữ ngoại hối</th>
              </tr>
            </thead>
            <tbody>
              {DU_TRU.map((d, i) => (
                <tr key={d.ten} className="border-b border-vien/60">
                  <td className="so py-1.5 text-chu-phu">{i + 1}</td>
                  <td className="py-1.5 font-semibold">{d.ten}</td>
                  <td className="so py-1.5 text-right">{soVn(d.tan)}</td>
                  <td className="so py-1.5 text-right">{soVn(giaTri(d.tan), 0)}</td>
                  <td className="so py-1.5 text-right text-chu-phu">{d.tyTrong != null ? `${soVn(d.tyTrong, 1)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>
    </div>
  );
}
