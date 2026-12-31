"use client";

import { useEffect, useState } from "react";
import { type DongLoc, type GoiBoLoc, moGoi } from "@/lib/bo-loc";

// P/E, ROE, cổ tức… của mọi mã, dùng cho ngăn xem nhanh và khay so sánh ở Bảng giá.
// Tải một lần khi cần tới (khoảng 85 KB), giữ lại suốt lúc còn mở trang.
let dangTai: Promise<Map<string, DongLoc>> | null = null;

function tai() {
  dangTai ??= fetch("/api/bo-loc?gon=1")
    .then(async (r) => {
      if (!r.ok) throw new Error();
      return new Map(moGoi((await r.json()) as GoiBoLoc).map((d) => [d.ma, d]));
    })
    .catch((e) => {
      dangTai = null; // lần mở sau thử lại
      throw e;
    });
  return dangTai;
}

export function useTaiChinhGon() {
  const [kq, setKq] = useState<Map<string, DongLoc> | null>(null);
  useEffect(() => {
    let huy = false;
    tai().then(
      (m) => !huy && setKq(m),
      () => {},
    );
    return () => {
      huy = true;
    };
  }, []);
  return kq;
}
