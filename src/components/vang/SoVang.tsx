"use client";

import { useRef, useState } from "react";
import { ghiSoVang, locHopLe, useSoVang, type LanMua, type LoaiVang } from "@/lib/so-vang";

// Giá một chỉ của từng thương hiệu hôm nay (đồng): mua = tiệm mua vào (mình bán ra), ban = tiệm bán ra
export type GiaChi = { mua: number | null; ban: number };
export type BangGiaChi = { ma: string; ten: string; mieng: GiaChi | null; nhan: GiaChi | null }[];

const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
const pt = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${so(Math.abs(x), 1)}%`;
const tienVn = (x: number) => {
  const a = Math.abs(x);
  const dau = x < 0 ? "−" : "";
  return a >= 1e9 ? `${dau}${so(a / 1e9, 2)} tỷ` : a >= 1e6 ? `${dau}${so(a / 1e6, 2)} triệu` : `${dau}${so(a)} đ`;
};
const ngayVn = (n: string) => `${n.slice(8, 10)}/${n.slice(5, 7)}/${n.slice(0, 4)}`;
const TEN_LOAI: Record<LoaiVang, string> = { mieng: "Vàng miếng SJC", nhan: "Nhẫn tròn trơn 9999" };
const mau = (x: number) => (x > 0 ? "text-tang" : x < 0 ? "text-giam" : "text-chu-phu");
const o = "so rounded-full border border-vien bg-nen px-4 py-2 outline-none focus:border-nhan";

export function SoVang({ bang, homNay, capNhat }: { bang: BangGiaChi; homNay: string; capNhat: string }) {
  const ds = useSoVang();
  const [ngay, datNgay] = useState(homNay);
  const [th, datTh] = useState(bang[0]?.ma ?? "khac");
  const [loai, datLoai] = useState<LoaiVang>("nhan");
  const [chi, datChi] = useState(1);
  const [tien, datTien] = useState<number | "">("");
  const [ghiChu, datGhiChu] = useState("");
  const [laiSuat, datLaiSuat] = useState(5);
  const [loi, datLoi] = useState("");
  const tep = useRef<HTMLInputElement>(null);

  const tenTh = (ma: string) => bang.find((b) => b.ma === ma)?.ten ?? "Tiệm khác";
  const giaLoai = (b: BangGiaChi[number], l: LoaiVang) => (l === "nhan" ? b.nhan : b.mieng);
  // Giá tiệm mua lại hôm nay: đúng tiệm đã mua nếu tiệm đó niêm yết loại vàng này; không thì tiệm trả cao nhất cho cùng loại;
  // không tiệm nào niêm yết nhẫn thì tạm dùng giá vàng miếng
  const giaMuaLai = (lan: LanMua): { gia: number; noi: string } | null => {
    const cungTiem = bang.find((b) => b.ma === lan.th);
    const g = cungTiem && giaLoai(cungTiem, lan.loai)?.mua;
    if (g) return { gia: g, noi: cungTiem!.ten };
    for (const l of [lan.loai, "mieng" as const]) {
      const tot = bang.map((b) => ({ gia: giaLoai(b, l)?.mua ?? 0, noi: b.ten })).sort((a, b) => b.gia - a.gia)[0];
      if (tot?.gia) return { gia: tot.gia, noi: l === lan.loai ? tot.noi : `${tot.noi}, vàng miếng` };
    }
    return null;
  };
  const giaBanHomNay = (() => {
    const b = bang.find((x) => x.ma === th);
    return (b && giaLoai(b, loai)?.ban) || Math.min(...bang.map((x) => giaLoai(x, loai)?.ban ?? Infinity));
  })();

  const dong = ds
    .map((lan) => {
      const ml = giaMuaLai(lan);
      const giaTri = ml ? ml.gia * lan.chi : null;
      const soNgay = Math.max(0, (new Date(homNay).getTime() - new Date(lan.ngay).getTime()) / 864e5);
      const tietKiem = lan.tien * Math.pow(1 + laiSuat / 100, soNgay / 365);
      return { lan, ml, giaTri, soNgay, tietKiem };
    })
    .sort((a, b) => b.lan.ngay.localeCompare(a.lan.ngay));
  const tong = dong.reduce(
    (s, d) => ({ chi: s.chi + d.lan.chi, von: s.von + d.lan.tien, giaTri: s.giaTri + (d.giaTri ?? d.lan.tien), tk: s.tk + d.tietKiem }),
    { chi: 0, von: 0, giaTri: 0, tk: 0 },
  );
  const lai = tong.giaTri - tong.von;

  function them() {
    datLoi("");
    if (!(chi > 0) || !(Number(tien) > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(ngay) || ngay > homNay) {
      datLoi("Kiểm tra lại ngày mua (không sau hôm nay), số chỉ và số tiền.");
      return;
    }
    const moi: LanMua = { id: crypto.randomUUID(), ngay, th, loai, chi, tien: Number(tien), ghiChu: ghiChu.trim() || undefined };
    if (!ghiSoVang([...ds, moi])) datLoi("Trình duyệt không cho lưu (có thể đang ở chế độ ẩn danh).");
    datTien("");
    datGhiChu("");
  }

  function xuat() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(ds, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `so-vang-finlo-${homNay}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function nhap(f: File | undefined) {
    if (!f) return;
    try {
      const moi = locHopLe(JSON.parse(await f.text()));
      if (!moi.length) return datLoi("Tệp không có lần mua hợp lệ.");
      const daCo = new Set(ds.map((d) => d.id));
      ghiSoVang([...ds, ...moi.filter((d) => !daCo.has(d.id))]);
      datLoi("");
    } catch {
      datLoi("Không đọc được tệp.");
    }
  }

  return (
    <div>
      {/* Thêm lần mua */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Ngày mua</span>
          <input type="date" value={ngay} max={homNay} onChange={(e) => datNgay(e.target.value)} className={`${o} w-full`} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Mua ở</span>
          <select value={th} onChange={(e) => datTh(e.target.value)} className={`${o} w-full`}>
            {bang.map((b) => (
              <option key={b.ma} value={b.ma}>
                {b.ten}
              </option>
            ))}
            <option value="khac">Tiệm khác</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Loại vàng</span>
          <select value={loai} onChange={(e) => datLoai(e.target.value as LoaiVang)} className={`${o} w-full`}>
            <option value="nhan">Nhẫn tròn trơn</option>
            <option value="mieng">Vàng miếng SJC</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Số chỉ (10 chỉ = 1 lượng)</span>
          <input type="number" min={0.1} step={0.5} value={chi} onChange={(e) => datChi(Number(e.target.value))} className={`${o} w-full`} />
        </label>
        <label className="block lg:col-span-2">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Tổng tiền đã trả (đồng)</span>
          <span className="flex gap-2">
            <input
              type="number"
              min={0}
              step={100000}
              value={tien}
              placeholder="ví dụ 13450000"
              onChange={(e) => datTien(e.target.value === "" ? "" : Number(e.target.value))}
              className={`${o} min-w-0 flex-1`}
            />
            {Number.isFinite(giaBanHomNay) && (
              <button type="button" onClick={() => datTien(Math.round(giaBanHomNay * chi))} className="shrink-0 rounded-full bg-nen px-3 text-[13px] font-semibold text-chu-phu hover:text-chu">
                Theo giá hôm nay
              </button>
            )}
          </span>
        </label>
        <label className="block sm:col-span-2 lg:col-span-4">
          <span className="mb-1.5 block text-[13px] text-chu-phu">Ghi chú (không bắt buộc)</span>
          <input value={ghiChu} maxLength={120} onChange={(e) => datGhiChu(e.target.value)} placeholder="ví dụ: quà cưới, mua dịp Thần Tài" className={`${o} w-full`} />
        </label>
        <div className="flex items-end lg:col-span-2">
          <button type="button" onClick={them} className="w-full rounded-full bg-chu px-5 py-2 font-semibold text-nen hover:opacity-90">
            Thêm vào sổ
          </button>
        </div>
      </div>
      {loi && <p className="mt-2 text-[13px] text-giam">{loi}</p>}

      {ds.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-nen p-6 text-center text-chu-phu">
          <p className="font-semibold text-chu">Sổ đang trống</p>
          <p className="mt-1 text-[13px]">Thêm lần mua đầu tiên ở trên. Mọi số liệu chỉ lưu trên trình duyệt này, Finlo không nhận được.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { nhan: "Số vàng đang giữ", gt: `${so(tong.chi, 1)} chỉ`, phu: `${so(tong.chi / 10, 2)} lượng · ${ds.length} lần mua` },
              { nhan: "Tiền đã bỏ ra", gt: tienVn(tong.von), phu: `giá vốn ${tienVn(tong.von / tong.chi)}/chỉ` },
              { nhan: "Bán hết hôm nay được", gt: tienVn(tong.giaTri), phu: "theo giá tiệm mua vào" },
              { nhan: "Lời / lỗ thật", gt: tienVn(lai), phu: pt((lai / tong.von) * 100), mauGt: mau(lai) },
            ].map((x) => (
              <div key={x.nhan} className="rounded-2xl bg-nen p-4">
                <p className="text-[13px] text-chu-phu">{x.nhan}</p>
                <p className={`so mt-1 text-[20px] font-bold ${x.mauGt ?? ""}`}>{x.gt}</p>
                <p className={`so text-[12px] ${x.mauGt ?? "text-chu-phu"}`}>{x.phu}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-nen p-4 text-[13px] text-chu-phu">
            <span>Nếu cùng số tiền, cùng ngày đó đem gửi tiết kiệm lãi</span>
            <input type="number" min={0} max={20} step={0.1} value={laiSuat} onChange={(e) => datLaiSuat(Math.max(0, Number(e.target.value)))} className="so w-20 rounded-full border border-vien bg-nen-phu px-3 py-1 outline-none focus:border-nhan" />
            <span>
              %/năm thì bây giờ có <b className="so text-chu">{tienVn(tong.tk)}</b>, vàng đang{" "}
              <b className={`so ${mau(tong.giaTri - tong.tk)}`}>
                {tong.giaTri >= tong.tk ? "hơn" : "kém"} {tienVn(Math.abs(tong.giaTri - tong.tk))}
              </b>
              .
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead className="text-chu-phu">
                <tr className="border-b border-vien">
                  <th className="py-2 text-left font-medium">Ngày mua</th>
                  <th className="py-2 text-left font-medium">Loại · nơi mua</th>
                  <th className="py-2 text-right font-medium">Số chỉ</th>
                  <th className="py-2 text-right font-medium">Giá vốn/chỉ</th>
                  <th className="py-2 text-right font-medium">Tiệm mua lại/chỉ</th>
                  <th className="py-2 text-right font-medium">Lời / lỗ</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {dong.map(({ lan, ml, giaTri, soNgay }) => {
                  const l = giaTri != null ? giaTri - lan.tien : null;
                  return (
                    <tr key={lan.id} className="border-b border-vien/60">
                      <td className="py-2">
                        <p className="so">{ngayVn(lan.ngay)}</p>
                        <p className="text-[12px] text-chu-phu">{soNgay >= 365 ? `${so(soNgay / 365, 1)} năm` : `${so(soNgay)} ngày`}</p>
                      </td>
                      <td className="py-2">
                        <p>{TEN_LOAI[lan.loai]}</p>
                        <p className="text-[12px] text-chu-phu">
                          {tenTh(lan.th)}
                          {lan.ghiChu ? ` · ${lan.ghiChu}` : ""}
                        </p>
                      </td>
                      <td className="so py-2 text-right">{so(lan.chi, 1)}</td>
                      <td className="so py-2 text-right">{tienVn(lan.tien / lan.chi)}</td>
                      <td className="so py-2 text-right">
                        {ml ? tienVn(ml.gia) : "—"}
                        {ml && ml.noi !== tenTh(lan.th) && <p className="text-[11px] text-chu-phu">giá {ml.noi}</p>}
                      </td>
                      <td className={`so py-2 text-right font-semibold ${l != null ? mau(l) : ""}`}>
                        {l != null ? tienVn(l) : "—"}
                        {l != null && <p className="text-[12px] font-normal">{pt((l / lan.tien) * 100)}</p>}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => ghiSoVang(ds.filter((d) => d.id !== lan.id))}
                          className="rounded-full px-3 py-1 text-[12px] text-chu-phu hover:bg-nen hover:text-giam"
                          aria-label={`Xoá lần mua ngày ${ngayVn(lan.ngay)}`}
                        >
                          Xoá
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
        <button type="button" onClick={xuat} disabled={!ds.length} className="rounded-full bg-nen px-4 py-1.5 font-semibold text-chu-phu hover:text-chu disabled:opacity-40">
          Sao lưu ra tệp
        </button>
        <button type="button" onClick={() => tep.current?.click()} className="rounded-full bg-nen px-4 py-1.5 font-semibold text-chu-phu hover:text-chu">
          Nhập từ tệp
        </button>
        <input ref={tep} type="file" accept="application/json,.json" className="hidden" onChange={(e) => nhap(e.target.files?.[0])} />
        {ds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Xoá toàn bộ sổ vàng trên trình duyệt này? Nên sao lưu ra tệp trước.")) ghiSoVang([]);
            }}
            className="rounded-full px-4 py-1.5 font-semibold text-chu-phu hover:text-giam"
          >
            Xoá hết
          </button>
        )}
      </div>
      <p className="mt-3 text-[12px] text-chu-phu">
        Giá cập nhật {capNhat}. Lời lỗ tính theo giá tiệm mua vào hôm nay (số tiền bạn thật sự nhận khi bán), không phải giá niêm yết bán ra. Tiệm không có trong bảng
        thì dùng giá mua vào cao nhất giữa các thương hiệu Finlo theo dõi.
      </p>
    </div>
  );
}
