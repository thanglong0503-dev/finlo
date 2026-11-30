// Khung ảnh chia sẻ (Open Graph 1200×630) khi dán link Finlo lên Zalo, Facebook, Telegram.
// Phông Inter để trong assets/font (giấy phép OFL) vì phông mặc định của next/og không có dấu tiếng Việt.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

export const KICH_THUOC = { width: 1200, height: 630 };
export const MAU = { nen: "#000000", nenPhu: "#111214", vien: "#26282c", chu: "#ffffff", chuPhu: "#9a9ca3", nhan: "#19C26B", tang: "#25c26e", giam: "#f0506e", dung: "#e3b341", tran: "#c084fc", san: "#22d3ee" };

let phong: Promise<{ name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" }[]> | null = null;
export function layPhong() {
  phong ??= Promise.all(
    ([
      ["Inter-Regular.ttf", 400],
      ["Inter-Bold.ttf", 700],
      ["Inter-ExtraBold.ttf", 800],
    ] as const).map(async ([tep, weight]) => ({
      name: "Inter",
      data: await readFile(join(process.cwd(), "assets/font", tep)),
      weight,
      style: "normal" as const,
    })),
  );
  return phong;
}

export function LogoFL({ co = 56 }: { co?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: co * 0.3 }}>
      <div
        style={{
          display: "flex",
          width: co,
          height: co,
          borderRadius: co * 0.24,
          background: MAU.nen,
          border: `2px solid ${MAU.vien}`,
          alignItems: "center",
          justifyContent: "center",
          fontSize: co * 0.5,
          fontWeight: 800,
          letterSpacing: -1,
        }}
      >
        <span style={{ color: MAU.chu }}>F</span>
        <span style={{ color: MAU.nhan }}>L</span>
      </div>
      <span style={{ fontSize: co * 0.55, fontWeight: 800, color: MAU.chu }}>Finlo</span>
    </div>
  );
}

// Khung chung: logo trên trái, địa chỉ web trên phải, nội dung ở giữa, dòng chú thích dưới cùng
export function KhungAnh({ children, chuThich }: { children: ReactNode; chuThich: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: MAU.nen,
        color: MAU.chu,
        fontFamily: "Inter",
        padding: "52px 64px",
        position: "relative",
      }}
    >
      {/* Vệt sáng xanh ở góc, điểm nhấn của thương hiệu */}
      <div
        style={{
          position: "absolute",
          right: -220,
          top: -260,
          width: 640,
          height: 640,
          borderRadius: 640,
          background: "radial-gradient(circle, rgba(25,194,107,0.28) 0%, rgba(25,194,107,0) 70%)",
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <LogoFL />
        <span style={{ fontSize: 26, color: MAU.chuPhu }}>finlo.id.vn</span>
      </div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ display: "flex", fontSize: 22, color: MAU.chuPhu }}>{chuThich}</div>
    </div>
  );
}
