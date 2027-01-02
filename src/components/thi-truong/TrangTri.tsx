import type { CSSProperties } from "react";

// Dải sáng trôi rất chậm sau tiêu đề trang: bên nào đông hơn (mã tăng hay mã giảm) thì màu bên đó chiếm phần lớn,
// càng nghiêng về một bên càng rõ. Chỉ dùng dải màu loang có sẵn, không làm mờ (blur) nên nhẹ máy.
export function CucQuang({ tang, giam }: { tang: number; giam: number }) {
  const tyLe = tang + giam ? tang / (tang + giam) : 0.5;
  const nghieng = Math.min(1, Math.abs(tyLe - 0.5) * 4);
  const [chinh, phu] = tyLe >= 0.5 ? ["var(--tang)", "var(--giam)"] : ["var(--giam)", "var(--tang)"];
  return (
    <div
      aria-hidden
      className="cuc-quang"
      style={{ "--chinh": chinh, "--phu": phu, "--dam": 0.6 + nghieng * 0.4, "--dam-phu": 0.45 - nghieng * 0.35 } as CSSProperties}
    >
      <i />
      <i />
      <i />
    </div>
  );
}

export type DoanChu = { t: string; lop?: string };

// Câu hiện dần từ mờ sang rõ, từng chữ một. Máy tính: chạy ngay khi mở trang. Điện thoại: câu nằm dưới màn hình đầu
// nên chờ cuộn tới (dùng chung cơ chế "hien-dan" của ChuyenDong.tsx).
export function ChuSuong({ doan, className = "" }: { doan: DoanChu[]; className?: string }) {
  const tu = doan.map((d) => d.t.split(/(?<= )/));
  const truoc = tu.map((_, k) => tu.slice(0, k).reduce((s, x) => s + x.length, 0));
  return (
    <p className={`suong hien-dan ${className}`}>
      {doan.map((d, k) => (
        <span key={k} className={d.lop}>
          {tu[k].map((chu, i) => (
            <span key={i} className="tu" style={{ "--i": truoc[k] + i } as CSSProperties}>
              {chu}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}
