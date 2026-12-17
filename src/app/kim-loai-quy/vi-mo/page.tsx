import type { Metadata } from "next";
import { DauTrang, LuoiSo, soVn, The, thangVn } from "@/components/vang/KhoiVang";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { chiSoHoa, chuoi, cuoiCung, NGUON_DAI_HAN, soCungKy, tuongQuan, tyLe, vangCuoi } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "Vàng và vĩ mô: lãi suất thực, đô la Mỹ, lạm phát, Fed",
  description: "Giá vàng so với lợi suất thực 10 năm, chỉ số USD, lãi suất Fed, lạm phát Mỹ, tỷ lệ vàng/bạc và vàng/dầu từ 1960.",
};

const tbChuoi = (d: { value: number }[]) => d.reduce((s, x) => s + x.value, 0) / d.length;

export default function TrangViMoVang() {
  const cuoi = vangCuoi();
  const rThuc = tuongQuan("vang", "loiSuatThuc", "2003-01");
  const rThucTruoc = tuongQuan("vang", "loiSuatThuc", "2003-01", "2021-12");
  const rUsd = tuongQuan("vang", "chiSoUsd", "2006-01");
  const thuc = cuoiCung("loiSuatThuc");
  const fed = cuoiCung("laiSuatFed");
  const usd = cuoiCung("chiSoUsd");
  const lamPhat = soCungKy("cpiMy");
  const lpCuoi = lamPhat[lamPhat.length - 1];
  const vb = tyLe("bac");
  const vd = tyLe("dau", "1971-01");
  const vbCuoi = vb[vb.length - 1];
  const vdCuoi = vd[vd.length - 1];
  const tbVb = tbChuoi(vb.filter((d) => d.time >= "1971"));
  const tbVd = tbChuoi(vd);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Vĩ mô"
        tieuDe="Những gì thực sự kéo giá vàng"
        moTa="Vàng không trả lãi, không chia cổ tức. Vì thế giá vàng phụ thuộc vào chi phí cơ hội của việc giữ vàng (lãi suất thực), sức mạnh của đồng đô la, lạm phát và nhu cầu trú ẩn. Các biểu đồ dưới đây đặt giá vàng cạnh từng yếu tố, theo số liệu hằng tháng."
      />

      <LuoiSo
        o={[
          { nhan: "Lợi suất thực 10 năm Mỹ", so: thuc ? `${soVn(thuc.gt, 2)}%` : "—", phu: thuc ? `trung bình ${thangVn(thuc.thang)}` : "" },
          { nhan: "Lãi suất Fed", so: fed ? `${soVn(fed.gt, 2)}%` : "—", phu: fed ? `trung bình ${thangVn(fed.thang)}` : "" },
          { nhan: "Lạm phát Mỹ", so: lpCuoi ? `${soVn(lpCuoi.value, 1)}%` : "—", phu: lpCuoi ? `so cùng kỳ, ${thangVn(lpCuoi.time.slice(0, 7))}` : "" },
          { nhan: "Tỷ lệ vàng / bạc", so: `${soVn(vbCuoi.value, 1)} lần`, phu: `trung bình từ 1971: ${soVn(tbVb, 0)} lần` },
        ]}
      />

      <The
        tieuDe="Vàng và lợi suất thực 10 năm của Mỹ"
        moTa={
          <>
            Lợi suất thực là lãi trái phiếu chính phủ Mỹ sau khi trừ lạm phát kỳ vọng. Lợi suất thực càng cao, giữ vàng càng thiệt, nên trục trái được{" "}
            <b className="text-chu">đảo ngược</b>: đường xanh đi lên nghĩa là lợi suất thực giảm. Giai đoạn 2003 – 2021 hệ số tương quan là{" "}
            <b className="so text-chu">{soVn(rThucTruoc.r, 2)}</b>: hai đường đi ngược chiều rất rõ. Từ 2022 mối liên hệ này bị phá vỡ: lợi suất thực tăng mạnh nhưng
            vàng vẫn lên vì ngân hàng trung ương mua kỷ lục, nên tính cả giai đoạn tới nay tương quan chỉ còn{" "}
            <b className="so text-chu">{soVn(rThuc.r, 2)}</b>.
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; lợi suất thực: FRED DFII10.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng (USD/oz)", diem: chuoi("vang", "2003-01"), mau: "--dung" },
            { ten: "Lợi suất thực 10 năm (%)", diem: chuoi("loiSuatThuc", "2003-01"), mau: "--san-gia", truc: "trai" },
          ]}
          kieuSoTrai="%"
          daoTrai
          cao={380}
        />
      </The>

      <The
        tieuDe="Vàng và đồng đô la Mỹ"
        moTa={
          <>
            Vàng định giá bằng USD nên USD mạnh lên thì vàng thường đắt hơn với người mua ngoài Mỹ. Chỉ số USD rộng (so với rổ tiền tệ đối tác thương mại, gốc 100 năm
            2006) hiện ở <b className="so text-chu">{usd ? soVn(usd.gt, 1) : "—"}</b>. Tương quan với vàng từ 2006 là <b className="so text-chu">{soVn(rUsd.r, 2)}</b>: về dài hạn cả hai cùng đi lên, quan hệ ngược
            chiều chủ yếu thấy trong từng đợt ngắn (USD tăng vọt năm 2008, 2014 – 2015, 2022 thì vàng giảm).
          </>
        }
        nguon={`${NGUON_DAI_HAN.gia}; chỉ số USD: FRED DTWEXBGS.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng (USD/oz)", diem: chuoi("vang", "2006-01"), mau: "--dung" },
            { ten: "Chỉ số USD rộng", diem: chuoi("chiSoUsd", "2006-01"), mau: "--chu-phu", truc: "trai" },
          ]}
          kieuSoTrai="so"
          cao={360}
        />
      </The>

      <The
        tieuDe="Vàng và lãi suất Fed từ 1971"
        moTa="Hai thị trường giá xuống dài nhất (1980 – 1999 và 2011 – 2015) đều bắt đầu khi Fed thắt chặt mạnh tay. Hai siêu chu kỳ tăng (thập niên 1970 và 2001 – 2011) diễn ra khi lãi suất thấp hơn lạm phát."
        nguon={`${NGUON_DAI_HAN.gia}; lãi suất Fed: FRED FEDFUNDS.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng (USD/oz, thang log)", diem: chuoi("vang", "1971-01"), mau: "--dung" },
            { ten: "Lãi suất Fed (%)", diem: chuoi("laiSuatFed", "1971-01"), mau: "--san-gia", truc: "trai" },
          ]}
          log
          kieuSoTrai="%"
          cao={380}
        />
      </The>

      <The
        tieuDe="Lạm phát Mỹ và tăng giảm của vàng trong 12 tháng"
        moTa="Cột là giá vàng thay đổi so với cùng kỳ năm trước; đường là lạm phát Mỹ. Vàng dao động mạnh hơn lạm phát nhiều lần, nên giữ vàng chống lạm phát chỉ đúng trong dài hạn, không đúng từng năm."
        nguon={`${NGUON_DAI_HAN.gia}; CPI: FRED CPIAUCSL.`}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng so cùng kỳ (%)", diem: soCungKy("vang", "1972-01"), kieu: "cot" },
            { ten: "Lạm phát Mỹ (%)", diem: soCungKy("cpiMy", "1972-01"), mau: "--chu" },
          ]}
          kieuSo="%"
          cao={340}
        />
      </The>

      <div className="grid gap-x-6 md:grid-cols-2">
        <The
          tieuDe="Tỷ lệ vàng / bạc"
          moTa={
            <>
              Một ounce vàng đổi được <b className="so text-chu">{soVn(vbCuoi.value, 1)}</b> ounce bạc. Tỷ lệ cao (trên 80) thường là lúc bạc rẻ tương đối; mức
              trung bình từ 1971 là {soVn(tbVb, 0)}.
            </>
          }
          nguon={NGUON_DAI_HAN.gia}
        >
          <BieuDoVangLs duong={[{ ten: "Vàng / bạc", diem: vb, mau: "--chu" }]} kieuSo="lan" vach={{ gia: Math.round(tbVb), ten: "TB" }} cao={280} />
        </The>
        <The
          tieuDe="Tỷ lệ vàng / dầu Brent"
          moTa={
            <>
              Một ounce vàng mua được <b className="so text-chu">{soVn(vdCuoi.value, 1)}</b> thùng dầu, trung bình từ 1971 là {soVn(tbVd, 0)}. Tỷ lệ vọt lên khi kinh tế
              lo suy thoái (dầu giảm, vàng giữ giá), như năm 2020.
            </>
          }
          nguon={NGUON_DAI_HAN.gia}
        >
          <BieuDoVangLs duong={[{ ten: "Vàng / dầu", diem: vd, mau: "--san-gia" }]} kieuSo="lan" vach={{ gia: Math.round(tbVd), ten: "TB" }} cao={280} />
        </The>
      </div>

      <The
        tieuDe="Vàng, bạc, bạch kim từ năm 2000"
        moTa={`Quy về 100 tại tháng 1/2000 để so tốc độ tăng. Giá ${thangVn(cuoi.thang)}: vàng ${soVn(cuoi.gia)} USD/oz, bạc ${soVn(cuoiCung("bac")?.gt ?? 0, 1)} USD/oz, bạch kim ${soVn(cuoiCung("bachKim")?.gt ?? 0)} USD/oz.`}
        nguon={NGUON_DAI_HAN.gia}
      >
        <BieuDoVangLs
          duong={[
            { ten: "Vàng", diem: chiSoHoa("vang", "2000-01"), mau: "--dung" },
            { ten: "Bạc", diem: chiSoHoa("bac", "2000-01"), mau: "--chu-phu" },
            { ten: "Bạch kim", diem: chiSoHoa("bachKim", "2000-01"), mau: "--san-gia" },
          ]}
          kieuSo="so"
          log
          cao={360}
        />
      </The>
    </div>
  );
}
