"use client";

import { useState, type ReactNode } from "react";

// Những chữ số vừa đổi thì lăn như đồng hồ cây xăng: tăng lăn lên, giảm lăn xuống.
// So từ phải sang để 9,95 -> 10,00 vẫn khớp đúng hàng; chữ số cũ chỉ là hình vẽ (CSS), sao chép hay đọc màn hình đều ra số mới.
// Ý tưởng tham khảo Lucian UX/UI Prompt #098 (MIT).
function SoLan({ cu, moi, len }: { cu: string; moi: string; len: boolean }) {
  const lech = cu.length - moi.length;
  return [...moi].map((c, i) => {
    const truoc = cu[i + lech];
    if (truoc === undefined || truoc === c || !/\d/.test(c) || !/\d/.test(truoc)) return c;
    return (
      <span key={i} className="lan">
        <span className={len ? "lan-len" : "lan-xuong"} data-cu={truoc}>
          {c}
        </span>
      </span>
    );
  });
}

// Bọc một con số: mỗi khi giá trị đổi thì chớp nền xanh (tăng) hoặc đỏ (giảm) và lăn các chữ số khác trước.
// lan={false}: chỉ chớp, dùng cho bảng có hàng trăm ô cùng đổi một lúc.
export function GiaChop({ gia, children, className = "", lan = true }: { gia: number; children: ReactNode; className?: string; lan?: boolean }) {
  const [truoc, setTruoc] = useState({ gia, chu: children });
  const [doi, setDoi] = useState<{ tang: boolean; cu: ReactNode; lan: number } | null>(null);

  // So với giá lần vẽ trước ngay trong lúc vẽ (cách React khuyên dùng thay cho useEffect)
  if (gia !== truoc.gia) {
    setDoi({ tang: gia > truoc.gia, cu: truoc.chu, lan: (doi?.lan ?? 0) + 1 });
    setTruoc({ gia, chu: children });
  }

  // Đổi key để chạy lại hiệu ứng cả khi cùng chiều với lần trước
  return (
    <span key={doi?.lan ?? 0} className={`${doi ? (doi.tang ? "chop-tang" : "chop-giam") : ""} ${className}`}>
      {lan && doi && typeof doi.cu === "string" && typeof children === "string" ? <SoLan cu={doi.cu} moi={children} len={doi.tang} /> : children}
    </span>
  );
}
