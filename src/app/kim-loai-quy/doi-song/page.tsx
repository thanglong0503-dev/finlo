import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo, LuoiMo } from "@/components/KhungCho";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { DauTrang, LuoiSo, soVn, The } from "@/components/vang/KhoiVang";
import { layBangVang, layViMo } from "@/lib/mofi";
import { GDP_NGUOI_VN, NGUON_DAI_HAN } from "@/lib/vang-dai-han";
import { LUONG_CO_SO, LUONG_TOI_THIEU_VUNG_1, luongTai } from "@/lib/vang-kien-thuc";
import { vangVndThang } from "@/lib/vang-vnd";

export const metadata: Metadata = {
  title: "Đo vàng bằng đời sống: một lượng vàng bằng mấy tháng lương",
  description: "Một lượng vàng bằng bao nhiêu tháng lương tối thiểu, lương cơ sở qua các năm từ 1993; thu nhập bình quân một năm của người Việt mua được mấy lượng vàng.",
};

export default function TrangDoiSong() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Đời sống"
        tieuDe="Một lượng vàng bằng mấy tháng lương"
        moTa="Người Việt vẫn quen tính tài sản bằng cây vàng. Trang này làm ngược lại: đo giá vàng bằng lương và thu nhập qua từng năm, để thấy vàng bây giờ đắt hay rẻ so với túi tiền của người lao động."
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

const trieu = (x: number) => `${soVn(x / 1e6, x >= 1e7 ? 1 : 2)} triệu`;

