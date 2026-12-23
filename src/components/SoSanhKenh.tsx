"use client";

import { useMemo, useState } from "react";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import { mauTangGiam } from "@/lib/dinh-dang";
import type { KenhThang } from "@/lib/kenh-dau-tu";

type Khoa = "vang" | "vnindex" | "tietKiem" | "usd" | "bitcoin" | "lamPhat";
const KENH: { k: Khoa; ten: string; mau: string; ghi: string }[] = [
  { k: "vang", ten: "Vàng", mau: "--dung", ghi: "giá thế giới quy ra đồng" },
  { k: "vnindex", ten: "VN-Index", mau: "--nhan", ghi: "chưa gồm cổ tức" },
  { k: "tietKiem", ten: "Gửi tiết kiệm", mau: "--san-gia", ghi: "lãi nhập gốc mỗi tháng" },
  { k: "usd", ten: "Giữ USD", mau: "--chu", ghi: "không tính lãi" },
  { k: "bitcoin", ten: "Bitcoin", mau: "--tran", ghi: "có số từ 8/2017" },
  { k: "lamPhat", ten: "Giá cả (lạm phát)", mau: "--chu-phu", ghi: "mốc để giữ được sức mua" },
];

const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${so(Math.abs(x), 1)}%`;
const tien = (x: number) => (x >= 1e9 ? `${so(x / 1e9, 2)} tỷ` : `${so(x / 1e6, 1)} triệu`);
const thangVn = (t: string) => `${Number(t.slice(5, 7))}/${t.slice(0, 4)}`;

export function SoSanhKenh({ d }: { d: KenhThang }) {
  const n = d.thang.length;
  const namCuoi = Number(d.thang[n - 1].slice(0, 4));
  const [kieu, datKieu] = useState<"mot-lan" | "deu">("mot-lan");
  const [soTien, datSoTien] = useState(100); // triệu đồng
  const [tuNam, datTuNam] = useState(2018);
  const [laiSau, datLaiSau] = useState(d.laiTk[d.namLaiCuoi] ?? 5);

  const kq = useMemo(() => {
    const i0 = d.thang.indexOf(`${tuNam}-01`);
    if (i0 < 0) return null;
    // Chỉ số lãi kép theo tháng từ lãi suất năm; năm chưa có số thì dùng mức cho trước
    const gop = (theoNam: Record<string, number>, sau: number) => {
      let v = 1;
      return d.thang.map((t, i) => {
        if (i > 0) v *= Math.pow(1 + (theoNam[t.slice(0, 4)] ?? sau) / 100, 1 / 12);
        return v;
      });
    };
    const chuoi: Record<Khoa, (number | null)[]> = {
      vang: d.gia.vang,
      vnindex: d.gia.vnindex,
      usd: d.gia.usd,
      bitcoin: d.gia.bitcoin,
      tietKiem: gop(d.laiTk, laiSau),
      lamPhat: gop(d.lamPhat, d.lamPhat[d.namLpCuoi] ?? 3.5),
    };
    const goc = soTien * 1e6;
    const soNam = (n - 1 - i0) / 12;
    const von = kieu === "mot-lan" ? goc : goc * (n - i0);
    const ds = KENH.flatMap((k) => {
      const c = chuoi[k.k];
      if (c.slice(i0).some((x) => x == null)) return [];
      let phan = 0;
      let dinh = 0;
      let sut = 0;
      const diem = c.slice(i0).map((x, i) => {
        const gia = x as number;
        if (kieu === "deu" || i === 0) phan += goc / gia;
        // Mức sụt tính theo giá của kênh, không theo số dư: mỗi tháng góp thêm tiền sẽ che bớt cú sụt
        dinh = Math.max(dinh, gia);
        sut = Math.min(sut, (gia / dinh - 1) * 100);
        return { time: `${d.thang[i0 + i]}-01`, value: Math.round(phan * gia) };
      });
      const cuoi = diem[diem.length - 1].value;
      return [{ ...k, diem, cuoi, lai: (cuoi / von - 1) * 100, moiNam: soNam >= 1 && kieu === "mot-lan" ? (Math.pow(cuoi / von, 1 / soNam) - 1) * 100 : null, sut }];
    }).sort((a, b) => b.cuoi - a.cuoi);
    return { ds, von, soNam, max: Math.max(...ds.map((x) => x.cuoi)) };
  }, [d, n, tuNam, kieu, soTien, laiSau]);

  const nut = (dang: boolean) => `rounded-full px-4 py-1.5 font-semibold ${dang ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`;
  const O = "so h-10 rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan";
  const lamPhat = kq?.ds.find((x) => x.k === "lamPhat");
  const thua = kq && lamPhat ? kq.ds.filter((x) => x.k !== "lamPhat" && x.cuoi < lamPhat.cuoi) : [];

  return (
    <div className="mt-6 rounded-3xl bg-nen-phu p-4 sm:p-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex gap-1 rounded-full bg-nen p-1">
          <button type="button" aria-pressed={kieu === "mot-lan"} className={nut(kieu === "mot-lan")} onClick={() => { datKieu("mot-lan"); datSoTien(100); }}>
            Bỏ một lần
          </button>
          <button type="button" aria-pressed={kieu === "deu"} className={nut(kieu === "deu")} onClick={() => { datKieu("deu"); datSoTien(3); }}>
            Góp mỗi tháng
          </button>
        </div>
        <label className="block">
          <span className="mb-1 block text-[12px] text-chu-phu">{kieu === "deu" ? "Mỗi tháng (triệu đồng)" : "Số tiền (triệu đồng)"}</span>
          <input type="number" min={1} step={1} value={soTien} onChange={(e) => datSoTien(Math.min(1e6, Math.max(1, Number(e.target.value) || 1)))} className={`${O} w-36`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-chu-phu">Từ tháng 1 năm</span>
          <select value={tuNam} onChange={(e) => datTuNam(Number(e.target.value))} className={O}>
            {Array.from({ length: namCuoi - 2006 }, (_, i) => namCuoi - i).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-chu-phu">Lãi tiết kiệm sau {d.namLaiCuoi} (%/năm)</span>
          <input type="number" min={0} max={20} step={0.1} value={laiSau} onChange={(e) => datLaiSau(Math.min(20, Math.max(0, Number(e.target.value) || 0)))} className={`${O} w-36`} />
        </label>
      </div>

      {kq && (
        <>
          <p className="mt-5 text-chu-phu">
            {kieu === "mot-lan" ? "Bỏ" : "Góp tổng cộng"} <b className="so text-chu">{tien(kq.von)}</b> từ tháng 1/{tuNam}, tới tháng {thangVn(d.thang[n - 1])} thành:
          </p>
          <ul className="mt-3 space-y-3">
            {kq.ds.map((x) => (
              <li key={x.k}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0">
                    <span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: `var(${x.mau})` }} />
                    <span className="font-semibold">{x.ten}</span> <span className="text-[12px] text-chu-phu">{x.ghi}</span>
                  </p>
                  <p className="so shrink-0 font-bold">{tien(x.cuoi)}</p>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-nen">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(1, (x.cuoi / kq.max) * 100)}%`, background: `var(${x.mau})` }} />
                </div>
                <p className="so mt-1 text-[12px] text-chu-phu">
                  <span className={mauTangGiam(x.lai)}>{pt(x.lai)}</span>
                  {x.moiNam != null && ` · ${pt(x.moiNam)} mỗi năm`}
                  {x.sut < -0.5 && ` · có lúc giá rơi ${pt(x.sut)} từ đỉnh`}
                </p>
              </li>
            ))}
          </ul>
          {!kq.ds.some((x) => x.k === "bitcoin") && <p className="mt-3 text-[12px] text-chu-phu">Bitcoin chỉ có số liệu từ 8/2017, chọn năm 2018 trở đi để so cùng.</p>}
          {thua.length > 0 && <p className="mt-3 text-[13px]">Không giữ được sức mua trong giai đoạn này: {thua.map((x) => x.ten).join(", ")}.</p>}
          <div className="mt-6">
            <BieuDoVangLs key={kieu} duong={kq.ds.map((x) => ({ ten: x.ten, diem: x.diem, mau: x.mau, dut: x.k === "lamPhat" }))} kieuSo="trieu" log cao={360} />
            <p className="mt-2 text-[12px] text-chu-phu">Triệu đồng, thang logarit: khoảng cách bằng nhau là mức tăng bằng nhau tính theo %.</p>
          </div>
        </>
      )}
    </div>
  );
}
