import { ImageResponse } from "next/og";
import finRating from "@/data/fin-rating.json";
import { giaNghin, phanTram, thayDoi } from "@/lib/dinh-dang";
import type { DongRating } from "@/lib/fin-rating";
import { KICH_THUOC, KhungAnh, MAU, layPhong } from "@/lib/anh-chia-se";
import { layBangGia } from "@/lib/mofi";
import { connection } from "next/server";

// Ảnh chia sẻ riêng cho từng mã (dùng cho mọi tab của mã): giá, thay đổi, Fin Rating và định giá
export const alt = "Cổ phiếu trên Finlo";
export const size = KICH_THUOC;
export const contentType = "image/png";

const RATING = finRating.ds as DongRating[];
const TEN_NGANH = finRating.nganh as Record<string, { ten: string }>;

function mauGia(cp: { gia: number; thayDoi: number; tran: number | null; giaSan: number | null }) {
  if (cp.tran && cp.gia >= cp.tran) return MAU.tran;
  if (cp.giaSan && cp.gia <= cp.giaSan) return MAU.san;
  return cp.thayDoi > 0 ? MAU.tang : cp.thayDoi < 0 ? MAU.giam : MAU.dung;
}

function O({ nhan, giaTri, phu, mau }: { nhan: string; giaTri: string; phu?: string; mau?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "22px 26px", borderRadius: 24, background: MAU.nenPhu, border: `1px solid ${MAU.vien}` }}>
      <span style={{ fontSize: 22, color: MAU.chuPhu }}>{nhan}</span>
      <span style={{ fontSize: 44, fontWeight: 800, marginTop: 6, color: mau ?? MAU.chu }}>{giaTri}</span>
      {phu && <span style={{ fontSize: 20, color: MAU.chuPhu, marginTop: 2 }}>{phu}</span>}
    </div>
  );
}

export default async function AnhMa({ params }: { params: Promise<{ ma: string }> }) {
  await connection(); // giá phải là số lúc mở trang, không dựng sẵn
  const ma = (await params).ma.toUpperCase();
  const [bangGia, phong] = await Promise.all([layBangGia().catch(() => null), layPhong()]);
  const cp = bangGia?.coPhieu.find((c) => c.ma === ma);
  const r = RATING.find((d) => d.ma === ma);
  const ten = cp?.ten ?? r?.ten ?? "";
  const san = cp?.san ?? r?.san ?? "";
  const nganh = r?.nganh ? TEN_NGANH[r.nganh]?.ten : cp?.nganh;
  const gia = cp?.gia ?? r?.gia ?? null;
  // Giá đang thấp/cao hơn giá trị ước tính bao nhiêu %, tính trên giá trị (không phải "tiềm năng tăng")
  const lech = r?.giaTri && gia ? (gia / r.giaTri - 1) * 100 : null;
  const phien = bangGia?.phien;

  return new ImageResponse(
    (
      <KhungAnh chuThich={`${phien ? `Giá lúc ${phien.gio} ngày ${phien.ngay.split("-").reverse().join("/")}` : "Giá cuối phiên gần nhất"} · Xem đầy đủ phân tích trên Finlo`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: MAU.nhan, textTransform: "uppercase", letterSpacing: 1 }}>
              {[san, nganh].filter(Boolean).join(" · ") || "Cổ phiếu"}
            </span>
            <span style={{ fontSize: 132, fontWeight: 800, lineHeight: 1.05, letterSpacing: -4, marginTop: 4 }}>{ma}</span>
            <span style={{ display: "block", width: 640, fontSize: 28, color: MAU.chuPhu, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ten}</span>
          </div>
          {cp && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2, color: mauGia(cp) }}>{giaNghin(cp.gia)}</span>
              <span style={{ fontSize: 34, fontWeight: 700, color: mauGia(cp) }}>
                {thayDoi(cp.thayDoi / 1000)} ({phanTram(cp.phanTram)})
              </span>
            </div>
          )}
        </div>
        {r && (
          <div style={{ display: "flex", gap: 18, marginTop: 40 }}>
            <O nhan="Fin Rating" giaTri={`${r.diem.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/10`} phu={`Hạng ${r.hang} / ${finRating.soMa} mã`} mau={MAU.nhan} />
            <O
              nhan="Giá trị ước tính"
              giaTri={r.giaTri ? giaNghin(r.giaTri) : "–"}
              phu={lech === null ? undefined : `Giá đang ${lech <= 0 ? "thấp" : "cao"} hơn ${Math.abs(lech).toLocaleString("vi-VN", { maximumFractionDigits: 0 })}%`}
              mau={lech === null ? undefined : lech <= 0 ? MAU.tang : MAU.giam}
            />
            <O nhan="P/E · P/B" giaTri={[r.pe, r.pb].map((x) => (x === null ? "–" : x.toLocaleString("vi-VN", { maximumFractionDigits: 1 }))).join(" · ")} phu={r.roe === null ? undefined : `ROE ${r.roe.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`} />
          </div>
        )}
      </KhungAnh>
    ),
    { ...KICH_THUOC, fonts: phong },
  );
}
