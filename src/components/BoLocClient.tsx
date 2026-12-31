"use client";

import Link from "next/link";
import { useLamMoi } from "@/lib/lam-moi";
import { useDeferredValue, useMemo, useState } from "react";
import { KhoangSo } from "@/components/KhoangSo";
import { NganKeo } from "@/components/NganKeo";
import { useTruotDong } from "@/lib/truot-dong";
import { NhanPhien } from "@/components/NhanPhien";
import { NutTheoDoi } from "@/components/NutTheoDoi";
import { type DieuKien, dieuKienBat, type DieuKienBat, type DongLoc, type GoiBoLoc, KHOA_SO, type KhoaSo, locDong, MAU, MAU_DAU, moGoi, THUOC, TRONG } from "@/lib/bo-loc";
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
const SAN = ["", "HOSE", "HNX", "UPCOM"];
type NganhGon = { khoa: string; ten: string };

// Toàn bộ điều kiện: hiện thẳng trên trang ở máy tính, nằm trong ngăn kéo ở điện thoại
function BangDieuKien({
  dk,
  doi,
  so,
  dsNganh,
}: {
  dk: DieuKien;
  doi: (dk: DieuKien) => void;
  so: Record<KhoaSo, number[]> | null;
  dsNganh: NganhGon[];
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-full bg-nen-noi p-1" role="group" aria-label="Sàn">
          {SAN.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={dk.san === s}
              onClick={() => doi({ ...dk, san: s })}
              className={`h-7 rounded-full px-3 font-medium whitespace-nowrap ${dk.san === s ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}
            >
              {s || "Mọi sàn"}
            </button>
          ))}
        </div>
        <select
          value={dk.nganh}
          onChange={(e) => doi({ ...dk, nganh: e.target.value })}
          aria-label="Ngành"
          className="h-9 max-w-full rounded-full border border-vien bg-nen px-3 outline-none focus:border-nhan max-sm:w-full"
        >
          <option value="">Tất cả ngành</option>
          {dsNganh.map((n) => (
            <option key={n.khoa} value={n.khoa}>
              {n.ten}
            </option>
          ))}
        </select>
        <label className="flex h-9 cursor-pointer items-center gap-2">
          <input type="checkbox" checked={dk.nnMua} onChange={(e) => doi({ ...dk, nnMua: e.target.checked })} className="h-4 w-4 accent-[var(--nhan)]" />
          <span>Khối ngoại mua ròng</span>
        </label>
      </div>
      <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {KHOA_SO.map((k) => (
          <KhoangSo key={k} khoa={k} gt={dk.khoang[k]} doi={(v) => doi({ ...dk, khoang: { ...dk.khoang, [k]: v } })} so={so?.[k] ?? null} />
        ))}
      </div>
    </>
  );
}

// Không có mã nào: thử bỏ từng điều kiện một để biết cái nào đang chặn
function GoiYNoi({ bat, dong, chon }: { bat: DieuKienBat[]; dong: DongLoc[]; chon: (dk: DieuKien) => void }) {
  const goiY = bat
    .map((b) => ({ ...b, so: locDong(dong, b.sauKhiBo).length }))
    .filter((b) => b.so > 0)
    .sort((a, b) => b.so - a.so)
    .slice(0, 4);
  return (
    <div className="p-6 text-center">
      <p className="font-semibold">Không có mã nào thoả mọi điều kiện</p>
      <p className="mt-1 text-chu-phu">
        {goiY.length ? "Bỏ một trong các điều kiện dưới đây là có kết quả:" : "Bỏ riêng từng điều kiện vẫn chưa có mã nào, cần nới ít nhất hai điều kiện."}
      </p>
      <div className="mx-auto mt-4 max-w-md space-y-2">
        {goiY.map((g) => (
          <button
            key={g.khoa}
            type="button"
            onClick={() => chon(g.sauKhiBo)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-nen-phu px-4 py-3 text-left hover:bg-nen-noi"
          >
            <span>
              Bỏ <b>{g.nhan}</b>
            </span>
            <span className="shrink-0 font-semibold text-nhan tabular-nums">{g.so.toLocaleString("vi-VN")} mã</span>
          </button>
        ))}
        <button type="button" onClick={() => chon(TRONG)} className="h-9 px-4 font-medium text-chu-phu hover:text-chu">
          Bỏ hết điều kiện
        </button>
      </div>
    </div>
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
  dsNganh: NganhGon[];
}) {
  const [dayDu, setDayDu] = useState<DongLoc[] | null>(null);
  const [loi, setLoi] = useState(false);
  const [phien, setPhien] = useState(phienDau);
  const [dk, setDk] = useState<DieuKien>(MAU_DAU.dk);
  const [mauDangChon, setMauDangChon] = useState(MAU_DAU.ten);
  const [sapXep, setSapXep] = useState<{ cot: keyof DongLoc; giam: boolean }>({ cot: "vonHoa", giam: true });
  const [soDong, setSoDong] = useState(MOI_TRANG);
  const [moNgan, setMoNgan] = useState(false);
  const { than, ghi } = useTruotDong(`${sapXep.cot}-${sapXep.giam}`);
  // Kéo thanh trượt đổi điều kiện liên tục: núm chạy theo tay ngay, bảng tính sau một nhịp
  const dkTinh = useDeferredValue(dk);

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

  const doi = (moi: DieuKien, mau = "") => {
    setDk(moi);
    setMauDangChon(mau);
    setSoDong(MOI_TRANG);
  };

  const ketQua = useMemo(() => {
    const loc = locDong(dong, dkTinh);
    const huong = sapXep.giam ? -1 : 1;
    return loc.sort((a, b) => {
      const x = a[sapXep.cot] as number | null;
      const y = b[sapXep.cot] as number | null;
      if (x == null) return 1;
      if (y == null) return -1;
      return (x - y) * huong;
    });
  }, [dong, dkTinh, sapXep]);

  // Đã đổi bộ lọc nhưng danh sách toàn thị trường chưa về: chưa thể đếm đúng
  const thieu = !dayDu && mauDangChon !== MAU_DAU.ten;
  const bat = dieuKienBat(dk, (khoa) => dsNganh.find((n) => n.khoa === khoa)?.ten ?? khoa);

  // Phân bố từng chỉ số trong nhóm cùng sàn, cùng ngành: chọn một ngành thì thấy ngay mức thường gặp của ngành đó
  const phanBo = useMemo(() => {
    if (!dayDu) return null;
    const nhom = dayDu.filter((d) => (!dkTinh.san || d.san === dkTinh.san) && (!dkTinh.nganh || d.nganh === dkTinh.nganh));
    return Object.fromEntries(
      KHOA_SO.map((k) => [k, nhom.flatMap((d) => (d[k] == null ? [] : [d[k] / THUOC[k].chia]))]),
    ) as Record<KhoaSo, number[]>;
  }, [dayDu, dkTinh.san, dkTinh.nganh]);

  const bang = <BangDieuKien dk={dk} doi={doi} so={phanBo} dsNganh={dsNganh} />;
  const goiYNoi = ketQua.length === 0 && !thieu && <GoiYNoi bat={bat} dong={dong} chon={doi} />;

  return (
    <>
      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {MAU.map((m) => (
          <button
            key={m.ten}
            title={m.moTa}
            onClick={() => doi(m.dk, m.ten)}
            className={`h-9 shrink-0 rounded-full border px-4 font-semibold ${
              mauDangChon === m.ten ? "border-nhan bg-nhan text-white" : "border-vien hover:border-nhan hover:text-nhan"
            }`}
          >
            {m.ten}
          </button>
        ))}
      </div>

      <div className="mt-4 hidden rounded-2xl border border-vien p-5 md:block">{bang}</div>
      {moNgan && (
        <NganKeo
          nhan="Điều kiện lọc"
          dong={() => setMoNgan(false)}
          tieuDe={
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-bold">Điều kiện lọc</h2>
              {bat.length > 0 && (
                <button type="button" onClick={() => doi(TRONG, MAU[0].ten)} className="text-chu-phu hover:text-chu">
                  Xoá hết
                </button>
              )}
            </div>
          }
          chan={
            <button
              type="button"
              onClick={() => setMoNgan(false)}
              disabled={ketQua.length === 0 && !thieu}
              className="h-11 w-full rounded-full bg-chu font-semibold text-nen tabular-nums disabled:bg-nen-noi disabled:text-chu-phu"
            >
              {thieu ? "Đang tải…" : ketQua.length ? `Xem ${ketQua.length.toLocaleString("vi-VN")} mã` : "Không có mã nào"}
            </button>
          }
        >
          {bang}
          {goiYNoi}
        </NganKeo>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMoNgan(true)}
          className="flex h-8 items-center gap-2 rounded-full bg-chu px-4 font-semibold text-nen md:hidden"
        >
          <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M2 4h12M4.5 8h7M7 12h2" />
          </svg>
          Lọc
        </button>
        {bat.map((b) => (
          <button
            key={b.khoa}
            type="button"
            onClick={() => doi(b.sauKhiBo)}
            aria-label={`Bỏ điều kiện ${b.nhan}`}
            className="flex h-8 items-center gap-2 rounded-full bg-nen-noi pr-3 pl-3.5 font-medium hover:text-nhan"
          >
            {b.nhan}
            <span className="text-chu-phu" aria-hidden>
              ×
            </span>
          </button>
        ))}
        {bat.length > 1 && (
          <button type="button" onClick={() => doi(TRONG, MAU[0].ten)} className="h-8 px-2 text-chu-phu hover:text-chu">
            Xoá hết
          </button>
        )}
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
                    onClick={() => {
                      ghi();
                      setSapXep((s) => (s.cot === c.khoa ? { cot: c.khoa, giam: !s.giam } : { cot: c.khoa, giam: true }));
                    }}
                    className="hover:text-chu"
                  >
                    {c.nhan}
                    {sapXep.cot === c.khoa && (sapXep.giam ? " ↓" : " ↑")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={than}>
            {ketQua.slice(0, soDong).map((d) => (
              <tr key={d.ma} data-ma={d.ma} className="border-t border-vien hover:bg-nhan-nhat">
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
        {goiYNoi}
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
