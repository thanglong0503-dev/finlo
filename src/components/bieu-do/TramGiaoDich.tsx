"use client";

import Link from "next/link";
import { apDungGoi } from "@/lib/gia-truc-tiep-chung";
import { dangTrucTiep, useGiaTrucTiep } from "@/lib/gia-truc-tiep";
import { useLamMoi } from "@/lib/lam-moi";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BieuDoTuongTac, type Nguon } from "@/components/bieu-do/BieuDoTuongTac";
import { DanhSachMa } from "@/components/bieu-do/DanhSachMa";
import { BangSoLenh, useThiTruongTienSo } from "@/components/bieu-do/SoLenhTienSo";
import { ThongTinCoPhieu } from "@/components/bieu-do/ThongTinCoPhieu";
import { GiaChop } from "@/components/GiaChop";
import { NhungFireAnt } from "@/components/NhungFireAnt";
import { dinhDangGia, gon, kiemTraCap, soLe, TrangThaiKetNoi } from "@/lib/binance";
import type { NenCB } from "@/lib/chi-bao";
import type { BangGia, TienSoTop } from "@/lib/mofi";

// Trạm biểu đồ: biểu đồ tương tác | khung thông tin (sổ lệnh hoặc thông số cổ phiếu) | danh sách mã.
// Đổi mã ngay trên trang (không tải lại), đường dẫn cập nhật để chia sẻ được.
// Mã chứng khoán không có trong bảng giá cổ phiếu: hợp đồng tương lai, chứng quyền hoặc quỹ ETF
const loaiKhac = (ma: string) =>
  /^(VN30|V100)F[12][MQ]$/.test(ma) ? "Hợp đồng tương lai" : /^C[A-Z0-9]{3}\d{4}$/.test(ma) ? "Chứng quyền" : "Quỹ ETF";
// Chỉ số không có sổ lệnh
const laChiSo = (ma: string) => /INDEX$|^(VN30|VN100|VNMID|VNSML|VNALL|VNX50|HNX|HNX30|UPCOM)$/.test(ma);

