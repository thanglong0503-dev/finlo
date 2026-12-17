// Khối giao diện dùng chung cho các trang vàng (server component, không cần JS phía trình duyệt)

export function DauTrang({ nhan, tieuDe, moTa }: { nhan: string; tieuDe: string; moTa: string }) {
  return (
    <>
      <p className="nhan-muc">{nhan}</p>
      <h1 className="mt-2 text-[32px] leading-[1.2] font-bold tracking-[-0.035em] sm:text-[40px]">{tieuDe}</h1>
      <p className="mt-2 max-w-3xl text-chu-phu">{moTa}</p>
    </>
  );
}

export function The({ tieuDe, moTa, nguon, children, className = "" }: { tieuDe?: string; moTa?: React.ReactNode; nguon?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mt-6 rounded-3xl bg-nen-phu p-5 sm:p-6 ${className}`}>
      {tieuDe && <h2 className="text-xl leading-[1.25] font-bold tracking-[-0.03em]">{tieuDe}</h2>}
      {moTa && <div className="mt-1 text-chu-phu">{moTa}</div>}
      <div className={tieuDe || moTa ? "mt-4" : ""}>{children}</div>
      {nguon && <p className="mt-3 text-[12px] text-chu-phu">Nguồn: {nguon}</p>}
    </section>
  );
}

export function LuoiSo({ o }: { o: { nhan: string; so: string; phu?: string; mau?: string }[] }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
      {o.map((x) => (
        <div key={x.nhan} className="rounded-2xl bg-nen-phu p-4">
          <p className="text-[13px] text-chu-phu">{x.nhan}</p>
          <p className={`so mt-1 text-[22px] leading-tight font-bold tracking-[-0.02em] ${x.mau ?? ""}`}>{x.so}</p>
          {x.phu && <p className="mt-0.5 text-[12px] text-chu-phu">{x.phu}</p>}
        </div>
      ))}
    </div>
  );
}

// Biểu đồ thanh ngang thuần CSS: tên, thanh tỷ lệ theo giá trị lớn nhất, số
export function CotNgang({
  ds,
  dinhDang,
  phu,
}: {
  ds: { ten: string; gt: number; noiBat?: boolean; ghiChu?: string }[];
  dinhDang: (x: number) => string;
  phu?: (i: number) => string | null;
}) {
  const max = Math.max(...ds.map((d) => Math.abs(d.gt)));
  return (
    <div className="space-y-2">
      {ds.map((d, i) => (
        <div key={d.ten} className="grid grid-cols-[minmax(92px,150px)_1fr_auto] items-center gap-3 text-[13px]">
          <span className={`truncate ${d.noiBat ? "font-semibold text-chu" : "text-chu-phu"}`} title={d.ten}>
            {d.ten}
          </span>
          <span className="h-2.5 rounded-full bg-nen">
            <span
              className={`block h-full rounded-full ${d.gt < 0 ? "bg-giam" : d.noiBat ? "bg-nhan" : "bg-chu/70"}`}
              style={{ width: `${Math.max(1.5, (Math.abs(d.gt) / max) * 100)}%` }}
            />
          </span>
          <span className="so text-right font-semibold">
            {dinhDang(d.gt)}
            {phu?.(i) && <span className="ml-1.5 font-normal text-chu-phu">{phu(i)}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export const soVn = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
export const ptVn = (x: number, le = 1) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${soVn(Math.abs(x), le)}%`;
export const mauPt = (x: number) => (x > 0 ? "text-tang" : x < 0 ? "text-giam" : "text-chu-phu");
export const thangVn = (t: string) => `${t.slice(5, 7)}/${t.slice(0, 4)}`;
