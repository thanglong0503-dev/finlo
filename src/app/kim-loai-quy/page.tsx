import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BieuDoVang } from "@/components/BieuDoVang";
import { BangMo, LuoiMo } from "@/components/KhungCho";
import { usd, vnd } from "@/lib/dinh-dang";
import Link from "next/link";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { ptVn, thangVn } from "@/components/vang/KhoiVang";
import { layBangVang, type ThuongHieuVang } from "@/lib/mofi";
import { chuoi, loiNhuanKep, vangCuoi } from "@/lib/vang-dai-han";

export const metadata: Metadata = {
  title: "Giá vàng hôm nay",
  description: "Giá vàng SJC, vàng nhẫn theo thương hiệu, vàng thế giới quy đổi; lịch sử giá vàng, chu kỳ, vĩ mô, tích sản, khai thác và dự trữ vàng các nước.",
};

const gio = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      })
    : "—";

export default function TrangKimLoaiQuy() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="nhan-muc">Kim loại quý</p>
      <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-[-0.035em] sm:text-[40px]">Giá vàng hôm nay</h1>
      <p className="mt-1 text-chu-phu">Giá mua vào và bán ra theo bảng giá công khai của từng thương hiệu, đơn vị đồng.</p>
      <Suspense
        fallback={
          <>
            <LuoiMo so={4} />
            <BangMo dong={3} />
            <BangMo dong={2} />
          </>
        }
      >
        <NoiDung />
      </Suspense>
    </div>
  );
}

