import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo, LuoiMo } from "@/components/KhungCho";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { DauTrang, LuoiSo, ptVn, soVn, The } from "@/components/vang/KhoiVang";
import { layBangVang } from "@/lib/mofi";
import { MUC, mucCua, THANH_PHAN, tinhNhietKe } from "@/lib/vang-nhiet-ke";

export const metadata: Metadata = {
  title: "Nhiệt kế cơn sốt vàng Việt Nam: thị trường đang lạnh hay sốt",
  description: "Chấm điểm 0 – 100 mỗi ngày độ nóng của thị trường vàng trong nước từ chênh lệch với thế giới, chênh lệch mua bán, đà tăng giá và vàng thế giới.",
};

export default function TrangNhietKe() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Nhiệt kế"
        tieuDe="Thị trường vàng đang lạnh hay đang sốt"
        moTa="Khi người Việt đổ xô mua vàng, dấu hiệu hiện ra trước tiên ở giá: vàng trong nước bỏ xa thế giới, tiệm vàng nới chênh lệch mua bán, giá tăng dồn dập. Finlo gộp các dấu hiệu đó thành một điểm từ 0 (lạnh) tới 100 (sốt), cập nhật mỗi ngày."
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

const ngayVn = (n: string) => `${n.slice(8, 10)}/${n.slice(5, 7)}/${n.slice(0, 4)}`;

