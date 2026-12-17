import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo, LuoiMo } from "@/components/KhungCho";
import { DauTrang, LuoiSo, mauPt, ptVn, soVn, The } from "@/components/vang/KhoiVang";
import { BieuDoVangLs, type DuongVang } from "@/components/vang/BieuDoVangLs";
import { layBangVang, layViMo, type ChuoiViMo } from "@/lib/mofi";
import { chuoi, NGUON_DAI_HAN, OZ_MOI_LUONG } from "@/lib/vang-dai-han";
import { SU_KIEN_VIET_NAM } from "@/lib/vang-kien-thuc";

export const metadata: Metadata = {
  title: "Giá vàng ở Việt Nam: quy đổi VND, lạm phát, tỷ giá, chênh lệch SJC",
  description: "Giá vàng tính bằng đồng từ 1991, so với lạm phát và lãi tiết kiệm, chênh lệch vàng miếng SJC với thế giới, tỷ giá và chính sách quản lý vàng.",
};

export default function TrangVangVietNam() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Việt Nam"
        tieuDe="Vàng trong túi tiền người Việt"
        moTa="Người Việt mua vàng bằng đồng, nên lời lãi phụ thuộc cả giá vàng thế giới, tỷ giá USD/VND và chênh lệch của vàng miếng trong nước. Trang này quy đổi giá vàng thế giới ra đồng theo từng năm và đặt cạnh lạm phát, lãi tiết kiệm."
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

// Giá trị theo năm của một chuỗi năm: Map "1996" -> số
const theoNam = (c: ChuoiViMo | null) => new Map((c?.ky ?? []).map((k, i) => [k.slice(0, 4), c!.gt[i]]).filter((x): x is [string, number] => x[1] != null));

