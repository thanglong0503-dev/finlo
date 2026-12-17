import type { Metadata } from "next";
import { CotNgang, DauTrang, LuoiSo, mauPt, ptVn, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { SU_KIEN_THE_GIOI, TEN_LOAI, type LoaiSuKien } from "@/lib/vang-kien-thuc";
import { chuKy, chuoi, giaThang, loiNhuanKep, NGUON_DAI_HAN, theoNam, thayDoiSau, vangCuoi, vangThuc } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "Lịch sử giá vàng, chu kỳ tăng giảm và các đỉnh từng năm",
  description: "Giá vàng từ 1960, chu kỳ tăng giảm, đỉnh và đáy từng năm, giá vàng sau lạm phát, sự kiện chiến tranh, khủng hoảng làm vàng lập đỉnh.",
};

const MAU_LOAI: Record<LoaiSuKien, string> = {
  "chien-tranh": "--giam",
  "khung-hoang": "--dung",
  "tien-te": "--san-gia",
  "chinh-sach": "--tran",
  "thi-truong": "--nhan",
};

export default function TrangLichSuVang() {
  const cuoi = vangCuoi();
  const nam = theoNam();
  const { chuKy: ck, moc } = chuKy(20);
  const tuNam1971 = nam.filter((n) => n.nam >= 1971);
  const dinh = nam.reduce((a, b) => (b.cao > a.cao ? b : a));
  const thuc = vangThuc("1971-01");
  const dinhThuc = thuc.reduce((a, b) => (b.value > a.value ? b : a));
  const dinh1980Thuc = thuc.find((d) => d.time === "1980-01-01");
  const tang = ck.filter((c) => c.loai === "tang" && !c.dangDienRa);
  const giam = ck.filter((c) => c.loai === "giam" && !c.dangDienRa);
  const tb = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const soNamTang = tuNam1971.filter((n) => (n.phanTram ?? 0) > 0).length;
  const soNamGiam = tuNam1971.filter((n) => (n.phanTram ?? 0) < 0).length;
  const suKien = SU_KIEN_THE_GIOI.map((s, i) => ({ ...s, so: i + 1, gia: giaThang(s.thang), sau12: thayDoiSau(s.thang, 12) }));
  const topNam = [...tuNam1971].filter((n) => n.phanTram != null).sort((a, b) => b.phanTram! - a.phanTram!);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Lịch sử"
        tieuDe="Lịch sử giá vàng và các chu kỳ"
        moTa="Giá vàng thế giới từ năm 1960, tính bằng USD/ounce, trung bình từng tháng. Chu kỳ được xác định tự động: giá đảo chiều từ 20% trở lên so với đỉnh hoặc đáy gần nhất thì tính là bắt đầu chu kỳ mới."
      />

      <LuoiSo
        o={[
          { nhan: `Giá trung bình ${thangVn(cuoi.thang)}`, so: `${soVn(cuoi.gia)} USD`, phu: "mỗi ounce" },
          { nhan: "Đỉnh trung bình tháng cao nhất", so: `${soVn(dinh.cao)} USD`, phu: `tháng ${thangVn(dinh.thangCao)} · hiện ${ptVn((cuoi.gia / dinh.cao - 1) * 100)}` },
          { nhan: "Lợi nhuận kép mỗi năm từ 1971", so: ptVn(loiNhuanKep("1971-08") ?? 0, 1), phu: `từ ${soVn(giaThang("1971-08") ?? 0)} USD khi thả nổi` },
          { nhan: "Năm tăng / năm giảm từ 1971", so: `${soNamTang} / ${soNamGiam}`, phu: "so giá tháng 12 với năm trước" },
        ]}
      />

      <The
        tieuDe="Giá vàng 1960 – nay, thang logarit"
        moTa="Thang logarit để mỗi khoảng trên trục là cùng một tỷ lệ phần trăm, nhờ vậy cú tăng từ 35 lên 850 USD năm 1980 và từ 1.050 lên hơn 5.000 USD gần đây so được với nhau. Mũi tên là các đỉnh và đáy chu kỳ."
        nguon={NGUON_DAI_HAN.gia}
      >
        <BieuDoVangLs
          duong={[{ ten: "Vàng (USD/oz)", diem: chuoi("vang"), kieu: "vung", mau: "--dung" }]}
          log
          moc={moc.map((m) => ({ time: m.time, text: `${m.loai === "dinh" ? "Đỉnh" : "Đáy"} ${soVn(m.gia)}`, tren: m.loai === "dinh" }))}
          cao={440}
        />
      </The>

      <The
        tieuDe="Giá danh nghĩa và giá sau lạm phát"
        moTa={
          <>
            Đường đứt quãng quy giá vàng mỗi tháng về sức mua của đô la tháng {thangVn(cuoi.thang)} (theo CPI Mỹ). Đỉnh tháng 1/1980 tương đương{" "}
            <b className="so text-chu">{soVn(dinh1980Thuc?.value ?? 0)} USD</b> hôm nay. Đỉnh sau lạm phát cao nhất là{" "}
            <b className="so text-chu">{soVn(dinhThuc.value)} USD</b> vào tháng {thangVn(dinhThuc.time.slice(0, 7))}.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; CPI Mỹ từ FRED.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Giá danh nghĩa", diem: chuoi("vang", "1971-01"), mau: "--dung" },
            { ten: `Giá sau lạm phát (USD ${thangVn(cuoi.thang)})`, diem: thuc, mau: "--chu-phu", dut: true },
          ]}
          log
          cao={360}
        />
      </The>

      <The
        tieuDe="Các chu kỳ tăng và giảm từ 1971"
        moTa={
          <>
            Chu kỳ tăng trung bình kéo dài <b className="so text-chu">{soVn(tb(tang.map((c) => c.soThang)) / 12, 1)} năm</b>, tăng{" "}
            <b className="so text-tang">{ptVn(tb(tang.map((c) => c.phanTram)), 0)}</b>. Chu kỳ giảm trung bình kéo dài{" "}
            <b className="so text-chu">{soVn(tb(giam.map((c) => c.soThang)) / 12, 1)} năm</b>, giảm{" "}
            <b className="so text-giam">{ptVn(tb(giam.map((c) => c.phanTram)), 0)}</b>. Thị trường giá xuống dài nhất là 1980 – 1999: gần 20 năm vàng không lấy lại được đỉnh.
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[13px]">
            <thead className="text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Chu kỳ</th>
                <th className="py-2 text-left font-medium">Từ</th>
                <th className="py-2 text-left font-medium">Đến</th>
                <th className="py-2 text-right font-medium">Giá đầu</th>
                <th className="py-2 text-right font-medium">Giá cuối</th>
                <th className="py-2 text-right font-medium">Thay đổi</th>
                <th className="py-2 text-right font-medium">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {[...ck].reverse().map((c) => (
                <tr key={c.tu} className="border-b border-vien/60">
                  <td className="py-2 font-semibold">
                    <span className={c.loai === "tang" ? "text-tang" : "text-giam"}>{c.loai === "tang" ? "Tăng" : "Giảm"}</span>
                    {c.dangDienRa && <span className="ml-2 rounded-full bg-nen px-2 py-0.5 text-[11px] font-normal text-chu-phu">đang diễn ra</span>}
                  </td>
                  <td className="so py-2">{thangVn(c.tu)}</td>
                  <td className="so py-2">{c.dangDienRa ? `nay (${thangVn(c.den)})` : thangVn(c.den)}</td>
                  <td className="so py-2 text-right">{soVn(c.giaTu)}</td>
                  <td className="so py-2 text-right">{soVn(c.giaDen)}</td>
                  <td className={`so py-2 text-right font-semibold ${mauPt(c.phanTram)}`}>{ptVn(c.phanTram, 0)}</td>
                  <td className="so py-2 text-right text-chu-phu">{c.soThang >= 12 ? `${soVn(c.soThang / 12, 1)} năm` : `${c.soThang} tháng`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The tieuDe="Tăng giảm từng năm" moTa="So giá trung bình tháng 12 với tháng 12 năm trước. Năm hiện tại tính tới tháng mới nhất." nguon={NGUON_DAI_HAN.gia}>
        <BieuDoVangLs
          duong={[{ ten: "Thay đổi trong năm", diem: tuNam1971.filter((n) => n.phanTram != null).map((n) => ({ time: `${n.nam}-07-01`, value: Math.round(n.phanTram! * 10) / 10 })), kieu: "cot" }]}
          kieuSo="%"
          cao={300}
        />
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 font-semibold">5 năm tăng mạnh nhất</p>
            <CotNgang ds={topNam.slice(0, 5).map((n) => ({ ten: String(n.nam), gt: n.phanTram!, noiBat: true }))} dinhDang={(x) => ptVn(x, 1)} />
          </div>
          <div>
            <p className="mb-2 font-semibold">5 năm giảm mạnh nhất</p>
            <CotNgang ds={topNam.slice(-5).reverse().map((n) => ({ ten: String(n.nam), gt: n.phanTram! }))} dinhDang={(x) => ptVn(x, 1)} />
          </div>
        </div>
      </The>

      <The
        tieuDe="Đỉnh và đáy của từng năm"
        moTa="Đỉnh, đáy là giá trung bình của tháng cao nhất, thấp nhất trong năm, nên thấp hơn giá cao nhất trong phiên. Cột cuối quy đỉnh năm đó về sức mua hôm nay."
        nguon={NGUON_DAI_HAN.gia}
      >
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="sticky top-0 bg-nen-phu text-chu-phu">
              <tr className="border-b border-vien">
                <th className="py-2 text-left font-medium">Năm</th>
                <th className="py-2 text-right font-medium">Đầu năm</th>
                <th className="py-2 text-right font-medium">Đỉnh (tháng)</th>
                <th className="py-2 text-right font-medium">Đáy</th>
                <th className="py-2 text-right font-medium">Cuối năm</th>
                <th className="py-2 text-right font-medium">Cả năm</th>
                <th className="py-2 text-right font-medium">Đỉnh sau lạm phát</th>
              </tr>
            </thead>
            <tbody>
              {[...nam].reverse().map((n) => (
                <tr key={n.nam} className="border-b border-vien/60">
                  <td className="so py-1.5 font-semibold">{n.nam}</td>
                  <td className="so py-1.5 text-right">{soVn(n.mo)}</td>
                  <td className="so py-1.5 text-right">
                    {soVn(n.cao)} <span className="text-chu-phu">({n.thangCao.slice(5)})</span>
                  </td>
                  <td className="so py-1.5 text-right">{soVn(n.thap)}</td>
                  <td className="so py-1.5 text-right">{soVn(n.dong)}</td>
                  <td className={`so py-1.5 text-right font-semibold ${n.phanTram != null ? mauPt(n.phanTram) : ""}`}>{n.phanTram != null ? ptVn(n.phanTram) : "—"}</td>
                  <td className="so py-1.5 text-right text-chu-phu">{soVn(n.thucCao)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </The>

      <The
        tieuDe="Vì sao vàng lập đỉnh: các sự kiện lớn"
        moTa="Số trên biểu đồ khớp với danh sách bên dưới. Cột cuối là giá vàng 12 tháng sau sự kiện thay đổi bao nhiêu, tính theo trung bình tháng."
        nguon={`Giá: ${NGUON_DAI_HAN.gia}. Sự kiện: Finlo tổng hợp.`}
      >
        <BieuDoVangLs
          duong={[{ ten: "Vàng", diem: chuoi("vang", "1970-01"), mau: "--dung" }]}
          log
          moc={suKien.map((s) => ({ time: `${s.thang}-01`, text: String(s.so), tren: true, mau: MAU_LOAI[s.loai] }))}
          cao={400}
        />
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-chu-phu">
          {(Object.keys(TEN_LOAI) as LoaiSuKien[]).map((l) => (
            <span key={l} className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full" style={{ background: `var(${MAU_LOAI[l]})` }} />
              {TEN_LOAI[l]}
            </span>
          ))}
        </div>
        <ol className="mt-5 space-y-3">
          {suKien.map((s) => (
            <li key={s.so} className="grid grid-cols-[28px_1fr] gap-3 rounded-2xl bg-nen p-4 sm:grid-cols-[28px_1fr_150px]">
              <span className="so grid size-7 place-items-center rounded-full text-[12px] font-bold text-nen" style={{ background: `var(${MAU_LOAI[s.loai]})` }}>
                {s.so}
              </span>
              <div>
                <p className="font-semibold leading-snug">
                  {s.ten} <span className="font-normal text-chu-phu">· {s.ngay}</span>
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-chu-phu">{s.vi}</p>
              </div>
              <div className="col-start-2 text-[13px] sm:col-start-3 sm:text-right">
                <p className="text-chu-phu">Giá tháng đó</p>
                <p className="so font-semibold">{s.gia != null ? `${soVn(s.gia)} USD` : "—"}</p>
                <p className="mt-1 text-chu-phu">12 tháng sau</p>
                <p className={`so font-semibold ${s.sau12 != null ? mauPt(s.sau12) : "text-chu-phu"}`}>{s.sau12 != null ? ptVn(s.sau12) : "chưa đủ 12 tháng"}</p>
              </div>
            </li>
          ))}
        </ol>
      </The>

      <The tieuDe="Bài học từ lịch sử">
        <ul className="list-disc space-y-2 pl-5 text-chu-phu marker:text-nhan">
          <li>
            <b className="text-chu">Chiến tranh thường chỉ đẩy giá ngắn hạn.</b> Iraq 1990, Brexit 2016 tạo nhịp tăng vài tuần rồi giá quay lại xu hướng cũ. Đỉnh lớn
            đến khi rủi ro chiến tranh đi kèm lạm phát cao hoặc tiền mất giá (1980, 2022 – 2025).
          </li>
          <li>
            <b className="text-chu">Lãi suất thực là lực kéo lớn nhất.</b> Lãi suất thực âm (2001 – 2011, 2020) vàng tăng mạnh; lãi suất thực dương cao (1981 – 1999,
            2013 – 2015) vàng giảm kéo dài. Xem trang Vĩ mô.
          </li>
          <li>
            <b className="text-chu">Người mua lớn đổi chiều thì xu hướng đổi.</b> Ngân hàng trung ương bán ròng suốt thập niên 1990 kéo giá xuống đáy 1999; từ 2022
            họ mua trên 1.000 tấn mỗi năm, giữ giá đứng vững ngay cả khi Fed tăng lãi suất.
          </li>
          <li>
            <b className="text-chu">Sau đỉnh lớn có thể mất rất lâu mới lấy lại.</b> Đỉnh 1980 mất 28 năm (danh nghĩa) mới vượt lại; đỉnh 2011 mất 9 năm. Mua đuổi ở
            đỉnh là rủi ro lớn nhất của người giữ vàng.
          </li>
        </ul>
      </The>
    </div>
  );
}
