import { ImageResponse } from "next/og";
import { KICH_THUOC, KhungAnh, MAU, layPhong } from "@/lib/anh-chia-se";

// Ảnh chia sẻ mặc định cho mọi trang không có ảnh riêng
export const alt = "Finlo — Nền tảng theo dõi đa lớp tài sản";
export const size = KICH_THUOC;
export const contentType = "image/png";

const NHOM = ["Chứng khoán", "Định giá", "Fin Rating", "Tiền số", "Vàng", "Vĩ mô"];

export default async function AnhChiaSe() {
  return new ImageResponse(
    (
      <KhungAnh chuThich="Miễn phí · Dữ liệu cập nhật mỗi phút trong phiên">
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, fontWeight: 800, lineHeight: 1.15, letterSpacing: -2 }}>
          <span>Mọi lớp tài sản,</span>
          <span style={{ color: MAU.nhan }}>một nơi theo dõi.</span>
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 30, color: MAU.chuPhu }}>
          Bảng giá, phân tích và định giá cổ phiếu Việt Nam, tiền số, vàng.
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 34 }}>
          {NHOM.map((n) => (
            <div key={n} style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: MAU.nenPhu, border: `1px solid ${MAU.vien}`, fontSize: 24, fontWeight: 700 }}>
              {n}
            </div>
          ))}
        </div>
      </KhungAnh>
    ),
    { ...KICH_THUOC, fonts: await layPhong() },
  );
}
