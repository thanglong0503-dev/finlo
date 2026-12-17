import type { Metadata } from "next";
import { CotNgang, DauTrang, LuoiSo, soVn, The } from "@/components/vang/KhoiVang";
import { CAU_2024, CUNG_2024, CUNG_CAU_NAM, KHAI_THAC, KHAI_THAC_NAM, KHAI_THAC_THE_GIOI, SO_KHAI_THAC } from "@/lib/vang-kien-thuc";

export const metadata: Metadata = {
  title: "Sản lượng khai thác vàng các nước, trữ lượng và cung cầu vàng",
  description: "Nước nào khai thác nhiều vàng nhất, trữ lượng còn lại bao nhiêu năm, cung cầu vàng thế giới, chi phí khai thác và chu kỳ đầu tư mỏ.",
};

const NGUON_USGS = `USGS Mineral Commodity Summaries 2025 (số năm ${KHAI_THAC_NAM}, làm tròn)`;
const NGUON_WGC = `Hội đồng Vàng Thế giới (WGC), Gold Demand Trends cả năm ${CUNG_CAU_NAM}, làm tròn`;

export default function TrangKhaiThacVang() {
  const tongCung = CUNG_2024.reduce((s, x) => s + x.tan, 0);
  const tongCau = CAU_2024.reduce((s, x) => s + x.tan, 0);
  const soNamConLai = KHAI_THAC_THE_GIOI.truLuong / KHAI_THAC_THE_GIOI.sanLuong;
  const theoTruLuong = [...KHAI_THAC].sort((a, b) => b.truLuong - a.truLuong);
  const conLai = KHAI_THAC_THE_GIOI.sanLuong - KHAI_THAC.reduce((s, x) => s + x.sanLuong, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Khai thác"
        tieuDe="Vàng đến từ đâu: khai thác và cung cầu"
        moTa="Mỗi năm thế giới chỉ đào thêm khoảng 1,5% so với tổng lượng vàng đã có. Nguồn cung tăng rất chậm và khó tăng nhanh dù giá cao, đó là nền tảng giữ giá của vàng."
      />

      <LuoiSo
        o={[
          { nhan: `Khai thác mỏ ${KHAI_THAC_NAM}`, so: `${soVn(KHAI_THAC_THE_GIOI.sanLuong)} tấn`, phu: "USGS; WGC ước 3.661 tấn" },
          { nhan: "Trữ lượng mỏ còn khai thác được", so: `${soVn(KHAI_THAC_THE_GIOI.truLuong)} tấn`, phu: "có lời ở giá hiện tại" },
          { nhan: "Đủ khai thác thêm", so: `≈ ${soVn(soNamConLai, 0)} năm`, phu: "nếu giữ sản lượng như hiện nay" },
          { nhan: "Vàng tái chế mỗi năm", so: "≈ 1.370 tấn", phu: `${soVn((1370 / tongCung) * 100, 0)}% nguồn cung ${CUNG_CAU_NAM}` },
        ]}
      />

      <div className="grid gap-x-6 lg:grid-cols-2">
        <The tieuDe={`Nước khai thác nhiều vàng nhất, ${KHAI_THAC_NAM}`} moTa="Tấn mỗi năm và tỷ trọng trong sản lượng thế giới." nguon={NGUON_USGS}>
          <CotNgang
            ds={[...KHAI_THAC.map((k, i) => ({ ten: k.ten, gt: k.sanLuong, noiBat: i < 3 })), { ten: "Các nước khác", gt: conLai }]}
            dinhDang={(x) => `${soVn(x)} t`}
            phu={(i) => {
              const gt = i < KHAI_THAC.length ? KHAI_THAC[i].sanLuong : conLai;
              return `${soVn((gt / KHAI_THAC_THE_GIOI.sanLuong) * 100, 1)}%`;
            }}
          />
        </The>
        <The tieuDe="Trữ lượng vàng trong lòng đất" moTa="Lượng có thể khai thác có lời ở giá và công nghệ hiện tại. Nga và Úc dẫn đầu, mỗi nước khoảng 12.000 tấn." nguon={NGUON_USGS}>
          <CotNgang
            ds={theoTruLuong.map((k, i) => ({ ten: k.ten, gt: k.truLuong, noiBat: i < 2 }))}
            dinhDang={(x) => `${soVn(x)} t`}
            phu={(i) => `${soVn(theoTruLuong[i].truLuong / theoTruLuong[i].sanLuong, 0)} năm`}
          />
          <p className="mt-3 text-[12px] text-chu-phu">Cột cuối: số năm khai thác được nếu giữ sản lượng năm {KHAI_THAC_NAM}.</p>
        </The>
      </div>

      <The
        tieuDe={`Cung và cầu vàng thế giới năm ${CUNG_CAU_NAM}`}
        moTa={`Tổng cung khoảng ${soVn(tongCung)} tấn. Phần cầu dưới đây chưa gồm giao dịch thỏa thuận ngoài sàn (OTC) và sai số thống kê, nên nhỏ hơn tổng cung.`}
        nguon={NGUON_WGC}
      >
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <p className="mb-3 font-semibold">Nguồn cung · {soVn(tongCung)} tấn</p>
            <CotNgang ds={CUNG_2024.map((c, i) => ({ ten: c.ten, gt: c.tan, noiBat: i === 0 }))} dinhDang={(x) => `${soVn(x)} t`} />
            <ul className="mt-3 space-y-1 text-[12px] text-chu-phu">
              {CUNG_2024.map((c) => (
                <li key={c.ten}>
                  {c.ten}: {c.ghiChu}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold">Nhu cầu · {soVn(tongCau)} tấn</p>
            <CotNgang
              ds={CAU_2024.map((c) => ({ ten: c.ten, gt: c.tan, noiBat: c.ten === "Ngân hàng trung ương" }))}
              dinhDang={(x) => `${soVn(x)} t`}
              phu={(i) => `${soVn((CAU_2024[i].tan / tongCau) * 100, 0)}%`}
            />
          </div>
        </div>
      </The>

      <The tieuDe="Chu kỳ khai thác vàng" moTa="Vì sao giá tăng mạnh mà sản lượng không tăng theo.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SO_KHAI_THAC.map((s) => (
            <div key={s.nhan} className="rounded-2xl bg-nen p-4">
              <p className="so text-[22px] font-bold text-nhan">{s.so}</p>
              <p className="mt-1 font-semibold leading-snug">{s.nhan}</p>
              <p className="mt-1 text-[13px] text-chu-phu">{s.phu}</p>
              <p className="mt-2 text-[11px] text-chu-phu">Nguồn: {s.nguon}</p>
            </div>
          ))}
        </div>
        <ol className="mt-6 grid gap-3 md:grid-cols-4">
          {[
            { b: "1. Giá tăng", d: "Mỏ có lời nhiều, công ty khai thác trả cổ tức, mua lại mỏ khác thay vì tìm mỏ mới." },
            { b: "2. Đầu tư thăm dò", d: "Giá cao kéo dài vài năm thì ngân sách thăm dò mới tăng. Tỷ lệ tìm được mỏ lớn ngày càng thấp." },
            { b: "3. Xây mỏ", d: "Cấp phép, đánh giá môi trường, xây dựng mất 10 – 20 năm. Nguồn cung mới đến rất muộn." },
            { b: "4. Giá giảm", d: "Mỏ chi phí cao đóng cửa, ngân sách thăm dò bị cắt, chuẩn bị cho đợt thiếu cung tiếp theo." },
          ].map((x) => (
            <li key={x.b} className="rounded-2xl border border-vien p-4">
              <p className="font-semibold">{x.b}</p>
              <p className="mt-1 text-[13px] text-chu-phu">{x.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[13px] text-chu-phu">
          Kết quả: sản lượng mỏ thế giới đi ngang quanh 3.500 – 3.700 tấn mỗi năm từ 2016 tới nay dù giá vàng tăng nhiều lần. Khi giá lên, nguồn cung tăng nhanh nhất là
          vàng tái chế: người dân bán lại trang sức, vàng cũ.
        </p>
      </The>
    </div>
  );
}
