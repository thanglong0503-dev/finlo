"use client";

import { useMemo, useState } from "react";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";

const OZ_MOI_LUONG = 1.2057;
const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${so(Math.abs(x), 1)}%`;

// Mô phỏng tích sản vàng: mua một số tiền cố định mỗi tháng theo giá trung bình tháng, so với mua một lần ngay từ đầu.
// Theo đồng: quy đổi bằng tỷ giá bình quân năm, chưa gồm chênh lệch mua bán và chênh lệch vàng miếng trong nước.
export function TichSanVang({ thang, vang, tyGia }: { thang: string[]; vang: number[]; tyGia: Record<string, number> }) {
  const namCoTyGia = Object.keys(tyGia).sort();
  const [tienTe, datTienTe] = useState<"vnd" | "usd">("vnd");
  const namDau = tienTe === "vnd" ? Math.max(1990, Number(namCoTyGia[0] ?? 1990)) : 1971;
  const namCuoi = Number(thang[thang.length - 1].slice(0, 4));
  const [tuNam, datTuNam] = useState(2015);
  const [moiThang, datMoiThang] = useState(3_000_000);
  const [moiThangUsd, datMoiThangUsd] = useState(200);

  const kq = useMemo(() => {
    const nam = Math.max(tuNam, namDau);
    const i0 = thang.indexOf(`${nam}-01`);
    if (i0 < 0) return null;
    const tyGiaCuoi = tyGia[namCoTyGia[namCoTyGia.length - 1]] ?? 1;
    // Giá 1 lượng theo tiền đã chọn
    const gia = (i: number) => {
      if (tienTe === "usd") return vang[i] * OZ_MOI_LUONG;
      const y = thang[i].slice(0, 4);
      return vang[i] * OZ_MOI_LUONG * (tyGia[y] ?? tyGiaCuoi);
    };
    const tien = tienTe === "vnd" ? moiThang : moiThangUsd;
    let luong = 0;
    let von = 0;
    const giaTri: { time: string; value: number }[] = [];
    const daBo: { time: string; value: number }[] = [];
    for (let i = i0; i < thang.length; i++) {
      luong += tien / gia(i);
      von += tien;
      giaTri.push({ time: `${thang[i]}-01`, value: Math.round(luong * gia(i)) });
      daBo.push({ time: `${thang[i]}-01`, value: von });
    }
    const n = thang.length - i0;
    const iCuoi = thang.length - 1;
    const hienTai = luong * gia(iCuoi);
    // Mua một lần toàn bộ số vốn ở tháng đầu
    const motLan = (von / gia(i0)) * gia(iCuoi);
    // Giá vốn bình quân mỗi lượng
    const giaVon = von / luong;
    // Đợt lỗ sâu nhất của danh mục (giá trị so với vốn đã bỏ)
    let loSauNhat = 0;
    let thangLo = "";
    giaTri.forEach((g, k) => {
      const l = (g.value / daBo[k].value - 1) * 100;
      if (l < loSauNhat) {
        loSauNhat = l;
        thangLo = g.time.slice(0, 7);
      }
    });
    return { n, von, hienTai, luong, giaVon, giaCuoi: gia(iCuoi), motLan, giaTri, daBo, loSauNhat, thangLo };
  }, [tuNam, namDau, thang, vang, tyGia, namCoTyGia, tienTe, moiThang, moiThangUsd]);

  const donVi = tienTe === "vnd" ? "đ" : "USD";
  const tien = (x: number) => (tienTe === "vnd" ? (x >= 1e9 ? `${so(x / 1e9, 2)} tỷ` : `${so(x / 1e6, 1)} triệu`) : `${so(x)} USD`);
  const nut = (dang: boolean) => `rounded-full px-4 py-1.5 font-semibold ${dang ? "bg-chu text-nen" : "bg-nen text-chu-phu hover:text-chu"}`;

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="mb-1.5 text-[13px] text-chu-phu">Tiền mua</p>
          <div className="flex gap-1 rounded-full bg-nen p-1">
            <button type="button" className={nut(tienTe === "vnd")} onClick={() => datTienTe("vnd")}>
              Đồng
            </button>
            <button type="button" className={nut(tienTe === "usd")} onClick={() => datTienTe("usd")}>
              USD
            </button>
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Mỗi tháng mua ({donVi})</span>
          <input
            type="number"
            min={1}
            step={tienTe === "vnd" ? 500000 : 50}
            value={tienTe === "vnd" ? moiThang : moiThangUsd}
            onChange={(e) => {
              const v = Math.max(1, Number(e.target.value) || 0);
              if (tienTe === "vnd") datMoiThang(v);
              else datMoiThangUsd(v);
            }}
            className="so w-44 rounded-full border border-vien bg-nen px-4 py-2 outline-none focus:border-nhan"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Bắt đầu từ tháng 1 năm</span>
          <select
            value={Math.max(tuNam, namDau)}
            onChange={(e) => datTuNam(Number(e.target.value))}
            className="so rounded-full border border-vien bg-nen px-4 py-2 outline-none focus:border-nhan"
          >
            {Array.from({ length: namCuoi - namDau + 1 }, (_, i) => namCuoi - i).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[3, 5, 10, 20].map((k) => (
            <button key={k} type="button" className={nut(Math.max(tuNam, namDau) === namCuoi - k)} onClick={() => datTuNam(Math.max(namDau, namCuoi - k))}>
              {k} năm
            </button>
          ))}
        </div>
      </div>

      {kq && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { nhan: `Đã bỏ ra (${kq.n} tháng)`, so: tien(kq.von) },
              { nhan: "Giá trị hiện tại", so: tien(kq.hienTai), phu: pt((kq.hienTai / kq.von - 1) * 100), mau: kq.hienTai >= kq.von ? "text-tang" : "text-giam" },
              {
                nhan: "Số vàng tích luỹ",
                so: `${so(kq.luong, 2)} lượng`,
                phu: `${so(kq.luong * 10, 1)} chỉ · ${so(kq.luong * OZ_MOI_LUONG, 2)} oz`,
              },
              { nhan: "Giá vốn bình quân", so: `${tien(kq.giaVon)}/lượng`, phu: `giá hiện tại ${tien(kq.giaCuoi)}` },
            ].map((o) => (
              <div key={o.nhan} className="rounded-2xl bg-nen p-4">
                <p className="text-[13px] text-chu-phu">{o.nhan}</p>
                <p className="so mt-1 text-[20px] font-bold">{o.so}</p>
                {o.phu && <p className={`so text-[12px] ${o.mau ?? "text-chu-phu"}`}>{o.phu}</p>}
              </div>
            ))}
          </div>
          <div className="mt-5">
            <BieuDoVangLs
              duong={[
                { ten: "Giá trị số vàng đang có", diem: kq.giaTri, kieu: "vung", mau: "--dung" },
                { ten: "Tiền đã bỏ ra", diem: kq.daBo, mau: "--chu-phu", dut: true },
              ]}
              kieuSo={tienTe === "vnd" ? "trieu" : "usd"}
              cao={320}
            />
          </div>
          <ul className="mt-4 space-y-1.5 text-[13px] text-chu-phu">
            <li>
              Nếu dồn toàn bộ {tien(kq.von)} mua một lần ngay tháng đầu, giá trị bây giờ là <b className="so text-chu">{tien(kq.motLan)}</b> (
              <span className={kq.motLan >= kq.hienTai ? "text-tang" : "text-giam"}>{kq.motLan >= kq.hienTai ? "cao hơn" : "thấp hơn"}</span> mua đều{" "}
              {pt((kq.motLan / kq.hienTai - 1) * 100)}).
            </li>
            <li>
              Lúc khó khăn nhất (tháng {kq.thangLo ? `${kq.thangLo.slice(5)}/${kq.thangLo.slice(0, 4)}` : "—"}), danh mục{" "}
              {kq.loSauNhat < 0 ? (
                <>
                  lỗ <b className="so text-giam">{pt(kq.loSauNhat)}</b> so với tiền đã bỏ ra
                </>
              ) : (
                "chưa từng lỗ so với tiền đã bỏ ra"
              )}
              .
            </li>
            <li>
              Tính theo giá trung bình tháng của vàng thế giới{tienTe === "vnd" ? ", quy ra đồng bằng tỷ giá bình quân năm" : ""}. Chưa gồm chênh lệch mua – bán
              (thường 1 – 3%) và chênh lệch vàng miếng trong nước.
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