async function NoiDung() {
  await connection();
  const [vang, tyGia] = await Promise.all([layBangVang(), layViMo("tt-ty-gia-usd")]);

  // Giá vàng thế giới quy đổi, trung bình từng năm (đồng/lượng)
  const vndThang = vangVndThang(tyGia, "1993-01");
  const tongNam = new Map<number, { s: number; n: number }>();
  for (const d of vndThang) {
    const y = Number(d.time.slice(0, 4));
    const o = tongNam.get(y) ?? { s: 0, n: 0 };
    tongNam.set(y, { s: o.s + d.value, n: o.n + 1 });
  }
  const nam = [...tongNam.keys()].sort((a, b) => a - b);
  const giaNam = new Map(nam.map((y) => [y, tongNam.get(y)!.s / tongNam.get(y)!.n]));
  const namCuoi = nam.at(-1)!;
  // Lương lấy mức có hiệu lực giữa năm (tháng 7); năm hiện tại lấy mức mới nhất
  const luongNam = (bang: typeof LUONG_CO_SO, y: number) => luongTai(bang, y === namCuoi ? "9999-12" : `${y}-07`);

  const thangCoSo = nam.flatMap((y) => {
    const l = luongNam(LUONG_CO_SO, y);
    return l ? [{ time: `${y}-07-01`, value: Math.round((giaNam.get(y)! / l) * 10) / 10 }] : [];
  });
  const thangToiThieu = nam.flatMap((y) => {
    const l = y >= 2012 ? luongNam(LUONG_TOI_THIEU_VUNG_1, y) : null;
    return l ? [{ time: `${y}-07-01`, value: Math.round((giaNam.get(y)! / l) * 10) / 10 }] : [];
  });
  const gdp = new Map(GDP_NGUOI_VN.nam.map((y, i) => [y, GDP_NGUOI_VN.gt[i]]));
  const luongTuGdp = nam.flatMap((y) => (gdp.has(y) ? [{ time: `${y}-07-01`, value: Math.round((gdp.get(y)! / giaNam.get(y)!) * 100) / 100 }] : []));

  // Hôm nay: giá vàng miếng và nhẫn thật trong nước (giá bán ra cao nhất giữa các thương hiệu có niêm yết)
  const banCao = (sp: string) => Math.max(0, ...vang.thuongHieu.map((t) => t.gia[sp]?.ban ?? 0));
  const mieng = banCao("mieng-luong") || vang.theGioi.vndLuong;
  const nhanChi = banCao("nhan-chi") || mieng / 10;
  const toiThieuNay = LUONG_TOI_THIEU_VUNG_1.at(-1)!;
  const coSoNay = LUONG_CO_SO.at(-1)!;
  const namGdp = GDP_NGUOI_VN.nam.at(-1)!;
  const gdpCuoi = GDP_NGUOI_VN.gt.at(-1)!;
  const moc = [1995, 2000, 2005, 2010, 2015, 2020, namGdp].filter((y) => giaNam.has(y));
  const tsCs2000 = thangCoSo.find((d) => d.time.startsWith("2000"))?.value;

  return (
    <>
      <LuoiSo
        o={[
          { nhan: "1 lượng vàng miếng hôm nay bằng", so: `${soVn(mieng / toiThieuNay.gt, 1)} tháng`, phu: `lương tối thiểu vùng I (${trieu(toiThieuNay.gt)})` },
          { nhan: "1 tháng lương tối thiểu mua được", so: `${soVn(toiThieuNay.gt / nhanChi, 2)} chỉ`, phu: `nhẫn tròn trơn, giá bán ${trieu(nhanChi)}/chỉ` },
          { nhan: `Thu nhập bình quân 1 năm (${namGdp})`, so: `${soVn(gdpCuoi / mieng, 1)} lượng`, phu: `GDP/người ${trieu(gdpCuoi)}, theo giá vàng miếng hôm nay` },
          {
            nhan: "1 lượng bằng mấy tháng lương cơ sở",
            so: `${soVn(mieng / coSoNay.gt, 0)} tháng`,
            phu: tsCs2000 ? `năm 2000 là ${soVn(tsCs2000, 0)} tháng (giá thế giới quy đổi)` : "",
          },
        ]}
      />

      <The
        tieuDe="Một lượng vàng bằng mấy tháng lương"
        moTa="Giá vàng thế giới quy đổi trung bình mỗi năm chia cho mức lương có hiệu lực giữa năm. Đường đi lên nghĩa là vàng ngày càng đắt so với lương. Giá vàng miếng thật trong nước còn cao hơn giá quy đổi (gần đây 10 – 20%)."
        nguon={`${NGUON_DAI_HAN.gia}; tỷ giá: World Bank qua Mofi; lương: các nghị định của Chính phủ.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Tháng lương cơ sở", diem: thangCoSo, mau: "--dung" },
            { ten: "Tháng lương tối thiểu vùng I", diem: thangToiThieu, mau: "--san-gia" },
          ]}
          kieuSo="so"
          cao={340}
        />
      </The>

      <The
        tieuDe="Thu nhập bình quân một năm mua được mấy lượng vàng"
        moTa="GDP bình quân đầu người mỗi năm (theo giá hiện hành) chia cho giá vàng quy đổi trung bình năm đó. Cột thấp xuống là thời kỳ vàng tăng nhanh hơn thu nhập."
        nguon={`${NGUON_DAI_HAN.gdp}; ${NGUON_DAI_HAN.gia}.`}
      >
        <BieuDoVangLs duong={[{ ten: "Lượng vàng", diem: luongTuGdp, kieu: "cot", mau: "--dung" }]} kieuSo="so" cao={280} />
      </The>

      <The tieuDe="Qua các mốc năm" moTa="Giá vàng ở đây là giá thế giới quy đổi trung bình năm, chưa gồm chênh lệch vàng miếng trong nước.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Năm</th>
                <th className="py-2 text-right font-medium">Vàng (đ/lượng)</th>
                <th className="py-2 text-right font-medium">Lương cơ sở</th>
                <th className="py-2 text-right font-medium">Tháng lương cơ sở</th>
                <th className="py-2 text-right font-medium">GDP/người/năm</th>
                <th className="py-2 text-right font-medium">Mua được (lượng)</th>
              </tr>
            </thead>
            <tbody>
              {moc.map((y) => {
                const g = giaNam.get(y)!;
                const l = luongNam(LUONG_CO_SO, y);
                const thu = gdp.get(y);
                return (
                  <tr key={y} className="border-b border-vien/60">
                    <td className="py-2 font-semibold">{y}</td>
                    <td className="so py-2 text-right">{trieu(g)}</td>
                    <td className="so py-2 text-right text-chu-phu">{l ? trieu(l) : "—"}</td>
                    <td className="so py-2 text-right font-semibold">{l ? soVn(g / l, 0) : "—"}</td>
                    <td className="so py-2 text-right text-chu-phu">{thu ? trieu(thu) : "—"}</td>
                    <td className="so py-2 text-right font-semibold">{thu ? soVn(thu / g, 1) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </The>

      <The tieuDe="Lương tối thiểu vùng I qua các năm" moTa="Mức thấp nhất doanh nghiệp được trả cho người lao động ở vùng I (nội thành Hà Nội, TP.HCM và một số đô thị lớn), một tháng.">
        <div className="grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4 lg:grid-cols-6">
          {[...LUONG_TOI_THIEU_VUNG_1].reverse().map((m) => (
            <div key={m.tu} className="rounded-xl bg-nen px-3 py-2">
              <p className="text-chu-phu">
                {m.tu.slice(5)}/{m.tu.slice(0, 4)}
              </p>
              <p className="so font-semibold">{trieu(m.gt)}</p>
              <p className="text-[11px] text-chu-phu">{m.vb}</p>
            </div>
          ))}
        </div>
      </The>

      <The tieuDe="Đọc số này thế nào">
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-chu-phu">
          <li>Lương cơ sở là mức để nhân hệ số lương khu vực nhà nước, không phải thu nhập thật; dùng được để so qua thời gian vì có số liệu từ 1993.</li>
          <li>GDP bình quân đầu người là tổng sản phẩm chia đều cho mọi người, cao hơn thu nhập thật sự mang về của phần lớn người lao động.</li>
          <li>Giá vàng các năm cũ là giá thế giới quy đổi theo tỷ giá chính thức; ô &quot;hôm nay&quot; dùng giá bán ra cao nhất giữa các thương hiệu Finlo theo dõi.</li>
        </ul>
      </The>
    </>
  );
}