async function NoiDung() {
  await connection();
  const vang = await layBangVang();
  const { theGioi } = vang;
  const cuoi = vangCuoi();

  // Vàng miếng SJC 1 lượng: giá bán thấp nhất giữa các thương hiệu, so với vàng thế giới quy đổi
  const giaMieng = vang.thuongHieu.map((th) => th.gia["mieng-luong"]?.ban).filter((x): x is number => x != null);
  const banThapNhat = giaMieng.length ? Math.min(...giaMieng) : null;
  const chenhTheGioi = banThapNhat != null ? banThapNhat - theGioi.vndLuong : null;

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-vien bg-vien md:grid-cols-4">
        {[
          { nhan: "Vàng thế giới", giaTri: `$${usd(theGioi.usdOz)}`, phu: "USD / ounce" },
          { nhan: "Thế giới quy đổi", giaTri: vnd(theGioi.vndLuong), phu: "đồng / lượng" },
          { nhan: "SJC bán ra thấp nhất", giaTri: banThapNhat != null ? vnd(banThapNhat) : "—", phu: "đồng / lượng" },
          {
            nhan: "Chênh lệch SJC – thế giới",
            giaTri: chenhTheGioi != null ? vnd(chenhTheGioi) : "—",
            phu:
              chenhTheGioi != null
                ? `${((chenhTheGioi / theGioi.vndLuong) * 100).toFixed(1).replace(".", ",")}% so với thế giới`
                : "",
          },
        ].map((o) => (
          <div key={o.nhan} className="bg-nen p-4">
            <p className="text-chu-phu">{o.nhan}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{o.giaTri}</p>
            <p className="text-[11px] text-chu-phu">{o.phu}</p>
          </div>
        ))}
      </div>

      {vang.sanPham.map((sp) => {
        const coGia = vang.thuongHieu.filter((th) => th.gia[sp.ma]);
        if (coGia.length === 0) return null;
        return <BangSanPham key={sp.ma} ten={sp.ten} tuoi={sp.tuoi} ma={sp.ma} thuongHieu={coGia} />;
      })}

      <section className="mt-8">
        <p className="nhan-muc">Lịch sử</p>
        <h2 className="mt-2 text-xl font-bold tracking-[-0.03em]">Giá bán vàng miếng 1 lượng</h2>
        <p className="mt-1 text-chu-phu">Triệu đồng / lượng, giá bán cuối ngày.</p>
        <div className="mt-4 border border-vien p-4 rounded-2xl overflow-hidden">
          <BieuDoVang duong={vang.lichSu.map((d) => ({ ten: d.ten, diem: d.diem }))} />
        </div>
      </section>

      <section className="mt-8 rounded-3xl bg-nen-phu p-5 sm:p-6">
        <p className="nhan-muc">Dài hạn</p>
        <h2 className="mt-2 text-xl leading-[1.25] font-bold tracking-[-0.03em]">Vàng thế giới 10 năm qua</h2>
        <p className="mt-1 text-chu-phu">
          USD/ounce, trung bình tháng. Trung bình tháng {thangVn(cuoi.thang)}: {usd(cuoi.gia)} USD, {ptVn(loiNhuanKep(`${Number(cuoi.thang.slice(0, 4)) - 10}${cuoi.thang.slice(4)}`) ?? 0)}{" "}
          mỗi năm trong 10 năm.
        </p>
        <div className="mt-4">
          <BieuDoVangLs duong={[{ ten: "Vàng", diem: chuoi("vang", `${Number(cuoi.thang.slice(0, 4)) - 10}${cuoi.thang.slice(4)}`), kieu: "vung", mau: "--dung" }]} cao={280} />
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: "/kim-loai-quy/lich-su", ten: "Lịch sử & chu kỳ", mo: "Giá từ 1960, chu kỳ tăng giảm, đỉnh từng năm, sự kiện khiến vàng lập đỉnh" },
          { href: "/kim-loai-quy/vi-mo", ten: "Vĩ mô", mo: "Lợi suất thực, đô la Mỹ, lãi suất Fed, lạm phát, tỷ lệ vàng/bạc, vàng/dầu" },
          { href: "/kim-loai-quy/viet-nam", ten: "Vàng ở Việt Nam", mo: "Giá quy đổi ra đồng từ 1991, so với lạm phát, tiết kiệm, chênh lệch SJC" },
          { href: "/kim-loai-quy/tich-san", ten: "Tích sản vàng", mo: "Mô phỏng mua đều mỗi tháng, giữ bao lâu thì ít lỗ, các đợt giảm sâu" },
          { href: "/kim-loai-quy/khai-thac", ten: "Khai thác & cung cầu", mo: "Sản lượng, trữ lượng từng nước, cung cầu thế giới, chu kỳ mỏ" },
          { href: "/kim-loai-quy/du-tru", ten: "Dự trữ các nước", mo: "Kho vàng từng quốc gia, ngân hàng trung ương mua ròng mỗi năm" },
        ].map((x) => (
          <Link key={x.href} href={x.href} prefetch={false} className="rounded-2xl bg-nen-phu p-5 transition-colors hover:bg-nen-noi">
            <p className="font-semibold">{x.ten}</p>
            <p className="mt-1 text-[13px] text-chu-phu">{x.mo}</p>
          </Link>
        ))}
      </section>

      <section className="mt-8 border-t border-vien pt-6">
        <p className="nhan-muc">Nguồn dữ liệu</p>
        <ul className="mt-3 space-y-1.5 text-chu-phu">
          {vang.thuongHieu.map((th) => (
            <li key={th.ma}>
              <span className="font-medium text-chu">{th.tenDayDu}</span> · cập nhật {gio(th.capNhat)} ·{" "}
              <a href={th.nguon} target="_blank" rel="noopener noreferrer" className="text-nhan hover:underline">
                bảng giá gốc
              </a>
              {th.ghiChu && <span> · {th.ghiChu}</span>}
            </li>
          ))}
          <li>
            Vàng thế giới: gold-api.com (XAU/USD), tỷ giá Vietcombank {vnd(theGioi.tyGia)} đ/USD, quy đổi 1 lượng =
            1,2057 ounce.
          </li>
        </ul>
      </section>
    </>
  );
}

function BangSanPham({
  ten,
  tuoi,
  ma,
  thuongHieu,
}: {
  ten: string;
  tuoi: string;
  ma: string;
  thuongHieu: ThuongHieuVang[];
}) {
  return (
    <section className="mt-8">
      <h2 className="text-[15px] font-semibold">
        {ten} <span className="font-normal text-chu-phu">· tuổi {tuoi}</span>
      </h2>
      <div className="mt-3 overflow-x-auto border border-vien rounded-2xl">
        <table className="w-full">
          <thead className="border-b border-vien text-[12px] font-medium text-chu-phu">
            <tr>
              <th className="px-3 py-2 text-left">Thương hiệu</th>
              <th className="px-3 py-2 text-right">Mua vào</th>
              <th className="px-3 py-2 text-right">Bán ra</th>
              <th className="px-3 py-2 text-right">Chênh lệch</th>
            </tr>
          </thead>
          <tbody>
            {thuongHieu.map((th) => {
              const g = th.gia[ma];
              return (
                <tr key={th.ma} className="border-t border-vien">
                  <td className="px-3 py-2 font-semibold">{th.ten}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.mua != null ? vnd(g.mua) : "—"}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{vnd(g.ban)}</td>
                  <td className="px-3 py-2 text-right text-chu-phu tabular-nums">
                    {g.mua != null ? vnd(g.ban - g.mua) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
