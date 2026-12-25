import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NhungTradingView } from "@/components/NhungTradingView";
import { DS_NGOAI, laMaMy, maTradingView, NHOM_NGOAI, thongTinSan, timMaNgoai } from "@/lib/nuoc-ngoai";

export function generateStaticParams() {
  return DS_NGOAI.map((x) => ({ ma: x.ma }));
}

const docMa = (s: string) => decodeURIComponent(s).toUpperCase();

export async function generateMetadata({ params }: PageProps<"/co-phieu-nuoc-ngoai/[ma]">): Promise<Metadata> {
  const ma = docMa((await params).ma);
  const x = timMaNgoai(ma);
  // Mã ngoài danh sách vẫn xem được nhưng không đưa lên Google, tránh hàng nghìn trang gần như trống
  if (!x) return { title: `${ma}, cổ phiếu Mỹ`, robots: { index: false } };
  return { title: `${x.ten} (${x.ma}): giá cổ phiếu và biểu đồ`, description: `Giá, biểu đồ, số liệu tài chính và hồ sơ ${x.ten}. ${x.lam}. Niêm yết trên sàn ${thongTinSan(x.san).ten}, ${thongTinSan(x.san).nuoc}.` };
}

export default async function TrangMaNgoai({ params }: PageProps<"/co-phieu-nuoc-ngoai/[ma]">) {
  const ma = docMa((await params).ma);
  const x = timMaNgoai(ma);
  if (!x && !laMaMy(ma)) notFound();
  const tv = x ? maTradingView(x) : ma;
  const san = x ? thongTinSan(x.san) : null;
  const nhom = NHOM_NGOAI.find((n) => n.ds.some((y) => y.ma === ma));
  const laQuy = nhom?.khoa === "quy" || ma === "VNM";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5">
        <Link href="/co-phieu-nuoc-ngoai" className="text-chu-phu hover:text-chu">
          ← Cổ phiếu nước ngoài
        </Link>
      </div>
      <p className="nhan-muc">{san ? `${san.ten}, ${san.nuoc}` : "Sàn Mỹ"}</p>
      <h1 className="mt-1 text-[32px] leading-tight font-bold tracking-[-0.035em] sm:text-[40px]">
        {x?.ten ?? ma} {x && <span className="text-chu-phu">{x.ma}</span>}
      </h1>
      <p className="mt-2 max-w-3xl text-chu-phu">{x ? `${x.lam}.` : "Mã này nằm ngoài danh sách chọn sẵn của Finlo. Nếu khung bên dưới báo không có dữ liệu, hãy kiểm tra lại mã."}</p>

      <div className="mt-6 rounded-3xl bg-nen-phu p-3">
        <NhungTradingView
          loai="advanced-chart"
          tieuDe={`Biểu đồ ${x?.ten ?? ma}`}
          cao={560}
          cauHinh={{ symbol: tv, interval: "D", range: "12M", timezone: "Asia/Ho_Chi_Minh", style: "1", allow_symbol_change: false, hide_side_toolbar: true, save_image: false, withdateranges: true }}
        />
      </div>

      {san && (
        <dl className="mt-4 grid gap-4 rounded-3xl bg-nen-phu p-5 sm:grid-cols-3">
          <div>
            <dt className="text-[12px] text-chu-phu">Giá tính bằng</dt>
            <dd className="mt-1 font-semibold">{san.tien}, {san.tre}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-chu-phu">Giờ giao dịch</dt>
            <dd className="mt-1 font-semibold">{san.gio}</dd>
          </div>
          {x?.goc && (
            <div>
              <dt className="text-[12px] text-chu-phu">Công ty của</dt>
              <dd className="mt-1 font-semibold">{x.goc}</dd>
            </div>
          )}
        </dl>
      )}

      {!laQuy && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="rounded-3xl bg-nen-phu p-3">
            <h2 className="sr-only">Số liệu tài chính</h2>
            <NhungTradingView loai="financials" tieuDe={`Số liệu tài chính ${x?.ten ?? ma}`} cao={560} cauHinh={{ symbol: tv, displayMode: "regular" }} />
          </section>
          <section className="rounded-3xl bg-nen-phu p-3">
            <h2 className="sr-only">Hồ sơ công ty</h2>
            <NhungTradingView loai="symbol-profile" tieuDe={`Hồ sơ ${x?.ten ?? ma}`} cao={560} cauHinh={{ symbol: tv }} />
          </section>
        </div>
      )}

      {nhom && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Cùng nhóm {nhom.ten}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {nhom.ds
              .filter((y) => y.ma !== ma)
              .map((y) => (
                <Link key={y.ma} href={`/co-phieu-nuoc-ngoai/${y.ma}`} prefetch={false} className="inline-flex h-9 items-center rounded-full bg-nen-phu px-4 text-[13px] font-semibold hover:bg-nen-noi">
                  {y.ten}
                </Link>
              ))}
          </div>
        </section>
      )}
      <p className="mt-8 max-w-3xl text-[13px] text-chu-phu">
        {x?.goc && san && `Bản niêm yết ở ${san.nuoc}, giá khác giá trên sàn ở nước nhà nếu có. `}
        Chỉ để theo dõi thông tin, không phải khuyến nghị mua bán. Finlo không nhận đặt lệnh.
      </p>
    </div>
  );
}