async function NoiDung() {
  await connection();
  const vang = await layBangVang();
  const nk = tinhNhietKe(vang);
  if (!nk.cuoi) return <p className="mt-6 text-chu-phu">Chưa đủ dữ liệu để chấm điểm.</p>;
  const c = nk.cuoi;
  const muc = mucCua(c.diem);
  const truoc = (soNgay: number) => {
    const moc = new Date(new Date(c.ngay).getTime() - soNgay * 864e5).toISOString().slice(0, 10);
    return [...nk.chuoi].reverse().find((d) => d.ngay <= moc) ?? null;
  };
  const t7 = truoc(7);
  const t30 = truoc(30);
  const caoNhat = nk.chuoi.reduce((a, b) => (b.diem > a.diem ? b : a));
  const thapNhat = nk.chuoi.reduce((a, b) => (b.diem < a.diem ? b : a));

  return (
    <>
      <section className="mt-6 rounded-3xl bg-nen-phu p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] text-chu-phu">Điểm ngày {ngayVn(c.ngay)}</p>
            <p className="so mt-1 text-[56px] leading-none font-bold tracking-[-0.04em]" style={{ color: `var(${muc.mau})` }}>
              {c.diem}
            </p>
            <p className="mt-2 text-xl leading-[1.25] font-bold">{muc.ten}</p>
            <p className="mt-1 max-w-xl text-chu-phu">{muc.mo}</p>
          </div>
          <div className="text-right text-[13px] text-chu-phu">
            {t7 && <p>7 ngày trước: <b className="so text-chu">{t7.diem}</b> ({mucCua(t7.diem).ten})</p>}
            {t30 && <p>30 ngày trước: <b className="so text-chu">{t30.diem}</b> ({mucCua(t30.diem).ten})</p>}
          </div>
        </div>
        {/* Thang 5 mức với kim chỉ điểm hiện tại */}
        <div className="relative mt-6">
          <div className="flex h-3 overflow-hidden rounded-full">
            {MUC.map((m) => (
              <span key={m.ten} className="h-full flex-1" style={{ background: `var(${m.mau})`, opacity: m.ten === muc.ten ? 1 : 0.35 }} />
            ))}
          </div>
          <span className="absolute -top-1.5 h-6 w-1 -translate-x-1/2 rounded-full bg-chu" style={{ left: `${c.diem}%` }} />
          <div className="mt-2 flex text-[12px] text-chu-phu">
            {MUC.map((m) => (
              <span key={m.ten} className="flex-1">
                {m.ten}
              </span>
            ))}
          </div>
        </div>
      </section>

      <LuoiSo
        o={THANH_PHAN.map((tp) => {
          const so = c.so[tp.ma];
          const d = c.con[tp.ma];
          return {
            nhan: tp.ten,
            so: so == null ? "—" : tp.ma === "chenh" || tp.ma === "muaBan" ? `${soVn(so, 1)}%` : ptVn(so, 1),
            phu: d == null ? "chưa có số liệu" : `${soVn(d, 0)}/100 điểm · trọng số ${tp.trongSo}%`,
          };
        })}
      />

      <The
        tieuDe="Điểm nhiệt kế theo ngày"
        moTa={`Từ ${ngayVn(nk.chuoi[0].ngay)}: cao nhất ${caoNhat.diem} ngày ${ngayVn(caoNhat.ngay)}, thấp nhất ${thapNhat.diem} ngày ${ngayVn(thapNhat.ngay)}. Finlo lưu giá mỗi ngày nên đường này dài dần theo thời gian.`}
        nguon="Bảng giá công khai của các thương hiệu, gold-api.com, Vietcombank (tổng hợp qua Mofi); giá vàng thế giới theo tháng: Ngân hàng Thế giới. Finlo tính."
      >
        <BieuDoVangLs duong={[{ ten: "Điểm", diem: nk.chuoi.map((d) => ({ time: d.ngay, value: d.diem })), kieu: "vung", mau: muc.mau }]} kieuSo="so" cao={300} />
      </The>

      <The tieuDe="Các thành phần theo ngày" moTa="Mỗi đường là một dấu hiệu, tính bằng phần trăm.">
        <BieuDoVangLs
          duong={[
            { ten: "Chênh lệch trong nước – thế giới", diem: nk.chuoi.flatMap((d) => (d.so.chenh == null ? [] : [{ time: d.ngay, value: Math.round(d.so.chenh * 10) / 10 }])), mau: "--giam" },
            { ten: "Đà tăng 30 ngày", diem: nk.chuoi.flatMap((d) => (d.so.da == null ? [] : [{ time: d.ngay, value: Math.round(d.so.da * 10) / 10 }])), mau: "--dung" },
            { ten: "Độ nóng thế giới", diem: nk.chuoi.flatMap((d) => (d.so.theGioi == null ? [] : [{ time: d.ngay, value: Math.round(d.so.theGioi * 10) / 10 }])), mau: "--san-gia" },
            ...(nk.soNgayMuaBan >= 5
              ? [{ ten: "Chênh lệch mua – bán", diem: nk.chuoi.flatMap((d) => (d.so.muaBan == null ? [] : [{ time: d.ngay, value: Math.round(d.so.muaBan * 10) / 10 }])), mau: "--chu" }]
              : []),
          ]}
          kieuSo="%"
          cao={300}
        />
      </The>

      <The tieuDe="Cách chấm điểm">
        <div className="space-y-4">
          {THANH_PHAN.map((tp) => (
            <div key={tp.ma}>
              <p className="font-semibold">
                {tp.ten} <span className="font-normal text-chu-phu">· trọng số {tp.trongSo}%</span>
              </p>
              <p className="mt-0.5 text-[13px] text-chu-phu">
                {tp.mo} {soVn(tp.moc[0])}% trở xuống là 0 điểm, {soVn(tp.moc[1])}% trở lên là 100 điểm.
              </p>
            </div>
          ))}
        </div>
        <ul className="mt-5 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-chu-phu">
          <li>
            Chênh lệch mua – bán chỉ có từ khi Finlo bắt đầu tự lưu giá mua vào ({nk.soNgayMuaBan} ngày); những ngày thiếu thì điểm tính trên các thành phần còn lại.
          </li>
          <li>Nhiệt kế đo tâm lý thị trường trong nước, không phải tín hiệu mua bán. Lúc sốt, giá vẫn có thể tăng tiếp một thời gian.</li>
          <li>
            Đầu 2024, chênh lệch vàng miếng có lúc gần 20 triệu đồng một lượng. Khi Nhà nước đấu thầu rồi bán vàng qua ngân hàng (4 – 6/2024), chênh lệch thu hẹp
            nhanh và người mua lúc cao điểm chịu thiệt dù giá thế giới vẫn tăng.
          </li>
        </ul>
      </The>
    </>
  );
}
