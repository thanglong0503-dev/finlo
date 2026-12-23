"use client";

import Link from "next/link";
import { useLamMoi } from "@/lib/lam-moi";
import { useMemo, useState } from "react";
import { NhanPhien } from "@/components/NhanPhien";
import { NutTheoDoi } from "@/components/NutTheoDoi";
import { type DieuKien, type DongLoc, type GoiBoLoc, locDong, MAU, MAU_DAU, moGoi, TRONG } from "@/lib/bo-loc";
import { giaNghin, mauTangGiam, phanTram, tyDong, vonHoa } from "@/lib/dinh-dang";
import type { Phien } from "@/lib/mofi";

type Cot = { khoa: keyof DongLoc; nhan: string; an?: string; dinhDang: (d: DongLoc) => string; mau?: (d: DongLoc) => string };

const so = (x: number | null, le = 1, hau = "") =>
  x == null ? "—" : `${x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le })}${hau}`;
const mauSo = (x: number | null) => (x == null ? "text-chu-phu" : x > 0 ? "text-tang" : x < 0 ? "text-giam" : "");

const COT: Cot[] = [
  { khoa: "gia", nhan: "Giá", dinhDang: (d) => giaNghin(d.gia), mau: (d) => mauTangGiam(d.phanTram) },
  { khoa: "phanTram", nhan: "%", dinhDang: (d) => phanTram(d.phanTram), mau: (d) => mauTangGiam(d.phanTram) },
  { khoa: "vonHoa", nhan: "Vốn hoá", an: "hidden sm:table-cell", dinhDang: (d) => vonHoa(d.vonHoa) },
  { khoa: "pe", nhan: "P/E", dinhDang: (d) => so(d.pe) },
  { khoa: "pb", nhan: "P/B", an: "hidden sm:table-cell", dinhDang: (d) => so(d.pb, 2) },
  { khoa: "roe", nhan: "ROE", dinhDang: (d) => so(d.roe, 1, "%") },
  { khoa: "tangLN", nhan: "LN tăng", an: "hidden md:table-cell", dinhDang: (d) => so(d.tangLN, 0, "%"), mau: (d) => mauSo(d.tangLN) },
  { khoa: "bienRong", nhan: "Biên ròng", an: "hidden lg:table-cell", dinhDang: (d) => so(d.bienRong, 1, "%") },
  { khoa: "noVon", nhan: "Nợ/VCSH", an: "hidden lg:table-cell", dinhDang: (d) => so(d.noVon, 2) },
  { khoa: "coTuc", nhan: "Cổ tức", an: "hidden md:table-cell", dinhDang: (d) => so(d.coTuc, 1, "%") },
  { khoa: "giaTri", nhan: "GTGD", an: "hidden lg:table-cell", dinhDang: (d) => tyDong(d.giaTri) },
];

const MOI_TRANG = 50;
const KIEU_O = "h-9 w-full rounded-full border border-vien bg-nen px-3 outline-none focus:border-nhan";

// Ô nhập số của điều kiện lọc (khai báo ngoài component chính để không bị dựng lại khi gõ)
function OSo({ nhan, goiY, giaTri, khiDoi }: { nhan: string; goiY: string; giaTri: string; khiDoi: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[11px] text-chu-phu">{nhan}</span>
      <input inputMode="decimal" value={giaTri} onChange={(e) => khiDoi(e.target.value)} placeholder={goiY} className={KIEU_O} />
    </label>
  );
}