async function NoiDung() {
  await connection();
  const [vang, tyGiaNam, lamPhat, laiHuyDong, tyGiaVcb] = await Promise.all([
    layBangVang(),
    layViMo("tt-ty-gia-usd"),
    layViMo("cpi-lam-phat"),
    layViMo("nh-lai-suat-huy-dong"),
    layViMo("tt-ty-gia-vcb-ban"),
  ]);
  const tg = theoNam(tyGiaNam);
  const namTyGiaCuoi = [...tg.keys()].sort().at(-1) ?? "2026";

  // Giá vàng thế giới quy ra đồng/lượng mỗi tháng, dùng tỷ giá bình quân năm (năm chưa có tỷ giá thì dùng năm gần nhất)
  // Bắt đầu từ 1991: trước đó tỷ giá chính thức đổi hàng chục lần trong vài năm (siêu lạm phát cuối thập niên 1980), quy đổi không có ý nghĩa
  const vndThang = chuoi("vang", "1991-01").map((d) => {
    const nam = d.time.slice(0, 4);
    const tyGia = tg.get(nam) ?? tg.get(namTyGiaCuoi)!;
    return { time: d.time, value: Math.round(d.value * tyGia * OZ_MOI_LUONG) };
  });
  // Giá tháng 12 mỗi năm (năm hiện tại: tháng mới nhất)
  const cuoiNam = new Map<string, number>();
  for (const d of vndThang) cuoiNam.set(d.time.slice(0, 4), d.value);
  const nam = [...cuoiNam.keys()].sort();
  const thayDoiNam = nam.slice(1).map((n, i) => ({ nam: n, pt: (cuoiNam.get(n)! / cuoiNam.get(nam[i])! - 1) * 100 }));

  // Tăng trưởng tích luỹ từ cuối 1995 = 100: vàng (đồng), giá cả (CPI), gửi tiết kiệm (lãi huy động bình quân năm)
  const lp = theoNam(lamPhat);
  const hd = theoNam(laiHuyDong);
  const tichLuy: { vang: DuongVang["diem"]; cpi: DuongVang["diem"]; tk: DuongVang["diem"] } = { vang: [], cpi: [], tk: [] };
  let cpi = 100;
  let tk = 100;
  const goc = cuoiNam.get("1995")!;
  for (const n of nam.filter((x) => x >= "1996")) {
    const t = `${n}-12-01`;
    tichLuy.vang.push({ time: t, value: Math.round((cuoiNam.get(n)! / goc) * 1000) / 10 });
    if (lp.has(n)) {
      cpi *= 1 + lp.get(n)! / 100;
      tichLuy.cpi.push({ time: t, value: Math.round(cpi * 10) / 10 });
    }
    if (hd.has(n)) {
      tk *= 1 + hd.get(n)! / 100;
      tichLuy.tk.push({ time: t, value: Math.round(tk * 10) / 10 });
    }
  }
  const vangLan = tichLuy.vang.at(-1)!.value / 100;
  const cpiCuoi = tichLuy.cpi.at(-1);
  const tkCuoi = tichLuy.tk.at(-1);
  const vangCungMocTk = tkCuoi ? tichLuy.vang.find((d) => d.time === tkCuoi.time) : null;

  // Vàng miếng trong nước so với thế giới quy đổi (100 ngày gần nhất)
  const theGioi = vang.lichSu.find((d) => d.ma === "the-gioi");
  const thuongHieu = vang.lichSu.filter((d) => d.ma !== "the-gioi");
  const tgTheoNgay = new Map((theGioi?.diem ?? []).map((p) => [String(p.time), p.value]));
  const chenh = (thuongHieu[0]?.diem ?? [])
    .filter((p) => tgTheoNgay.has(String(p.time)))
    .map((p) => ({ time: String(p.time), value: p.value - tgTheoNgay.get(String(p.time))! }));
  const chenhCuoi = chenh.at(-1);
  const chenhTb = chenh.length ? chenh.reduce((s, x) => s + x.value, 0) / chenh.length : null;
  const vcb = (tyGiaVcb?.ky ?? []).map((k, i) => ({ time: k, value: tyGiaVcb!.gt[i] })).filter((d): d is { time: string; value: number } => d.value != null);
  const tyGia1y = vcb.length > 250 ? (vcb.at(-1)!.value / vcb.at(-251)!.value - 1) * 100 : null;
  const trieu = (x: number) => `${soVn(x / 1e6, 1)} triệu`;

  return (
    <>
      <LuoiSo
        o={[
          { nhan: "Thế giới quy đổi hôm nay", so: trieu(vang.theGioi.vndLuong), phu: "đồng/lượng, chưa thuế phí" },
          {
            nhan: `Chênh lệch ${thuongHieu[0]?.ten ?? "vàng miếng"} – thế giới`,
            so: chenhCuoi ? trieu(chenhCuoi.value) : "—",
            phu: chenhTb != null ? `trung bình ${chenh.length} ngày: ${trieu(chenhTb)}` : "",
          },
          { nhan: "Vàng tính bằng đồng từ cuối 1995", so: `${soVn(vangLan, 1)} lần`, phu: cpiCuoi ? `giá cả (CPI) tăng ${soVn(cpiCuoi.value / 100, 1)} lần tới ${cpiCuoi.time.slice(0, 4)}` : "" },
          { nhan: "Tỷ giá USD Vietcombank bán ra", so: vcb.length ? soVn(vcb.at(-1)!.value) : "—", phu: tyGia1y != null ? `${ptVn(tyGia1y)} trong 1 năm` : "" },
        ]}
      />

      <The
        tieuDe="Giá vàng thế giới tính bằng đồng, 1991 – nay"
        moTa={`Triệu đồng mỗi lượng (1 lượng = ${soVn(OZ_MOI_LUONG, 4)} ounce), quy đổi bằng tỷ giá chính thức bình quân từng năm. Chưa gồm thuế, phí nhập khẩu và chênh lệch vàng miếng, nên thấp hơn giá SJC thực tế. Thang logarit.`}
        nguon={`${NGUON_DAI_HAN.gia}; tỷ giá: ${tyGiaNam?.nguon ?? "World Bank"} qua Mofi.`}
      >
        <BieuDoVangLs duong={[{ ten: "Vàng quy đổi (triệu đ/lượng)", diem: vndThang, kieu: "vung", mau: "--dung" }]} kieuSo="trieu" log cao={380} />
      </The>

      <The
        tieuDe="Vàng, giá cả và gửi tiết kiệm: 100 đồng năm 1995 thành bao nhiêu"
        moTa={
          <>
            Gốc 100 ở cuối năm 1995. Vàng (quy đổi ra đồng) tăng <b className="so text-chu">{soVn(vangLan, 1)} lần</b>
            {cpiCuoi && (
              <>
                , giá cả tăng <b className="so text-chu">{soVn(cpiCuoi.value / 100, 1)} lần</b>
              </>
            )}
            {tkCuoi && vangCungMocTk && (
              <>
                . Gửi tiết kiệm lãi bình quân và gửi lại lãi hằng năm tới {tkCuoi.time.slice(0, 4)} được <b className="so text-chu">{soVn(tkCuoi.value / 100, 1)} lần</b>, cùng
                thời điểm vàng được {soVn(vangCungMocTk.value / 100, 1)} lần
              </>
            )}
            . Chuỗi lãi tiết kiệm của Ngân hàng Thế giới chỉ có tới {tkCuoi?.time.slice(0, 4) ?? "—"}.
          </>
        }
        nguon={`Giá vàng: ${NGUON_DAI_HAN.gia}; lạm phát: ${lamPhat?.nguon ?? ""}; lãi huy động: ${laiHuyDong?.nguon ?? ""} (qua Mofi).`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng (đồng)", diem: tichLuy.vang, mau: "--dung" },
            { ten: "Gửi tiết kiệm", diem: tichLuy.tk, mau: "--san-gia" },
            { ten: "Giá cả (CPI)", diem: tichLuy.cpi, mau: "--chu-phu", dut: true },
          ]}
          kieuSo="so"
          log
          cao={360}
        />
      </The>

      <The
        tieuDe="Lời lỗ mỗi năm của vàng tính bằng đồng và lạm phát Việt Nam"
        moTa="Cột: giá vàng quy đổi cuối năm so với cuối năm trước. Đường: lạm phát bình quân năm. Năm nào cột thấp hơn đường, giữ vàng năm đó bị mất sức mua."
        nguon={`${NGUON_DAI_HAN.gia}; lạm phát: ${lamPhat?.nguon ?? ""} qua Mofi.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng tính bằng đồng (%)", diem: thayDoiNam.map((x) => ({ time: `${x.nam}-07-01`, value: Math.round(x.pt * 10) / 10 })), kieu: "cot" },
            { ten: "Lạm phát Việt Nam (%)", diem: [...lp].map(([n, v]) => ({ time: `${n}-07-01`, value: Math.round(v * 10) / 10 })).sort((a, b) => a.time.localeCompare(b.time)), mau: "--chu" },
          ]}
          kieuSo="%"
          cao={320}
        />
        <div className="mt-4 grid grid-cols-3 gap-2 text-[12px] sm:grid-cols-6 lg:grid-cols-10">
          {[...thayDoiNam].reverse().slice(0, 20).map((x) => (
            <div key={x.nam} className="rounded-xl bg-nen px-2 py-1.5 text-center">
              <p className="text-chu-phu">{x.nam}</p>
              <p className={`so font-semibold ${mauPt(x.pt)}`}>{ptVn(x.pt, 0)}</p>
            </div>
          ))}
        </div>
      </The>

      {chenh.length > 0 && (
        <The
          tieuDe="Vàng miếng trong nước so với thế giới"
          moTa={`Giá bán vàng miếng 1 lượng theo từng thương hiệu và giá thế giới quy đổi theo tỷ giá Vietcombank, ${chenh.length} ngày gần nhất. Biểu đồ dưới là chênh lệch (triệu đồng/lượng) của ${thuongHieu[0]?.ten ?? ""}.`}
          nguon="Bảng giá công khai của các thương hiệu, gold-api.com, Vietcombank; tổng hợp bởi Mofi."
        >
          <BieuDoVangLs
            duong={vang.lichSu.map((d, i) => ({
              ten: d.ten,
              diem: d.diem.map((p) => ({ time: String(p.time), value: p.value })),
              mau: d.ma === "the-gioi" ? "--san-gia" : ["--dung", "--chu", "--tran", "--nhan"][i % 4],
            }))}
            kieuSo="trieu"
            cao={320}
          />
          <div className="mt-6">
            <BieuDoVangLs duong={[{ ten: "Chênh lệch", diem: chenh, kieu: "cot", mau: "--tran" }]} kieuSo="trieu" cao={200} />
          </div>
        </The>
      )}

      {vcb.length > 0 && (
        <The
          tieuDe="Tỷ giá USD bán ra tại Vietcombank"
          moTa="Tỷ giá tăng thì vàng quy đổi ra đồng cũng tăng dù giá thế giới đứng yên. Đây là lý do người giữ vàng ở Việt Nam thường lời hơn tính theo USD."
          nguon={`${tyGiaVcb?.nguon ?? "Vietcombank"} qua Mofi.`}
        >
          <BieuDoVangLs duong={[{ ten: "USD/VND", diem: vcb, mau: "--san-gia" }]} kieuSo="so" cao={260} />
        </The>
      )}

      <The tieuDe="Các mốc chính sách vàng ở Việt Nam" moTa="Vì sao vàng miếng SJC thường đắt hơn thế giới: nguồn cung do Nhà nước quản lý chặt từ 2012.">
        <ol className="relative space-y-4 border-l border-vien pl-5">
          {SU_KIEN_VIET_NAM.map((s) => (
            <li key={s.ngay}>
              <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-nhan" />
              <p className="so text-[13px] text-chu-phu">{s.ngay}</p>
              <p className="font-semibold">{s.ten}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-chu-phu">{s.vi}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-[13px] text-chu-phu">
          Ngân hàng Nhà nước không công bố lượng vàng dự trữ, nên Việt Nam không có trong bảng dự trữ vàng của các nước. Theo Hội đồng Vàng Thế giới, người Việt mua
          khoảng 50 – 60 tấn vàng trang sức, vàng miếng mỗi năm, thuộc nhóm thị trường tiêu thụ lớn ở châu Á.
        </p>
      </The>
    </>
  );
}
