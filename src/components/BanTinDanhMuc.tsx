"use client";

import Link from "next/link";
import { useState } from "react";
import { ngayNgan } from "@/lib/cuoi-phien";
import { useDanhMuc } from "@/lib/danh-muc";
import { giaNghin, mauTangGiam, phanTram, soNguyen } from "@/lib/dinh-dang";
import { useLamMoi } from "@/lib/lam-moi";
import { useTheoDoi } from "@/lib/theo-doi";
import type { TinDanhMuc, TinMaDanhMuc } from "@/lib/tin-danh-muc";

const TOI_DA = 40;
const tien = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x) >= 1e6 ? `${(Math.abs(x) / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu` : `${soNguyen(Math.abs(x))} đ`}`;
const ty = (trieu: number) => `${(Math.abs(trieu) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tỷ`;

// Bản tin của riêng người dùng: ghép tin máy chủ gửi theo mã với khối lượng, giá vốn đang nằm trong trình duyệt
export function BanTinDanhMuc() {
  const giu = useDanhMuc();
  const theoDoi = useTheoDoi();
  const ma = [...new Set([...giu.map((d) => d.ma), ...theoDoi])].filter((m) => /^[A-Z0-9]{3,10}$/.test(m)).slice(0, TOI_DA);
  const khoa = ma.join(",");
  if (!khoa) return null;
  return <NoiDung key={khoa} khoa={khoa} />;
}

function NoiDung({ khoa }: { khoa: string }) {
  const giu = useDanhMuc();
  const [d, datD] = useState<TinDanhMuc | null>(null);
  const [loi, datLoi] = useState(false);
  useLamMoi(
    async () => {
      try {
        const r = await fetch(`/api/tin-danh-muc?ma=${khoa}`);
        if (!r.ok) throw new Error();
        datD((await r.json()) as TinDanhMuc);
        datLoi(false);
      } catch {
        datLoi(true);
      }
    },
    300_000,
    { taiNgay: true },
  );

  if (!d) return <section className="min-h-40 rounded-2xl bg-nen-phu p-4 text-chu-phu">{loi ? "Chưa lấy được bản tin danh mục, trang sẽ tự thử lại." : "Đang soạn bản tin danh mục…"}</section>;

  const kl = new Map(giu.map((x) => [x.ma, x.kl]));
  const dongGop = d.ds.filter((x) => kl.has(x.ma)).map((x) => ({ ma: x.ma, tien: x.thayDoi * kl.get(x.ma)!, giaTri: x.gia * kl.get(x.ma)! }));
  const tong = dongGop.reduce((s, x) => s + x.tien, 0);
  const homQua = dongGop.reduce((s, x) => s + x.giaTri, 0) - tong;
  const pt = homQua > 0 ? (tong / homQua) * 100 : null;
  const keoLen = dongGop.filter((x) => x.tien > 0).sort((a, b) => b.tien - a.tien).slice(0, 3);
  const keoXuong = dongGop.filter((x) => x.tien < 0).sort((a, b) => a.tien - b.tien).slice(0, 3);
  // Mã đang giữ lên trước, sau đó mã có nhiều điều đáng chú ý
  const diem = (x: TinMaDanhMuc) => (kl.has(x.ma) ? 100 : 0) + x.quyen.length * 5 + x.tinHieu.length * 2 + x.tin.length + (Math.abs(x.nnChuoi) >= 3 ? 2 : 0) + Math.abs(x.phanTram);
  const ds = [...d.ds].sort((a, b) => diem(b) - diem(a));

  return (
    <section className="rounded-2xl bg-nen-phu p-4 sm:p-5">
      <h2 className="text-lg font-bold tracking-[-0.02em]">Bản tin danh mục{d.phien ? ` · phiên ${ngayNgan(d.phien.ngay)}` : ""}</h2>
      {d.phien && (
        <p className="mt-0.5 text-[12px] text-chu-phu">
          {d.phien.dot === "C" ? "Theo giá đóng cửa." : `Đang tính theo giá lúc ${d.phien.gio}; bản đầy đủ có sau khi đóng cửa.`}
        </p>
      )}
      {pt != null && (
        <p className="mt-3 leading-relaxed">
          Danh mục <b className={`so ${mauTangGiam(tong)}`}>{phanTram(pt)}</b> trong phiên ({tien(tong)})
          {d.vnindex != null && (
            <>
              , VN-Index <span className={`so ${mauTangGiam(d.vnindex)}`}>{phanTram(d.vnindex)}</span>. Bạn {Math.abs(pt - d.vnindex) < 0.1 ? "gần bằng thị trường" : pt > d.vnindex ? "tốt hơn thị trường" : "kém thị trường"}
            </>
          )}
          .
          {keoLen.length > 0 && <> Kéo lên nhiều nhất: {keoLen.map((x) => `${x.ma} (${tien(x.tien)})`).join(", ")}.</>}
          {keoXuong.length > 0 && <> Kéo xuống nhiều nhất: {keoXuong.map((x) => `${x.ma} (${tien(x.tien)})`).join(", ")}.</>}
        </p>
      )}

      <ul className="mt-4 divide-y divide-vien">
        {ds.map((x) => (
          <li key={x.ma} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate">
                <Link href={`/co-phieu/${x.ma}`} prefetch={false} className="font-semibold text-nhan hover:underline">
                  {x.ma}
                </Link>
                {!kl.has(x.ma) && <span className="ml-2 text-[12px] text-chu-phu">đang theo dõi</span>}
              </p>
              <p className={`so shrink-0 ${mauTangGiam(x.phanTram)}`}>
                {giaNghin(x.gia)} ({phanTram(x.phanTram)})
              </p>
            </div>
            <div className="mt-1 space-y-1 text-[13px] text-chu-phu">
              {x.quyen.map((q) => (
                <p key={`${q.ngayDKCC}${q.loai}`} className="text-chu">
                  Ngày đăng ký cuối cùng {ngayNgan(q.ngayDKCC)}: {q.tieuDe || "chốt quyền"}
                  {q.tyLeChu && `, ${q.tyLeChu}`}
                </p>
              ))}
              {x.nnRong != null && Math.abs(x.nnRong) >= 100 && (
                <p>
                  Khối ngoại {x.nnRong > 0 ? "mua" : "bán"} ròng <span className="so">{ty(x.nnRong)}</span>
                  {Math.abs(x.nnChuoi) >= 3 && `, phiên thứ ${Math.abs(x.nnChuoi)} liên tiếp`}
                </p>
              )}
              {x.tinHieu.length > 0 && (
                <p>
                  Tín hiệu ({ngayNgan(d.ngayTinHieu)}):{" "}
                  {x.tinHieu.map((t, i) => (
                    <span key={t.ten} title={t.chiTiet} className={t.huong === "tang" ? "text-tang" : t.huong === "giam" ? "text-giam" : ""}>
                      {i > 0 && ", "}
                      {t.ten}
                    </span>
                  ))}
                </p>
              )}
              {x.tin.map((t) => (
                <p key={t.link ?? t.tieuDe} className="line-clamp-2">
                  <span className="so">{ngayNgan(t.ngay)}</span> · {t.nguon}:{" "}
                  {t.link ? (
                    <a href={t.link} target="_blank" rel="noopener noreferrer" className="text-chu hover:text-nhan">
                      {t.tieuDe}
                    </a>
                  ) : (
                    <span className="text-chu">{t.tieuDe}</span>
                  )}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {d.lich.length > 0 && (
        <p className="mt-3 border-t border-vien pt-3 text-[13px] text-chu-phu">
          Lịch chung 2 tuần tới: {d.lich.map((s) => `${ngayNgan(s.ngay)} ${s.tieuDe}${s.duKien ? " (dự kiến)" : ""}`).join("; ")}.
        </p>
      )}
    </section>
  );
}