export function BoLocClient({
  dongDau,
  tongDau,
  phienDau,
  dsNganh,
}: {
  dongDau: DongLoc[]; // chỉ các mã thoả bộ lọc mẫu ban đầu, để bảng hiện ngay
  tongDau: number;
  phienDau: Phien | null;
  dsNganh: { khoa: string; ten: string }[];
}) {
  const [dayDu, setDayDu] = useState<DongLoc[] | null>(null);
  const [loi, setLoi] = useState(false);
  const [phien, setPhien] = useState(phienDau);
  const [dk, setDk] = useState<DieuKien>({ ...TRONG, ...MAU_DAU.dk });
  const [mauDangChon, setMauDangChon] = useState(MAU_DAU.ten);
  const [sapXep, setSapXep] = useState<{ cot: keyof DongLoc; giam: boolean }>({ cot: "vonHoa", giam: true });
  const [soDong, setSoDong] = useState(MOI_TRANG);

  const dong = dayDu ?? dongDau;
  const tong = dayDu?.length ?? tongDau;

  const tai = async () => {
    try {
      const r = await fetch("/api/bo-loc?gon=1");
      if (!r.ok) throw new Error();
      const j = (await r.json()) as GoiBoLoc;
      setDayDu(moGoi(j));
      setPhien(j.phien);
      setLoi(false);
    } catch {
      // giữ dữ liệu cũ
      setLoi(true);
    }
  };
  // Trang chỉ gửi kèm các mã của bộ lọc đầu; tải ngay toàn thị trường để đổi bộ lọc.
  // Giá trong phiên đổi mỗi phút: làm mới để P/E, P/B, cổ tức theo giá hiện tại
  useLamMoi(tai, 60_000, { taiNgay: true });

  const doi = (khoa: keyof DieuKien, gt: string | boolean) => {
    setDk((x) => ({ ...x, [khoa]: gt }));
    setMauDangChon("");
    setSoDong(MOI_TRANG);
  };

  const ketQua = useMemo(() => {
    const loc = locDong(dong, dk);
    const huong = sapXep.giam ? -1 : 1;
    return loc.sort((a, b) => {
      const x = a[sapXep.cot] as number | null;
      const y = b[sapXep.cot] as number | null;
      if (x == null) return 1;
      if (y == null) return -1;
      return (x - y) * huong;
    });
  }, [dong, dk, sapXep]);

  // Đã đổi bộ lọc nhưng danh sách toàn thị trường chưa về: chưa thể đếm đúng
  const thieu = !dayDu && mauDangChon !== MAU_DAU.ten;
  const o = KIEU_O;
  const oSo = (khoa: keyof DieuKien, nhan: string, goiY: string) => (
    <OSo nhan={nhan} goiY={goiY} giaTri={dk[khoa] as string} khiDoi={(v) => doi(khoa, v)} />
  );

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2">
        {MAU.map((m) => (
          <button
            key={m.ten}
            title={m.moTa}
            onClick={() => {
              setDk({ ...TRONG, ...m.dk });
              setMauDangChon(m.ten);
              setSoDong(MOI_TRANG);
            }}
            className={`h-9 rounded-full border px-4 font-semibold ${
              mauDangChon === m.ten ? "border-nhan bg-nhan text-white" : "border-vien hover:border-nhan hover:text-nhan"
            }`}
          >
            {m.ten}
          </button>
        ))}
      </div>
      {mauDangChon && <p className="mt-2 text-chu-phu">{MAU.find((m) => m.ten === mauDangChon)?.moTa}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 border border-vien p-4 sm:grid-cols-3 lg:grid-cols-6 rounded-2xl overflow-hidden">
        <label className="block">
          <span className="text-[11px] text-chu-phu">Sàn</span>
          <select value={dk.san} onChange={(e) => doi("san", e.target.value)} className={o}>
            <option value="">Tất cả</option>
            <option>HOSE</option>
            <option>HNX</option>
            <option>UPCOM</option>
          </select>
        </label>
        <label className="col-span-2 block sm:col-span-2 lg:col-span-1">
          <span className="text-[11px] text-chu-phu">Ngành</span>
          <select value={dk.nganh} onChange={(e) => doi("nganh", e.target.value)} className={o}>
            <option value="">Tất cả ngành</option>
            {dsNganh.map((n) => (
              <option key={n.khoa} value={n.khoa}>
                {n.ten}
              </option>
            ))}
          </select>
        </label>
        {oSo("vonHoaMin", "Vốn hoá từ (tỷ)", "vd 1000")}
        {oSo("giaTriMin", "GTGD phiên từ (tỷ)", "vd 5")}
        {oSo("peMax", "P/E tối đa", "vd 12")}
        {oSo("pbMax", "P/B tối đa", "vd 2")}
        {oSo("roeMin", "ROE từ (%)", "vd 15")}
        {oSo("tangLNMin", "LN 4 quý tăng từ (%)", "vd 20")}
        {oSo("coTucMin", "Cổ tức từ (%)", "vd 5")}
        {oSo("noVonMax", "Nợ/VCSH tối đa", "vd 1")}
        <label className="flex items-end gap-2 pb-2">
          <input type="checkbox" checked={dk.nnMua} onChange={(e) => doi("nnMua", e.target.checked)} className="h-4 w-4 accent-[var(--nhan)]" />
          <span>Khối ngoại mua ròng</span>
        </label>
        <div className="flex items-end">
          <button
            onClick={() => {
              setDk(TRONG);
              setMauDangChon("Tất cả");
            }}
            className="h-9 w-full border border-vien font-medium text-chu-phu hover:text-chu rounded-full"
          >
            Xoá điều kiện
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p>
          {thieu ? (
            <span className="text-chu-phu">{loi ? "Chưa tải được danh sách đầy đủ. " : "Đang tải danh sách đầy đủ…"}</span>
          ) : (
            <>
              <b className="text-nhan">{ketQua.length.toLocaleString("vi-VN")}</b> mã phù hợp
              <span className="text-chu-phu"> / {tong.toLocaleString("vi-VN")} mã</span>
            </>
          )}
          {thieu && loi && (
            <button onClick={() => void tai()} className="font-medium text-nhan hover:underline">
              Tải lại
            </button>
          )}
        </p>
        <NhanPhien phien={phien} />
      </div>

      <div className="mt-2 overflow-x-auto border border-vien rounded-2xl">
        <table className="w-full">
          <thead className="border-b border-vien text-[12px] font-medium text-chu-phu">
            <tr>
              <th className="w-8 py-2 pl-2" aria-label="Theo dõi" />
              <th className="px-3 py-2 text-left">Mã</th>
              {COT.map((c) => (
                <th key={c.khoa} className={`px-3 py-2 text-right ${c.an ?? ""}`}>
                  <button
                    onClick={() =>
                      setSapXep((s) => (s.cot === c.khoa ? { cot: c.khoa, giam: !s.giam } : { cot: c.khoa, giam: true }))
                    }
                    className="hover:text-chu"
                  >
                    {c.nhan}
                    {sapXep.cot === c.khoa && (sapXep.giam ? " ↓" : " ↑")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ketQua.slice(0, soDong).map((d) => (
              <tr key={d.ma} className="border-t border-vien hover:bg-nhan-nhat">
                <td className="py-2 pl-2">
                  <NutTheoDoi ma={d.ma} gon />
                </td>
                <td className="max-w-[12rem] px-3 py-2">
                  <Link prefetch={false} href={`/co-phieu/${d.ma}`} className="font-semibold hover:underline">
                    {d.ma}
                  </Link>
                  <span className="ml-2 text-[11px] text-chu-phu">{d.san}</span>
                  <div className="truncate text-[11px] text-chu-phu">{d.ten}</div>
                </td>
                {COT.map((c) => (
                  <td key={c.khoa} className={`px-3 py-2 text-right tabular-nums ${c.an ?? ""} ${c.mau?.(d) ?? ""}`}>
                    {c.dinhDang(d)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {ketQua.length === 0 && !thieu && (
          <p className="p-8 text-center text-chu-phu">Không có mã nào thoả mọi điều kiện. Thử nới lỏng bớt điều kiện.</p>
        )}
      </div>

      {soDong < ketQua.length && (
        <div className="mt-4 text-center">
          <button
            onClick={() => setSoDong((x) => x + MOI_TRANG)}
            className="h-9 border border-nhan px-5 font-medium text-nhan hover:bg-nhan hover:text-white rounded-full"
          >
            Xem thêm {Math.min(MOI_TRANG, ketQua.length - soDong)} mã
          </button>
        </div>
      )}

      <p className="mt-3 text-[11px] text-chu-phu">
        P/E, P/B, cổ tức tính theo giá hiện tại và số liệu 4 quý gần nhất (lợi nhuận sau thuế công ty mẹ). LN tăng: so
        với 4 quý cùng kỳ năm trước. Mã lỗ không có P/E. Dữ liệu tài chính từ VNDirect qua Mofi, chỉ để tham khảo.
      </p>
    </>
  );
}