export function TramGiaoDich({ nguonDau, maDau, logo = {} }: { nguonDau: Nguon; maDau: string; logo?: Record<string, string> }) {
  const [nguon, setNguon] = useState<Nguon>(nguonDau);
  const [ma, setMa] = useState(maDau);
  const [bangGia, setBangGia] = useState<BangGia | null>(null);
  const [tienSo, setTienSo] = useState<TienSoTop[] | null>(null);
  const [nen, setNen] = useState<{ ma: string; ds: NenCB[] } | null>(null);
  const [coCap, setCoCap] = useState<boolean | null>(null);
  const [khungCK, setKhungCK] = useState<"so-lenh" | "thong-so">("so-lenh");

  // Bảng giá cổ phiếu làm mới mỗi phút (giá trong danh sách và khung thông tin chớp khi đổi)
  // Tải ngay khi mở; sau đó chỉ làm mới khi tab đang mở và trong giờ giao dịch
  // Giá trực tiếp từ máy chủ; đang nhận thì bỏ lượt hỏi định kỳ
  useGiaTrucTiep((goi) => setBangGia((b) => (b ? apDungGoi(b, goi) : b)), bangGia?.phien ?? null);
  useLamMoi(
    () => {
      if (dangTrucTiep()) return;
      fetch("/api/bang-gia")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: BangGia | null) => d && setBangGia(d))
        .catch(() => {});
    },
    60_000,
    { taiNgay: true },
  );

  useEffect(() => {
    fetch("/api/tien-so")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: TienSoTop[] | null) => d && setTienSo(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (nguon !== "ts") return;
    let huy = false;
    kiemTraCap(ma).then((co) => {
      if (!huy) setCoCap(co);
    });
    return () => {
      huy = true;
    };
  }, [nguon, ma]);

  const khiChon = useCallback((n: Nguon, m: string) => {
    setNguon(n);
    setMa(m);
    setCoCap(null);
    window.history.replaceState(null, "", `/bieu-do?loai=${n}&ma=${m}`);
  }, []);
  const khiCoNen = useCallback((ds: NenCB[]) => setNen({ ma, ds }), [ma]);

  const thiTruong = useThiTruongTienSo(ma, nguon === "ts" && coCap === true);
  const cp = bangGia?.coPhieu.find((c) => c.ma === ma) ?? null;
  const ts = tienSo?.find((x) => x.ma === ma);
  // Giá trong phiên cho cây nến hôm nay (chỉ khi có ảnh chụp phiên); giữ nguyên đối tượng khi số liệu không đổi
  const ngayPhien = bangGia?.phien?.ngay;
  const giaCp = cp?.gia;
  const thamChieuCp = cp?.thamChieu;
  const klCp = cp?.khoiLuong;
  const phienCK = useMemo(
    () =>
      ngayPhien && giaCp != null && thamChieuCp != null && klCp != null
        ? { ngay: ngayPhien, gia: giaCp, thamChieu: thamChieuCp, khoiLuong: klCp }
        : null,
    [ngayPhien, giaCp, thamChieuCp, klCp],
  );
  const t = thiTruong.ticker;
  const giaTs = t ? Number(t.c) : null;
  const le = giaTs ? soLe(giaTs) : 2;
  const ptTs = t ? Number(t.P) : 0;

  return (
    // Máy tính: trạm vừa khít một màn hình (trừ header 60px), mỗi cột tự cuộn bên trong
    // nên danh sách mã dài không kéo cả trang dài ra. Màn hình vừa: danh sách xuống hàng dưới.
    <div className="grid border-b border-vien lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[calc(100dvh-60px)_640px] xl:grid-cols-[minmax(0,1fr)_300px_300px] xl:grid-rows-[calc(100dvh-60px)]">
      <section className="flex min-h-0 min-w-0 flex-col lg:overflow-y-auto lg:border-r lg:border-vien">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-vien px-3 py-2.5">
          {/* Điện thoại: tên một dòng riêng, dài thì cắt, để biểu đồ không bị đẩy xuống khi tên công ty tải xong */}
          <h1 className="w-full truncate text-lg font-bold sm:w-auto">
            {nguon === "ts" ? `${ma}/USDT` : ma}{" "}
            <span className="text-[12px] font-normal text-chu-phu">
              {nguon === "ts" ? (ts?.ten ?? "Tài sản số") : (cp?.ten ?? (bangGia ? loaiKhac(ma) : "Cổ phiếu"))}
            </span>
          </h1>
          {nguon === "ts" && giaTs != null && (
            <>
              <GiaChop gia={giaTs} className={`px-1 text-lg font-bold tabular-nums ${ptTs >= 0 ? "text-tang" : "text-giam"}`}>
                {dinhDangGia(giaTs, le)}
              </GiaChop>
              <span className={`tabular-nums ${ptTs >= 0 ? "text-tang" : "text-giam"}`}>
                {ptTs > 0 ? "+" : ""}
                {ptTs.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%
              </span>
              <span className="text-[12px] text-chu-phu tabular-nums">
                Cao {dinhDangGia(Number(t!.h), le)} · Thấp {dinhDangGia(Number(t!.l), le)} · KL 24h {gon(Number(t!.v))}
              </span>
            </>
          )}
          <Link
            href={`/bieu-do/nhieu?bo=4&ds=${nguon}-${ma}`}
            title="Xem cùng lúc nhiều mã"
            className="ml-auto text-[12px] font-semibold text-chu-phu hover:text-nhan"
          >
            Nhiều biểu đồ
          </Link>
          {(nguon === "ts" || !bangGia || cp) && (
            <Link
              href={nguon === "ts" ? `/tai-san-so/${ma}` : `/co-phieu/${ma}`}
              className="text-[12px] font-semibold text-nhan hover:underline"
            >
              {nguon === "ts" ? "Trang chi tiết" : "Phân tích, tài chính"} →
            </Link>
          )}
        </div>
        <BieuDoTuongTac key={`${nguon}:${ma}`} nguon={nguon} ma={ma} khiCoNen={khiCoNen} phienCK={phienCK} />
      </section>

      <aside className="min-h-0 border-t border-vien lg:overflow-y-auto lg:border-t-0 xl:border-r xl:border-vien">
        {nguon === "ts" ? (
          coCap === false ? (
            <p className="p-4 text-chu-phu">{ma} không có cặp đang giao dịch trên Binance.</p>
          ) : (
            <>
              <div className="flex justify-end border-b border-vien px-3 py-1.5">
                <TrangThaiKetNoi trangThai={thiTruong.trangThai} />
              </div>
              <BangSoLenh ma={ma} soLenh={thiTruong.soLenh} khop={thiTruong.khop} le={le} soBuoc={14} />
            </>
          )
        ) : laChiSo(ma) ? (
          <ThongTinCoPhieu cp={cp} nen={nen?.ma === ma ? nen.ds : null} phien={bangGia?.phien ?? null} />
        ) : (
          <>
            <div className="sticky top-0 z-10 flex gap-1 border-b border-vien bg-nen px-3 py-1.5">
              {(
                [
                  ["so-lenh", "Sổ lệnh"],
                  ["thong-so", "Thông số"],
                ] as const
              ).map(([k, ten]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKhungCK(k)}
                  className={`h-7 rounded-full px-3 text-[12px] font-medium ${
                    khungCK === k ? "bg-nhan text-white" : "text-chu-phu hover:text-chu"
                  }`}
                >
                  {ten}
                </button>
              ))}
            </div>
            {khungCK === "so-lenh" ? (
              <div key={ma} className="divide-y divide-vien">
                <NhungFireAnt widget="order-book" tieuDe={`Sổ lệnh ${ma}`} thamSo={{ symbol: ma }} cao={230} />
                <NhungFireAnt widget="trade-tape" tieuDe={`Khớp lệnh ${ma}`} thamSo={{ symbol: ma }} cao={420} tuCoGian={false} />
              </div>
            ) : (
              <ThongTinCoPhieu cp={cp} nen={nen?.ma === ma ? nen.ds : null} phien={bangGia?.phien ?? null} />
            )}
          </>
        )}
      </aside>

      <aside className="h-[560px] min-h-0 border-t border-vien lg:col-span-2 lg:h-auto xl:col-span-1 xl:border-t-0">
        <DanhSachMa nguon={nguon} ma={ma} coPhieu={bangGia?.coPhieu ?? null} tienSo={tienSo} khiChon={khiChon} logo={logo} />
      </aside>
    </div>
  );
}
