"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BieuDoVangLs } from "@/components/vang/BieuDoVangLs";
import type { NenCB } from "@/lib/chi-bao";
import { mauTangGiam } from "@/lib/dinh-dang";
import { ngayVN } from "@/lib/lich-nghi";
import { chayThu, noiMachGia, QUY_TAC, soPhienBatThuong, tinHieuGiu, type KhoaQuyTac, type LenhThu } from "@/lib/thu-chien-luoc";

const KHOANG = [
  { nam: 3, nhan: "3 năm" },
  { nam: 5, nhan: "5 năm" },
  { nam: 10, nhan: "10 năm" },
  { nam: 0, nhan: "Tất cả" },
];
const CAT_LO = [0, 5, 7, 10, 15, 20];
const VON = [20, 50, 100, 500, 1000]; // triệu đồng
const LY_DO: Record<LenhThu["lyDo"], string> = { "tin-hieu": "Quy tắc báo bán", "cat-lo": "Cắt lỗ", "dang-giu": "Đang giữ" };
const SO_LENH_HIEN = 10;

const so = (x: number, le = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: le });
const pt = (x: number, le = 1) => {
  const chu = so(Math.abs(x), le);
  return `${/[1-9]/.test(chu) ? (x > 0 ? "+" : "−") : ""}${chu}%`;
};
const tien = (x: number) => (x >= 1e9 ? `${so(x / 1e9, 2)} tỷ` : `${so(x / 1e6, 1)} triệu`);
const ngay = (giay: number) => ngayVN(giay).split("-").reverse().join("/");
const O = "h-10 w-full rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan";

export type CaiDatThu = { ma: string; quyTac: KhoaQuyTac; a: number; b: number; nam: number; catLo: number };
type TaiVe = { ma: string; nen: NenCB[] | null }; // null: không có dữ liệu

export function ThuChienLuoc({ dau }: { dau: CaiDatThu }) {
  const [ma, setMa] = useState(dau.ma);
  const [nhap, setNhap] = useState(dau.ma);
  const [quyTac, setQuyTac] = useState(dau.quyTac);
  const [a, setA] = useState(dau.a);
  const [b, setB] = useState(dau.b);
  const [nam, setNam] = useState(dau.nam);
  const [catLo, setCatLo] = useState(dau.catLo);
  const [von, setVon] = useState(100);
  const [danhSach, setDanhSach] = useState<{ ma: string; ten: string }[]>([]);
  const [taiVe, setTaiVe] = useState<TaiVe | null>(null);
  const [vni, setVni] = useState<[number, number][]>([]);
  const [hetLenh, setHetLenh] = useState(false);

  useEffect(() => {
    fetch("/api/danh-sach-ma").then((r) => (r.ok ? r.json() : [])).then(setDanhSach).catch(() => {});
    fetch("/api/nen-chi-so/VNINDEX").then((r) => (r.ok ? r.json() : [])).then(setVni).catch(() => {});
  }, []);

  useEffect(() => {
    let bo = false;
    fetch(`/api/nen/${ma}`)
      .then((r) => (r.ok ? (r.json() as Promise<NenCB[]>) : null))
      .then((nen) => !bo && setTaiVe({ ma, nen: nen?.length ? noiMachGia(nen) : null }))
      .catch(() => !bo && setTaiVe({ ma, nen: null }));
    return () => {
      bo = true;
    };
  }, [ma]);

  // Giữ lựa chọn trên đường dẫn để gửi cho người khác xem đúng kết quả này
  useEffect(() => {
    window.history.replaceState(null, "", `/thu-chien-luoc?ma=${ma}&qt=${quyTac}&a=${a}&b=${b}&nam=${nam}&cl=${catLo}`);
  }, [ma, quyTac, a, b, nam, catLo]);

  const qt = QUY_TAC.find((q) => q.khoa === quyTac)!;
  const nen = taiVe?.ma === ma ? taiVe.nen : undefined;

  const kq = useMemo(() => {
    if (!nen) return null;
    const cuoi = nen[nen.length - 1].time;
    const moc = nam ? cuoi - nam * 365.25 * 86400 : 0;
    const dem = quyTac === "macd" ? 35 : Math.max(a, quyTac === "rsi" ? 15 : b); // số phiên đầu cần để tính chỉ báo
    const tu = Math.max(dem, nen.findIndex((x) => x.time >= moc));
    if (nen.length - tu < 60) return "ngan" as const;
    const goc = von * 1e6;
    const thu = chayThu(nen, tinHieuGiu(nen, quyTac, a, b), { tu, von: goc, catLo });
    const giu = chayThu(nen, nen.map(() => true), { tu, von: goc });
    const ngayTT = nen.slice(tu).map((x) => ngayVN(x.time));
    // VN-Index: phiên nào chỉ số thiếu thì dùng số gần nhất trước đó
    const theoNgay = new Map(vni.map(([t, x]) => [ngayVN(t), x]));
    let gan = theoNgay.get(ngayTT[0]) ?? null;
    const gocVni = gan;
    const vniTs = gocVni ? ngayTT.map((d) => ((gan = theoNgay.get(d) ?? gan)! / gocVni) * goc) : null;
    const soNam = (cuoi - nen[tu].time) / (365.25 * 86400);
    const giua = ngayTT.length >> 1;
    const hai = (ts: number[]) => [(ts[giua] / goc - 1) * 100, (ts[ts.length - 1] / ts[giua] - 1) * 100];
    const duong = (ts: number[]) => ts.map((x, i) => ({ time: ngayTT[i], value: Math.round(x) }));
    const xong = thu.lenh.filter((l) => l.ban != null);
    const thang = xong.filter((l) => l.lai > 0);
    const thua = xong.filter((l) => l.lai <= 0);
    const tb = (ds: LenhThu[]) => (ds.length ? ds.reduce((s, l) => s + l.lai, 0) / ds.length : null);
    // Giá trị khớp mỗi phiên ở mức giữa: vốn lớn so với mức này thì ngoài đời khó mua đủ
    const gt = nen.slice(-250).map((x) => x.close * x.volume).sort((x, y) => x - y);
    return {
      thu, giu, soNam, giua, xong, thang, thuaTb: tb(thua), thangTb: tb(thang), tuNgay: nen[tu].time, denNgay: cuoi, giuaNgay: nen[tu + giua].time,
      vniLai: vniTs ? (vniTs[vniTs.length - 1] / goc - 1) * 100 : null,
      moiNam: (lai: number) => (Math.pow(1 + lai / 100, 1 / soNam) - 1) * 100,
      haiThu: hai(thu.taiSan), haiGiu: hai(giu.taiSan),
      batThuong: soPhienBatThuong(nen, tu),
      itGiaoDich: gt[gt.length >> 1] < goc * 10,
      thieuNam: nam > 0 && soNam < nam - 0.5,
      bieuDo: [
        { ten: "Theo quy tắc", diem: duong(thu.taiSan), mau: "--nhan" },
        { ten: `Mua ${ma} rồi giữ`, diem: duong(giu.taiSan), mau: "--chu" },
        ...(vniTs ? [{ ten: "VN-Index", diem: duong(vniTs), mau: "--chu-phu", dut: true }] : []),
      ],
    };
  }, [nen, ma, quyTac, a, b, nam, catLo, von, vni]);

  const doiMa = () => {
    const m = nhap.trim().toUpperCase();
    if (/^[A-Z0-9]{3}$/.test(m)) {
      setMa(m);
      setHetLenh(false);
    }
  };
  const nut = (dang: boolean) => `rounded-full px-4 py-1.5 font-semibold ${dang ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`;
  const nhanO = "mb-1 block text-[12px] text-chu-phu";
  const lenhMoi = kq && kq !== "ngan" ? [...kq.thu.lenh].reverse() : [];

  return (
    <>
      <section className="rounded-3xl bg-nen-phu p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              doiMa();
            }}
          >
            <label className={nhanO} htmlFor="ma-thu">Mã cổ phiếu</label>
            <input id="ma-thu" list="ds-ma-thu" value={nhap} maxLength={3} autoComplete="off" onChange={(e) => setNhap(e.target.value.toUpperCase())} onBlur={doiMa} className={`${O} font-semibold uppercase`} />
            <datalist id="ds-ma-thu">
              {danhSach.map((x) => (
                <option key={x.ma} value={x.ma}>{x.ten}</option>
              ))}
            </datalist>
          </form>
          <label className="col-span-2 sm:col-span-2">
            <span className={nhanO}>Quy tắc</span>
            <select
              value={quyTac}
              onChange={(e) => {
                const q = QUY_TAC.find((x) => x.khoa === e.target.value)!;
                setQuyTac(q.khoa);
                setA(q.macDinh[0]);
                setB(q.macDinh[1]);
              }}
              className={O}
            >
              {QUY_TAC.map((q) => (
                <option key={q.khoa} value={q.khoa}>{q.ten}</option>
              ))}
            </select>
          </label>
          {qt.thamSo.map((t, i) => (
            <label key={t.nhan}>
              <span className={nhanO}>{t.nhan}</span>
              <select value={i ? b : a} onChange={(e) => (i ? setB : setA)(Number(e.target.value))} className={`${O} so`}>
                {t.chon.map((x) => (
                  // Đường ngắn phải ngắn hơn đường dài
                  <option key={x} value={x} disabled={quyTac === "ma-cat" && (i ? x <= a : x >= b)}>{x}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            <span className={nhanO}>Cắt lỗ</span>
            <select value={catLo} onChange={(e) => setCatLo(Number(e.target.value))} className={`${O} so`}>
              {CAT_LO.map((x) => (
                <option key={x} value={x}>{x ? `Lỗ ${x}% thì bán` : "Không dùng"}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={nhanO}>Số tiền ban đầu</span>
            <select value={von} onChange={(e) => setVon(Number(e.target.value))} className={`${O} so`}>
              {VON.map((x) => (
                <option key={x} value={x}>{x >= 1000 ? `${x / 1000} tỷ` : `${x} triệu`}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex gap-1 rounded-full bg-nen p-1">
            {KHOANG.map((k) => (
              <button key={k.nam} type="button" aria-pressed={nam === k.nam} onClick={() => setNam(k.nam)} className={nut(nam === k.nam)}>{k.nhan}</button>
            ))}
          </div>
          <p className="min-w-0 flex-1 basis-72 text-chu-phu">
            {qt.moTa(a, b)}
            {catLo > 0 && ` Lỗ ${catLo}% thì bán, chờ quy tắc báo mua lại từ đầu.`}
          </p>
        </div>
      </section>

      {nen === undefined && <div className="mt-4 h-[520px] animate-pulse rounded-3xl bg-nen-phu" />}
      {nen === null && <p className="mt-4 rounded-3xl bg-nen-phu p-8 text-center text-chu-phu">Không có dữ liệu giá cho mã {ma}. Kiểm tra lại mã rồi thử tiếp.</p>}
      {kq === "ngan" && <p className="mt-4 rounded-3xl bg-nen-phu p-8 text-center text-chu-phu">Mã {ma} chưa đủ phiên giao dịch để thử quy tắc này. Chọn đường trung bình ngắn hơn hoặc mã khác.</p>}

      {kq && kq !== "ngan" && (
        <>
          <section className="mt-4 rounded-3xl bg-nen-phu p-4 sm:p-6">
            <p className="text-[18px] leading-relaxed">
              Từ {ngay(kq.tuNgay)} tới {ngay(kq.denNgay)}, <b className="so">{tien(von * 1e6)}</b> làm theo quy tắc thành{" "}
              <b className={`so ${mauTangGiam(kq.thu.lai)}`}>{tien(kq.thu.taiSan[kq.thu.taiSan.length - 1])}</b>. Mua {ma} rồi giữ nguyên thành{" "}
              <b className={`so ${mauTangGiam(kq.giu.lai)}`}>{tien(kq.giu.taiSan[kq.giu.taiSan.length - 1])}</b>.
            </p>
            {kq.thieuNam && <p className="mt-2 text-chu-phu">Mã này chỉ đủ dữ liệu cho {so(kq.soNam, 1)} năm.</p>}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead>
                  <tr className="border-b border-vien text-[12px] text-chu-phu">
                    <th className="py-2 text-left font-medium" />
                    <th className="py-2 pl-4 text-right font-medium">Lãi lỗ</th>
                    <th className="py-2 pl-4 text-right font-medium">Mỗi năm</th>
                    <th className="py-2 pl-4 text-right font-medium" title="Tài sản rơi nhiều nhất từ đỉnh xuống đáy sau đó">Sụt sâu nhất</th>
                    <th className="py-2 pl-4 text-right font-medium" title={`Chia đôi giai đoạn tại ${ngay(kq.giuaNgay)}`}>Nửa đầu</th>
                    <th className="py-2 pl-4 text-right font-medium">Nửa sau</th>
                  </tr>
                </thead>
                <tbody className="so">
                  {[
                    { ten: "Theo quy tắc", k: kq.thu, hai: kq.haiThu },
                    { ten: `Mua ${ma} rồi giữ`, k: kq.giu, hai: kq.haiGiu },
                  ].map((d) => (
                    <tr key={d.ten} className="border-b border-vien">
                      <td className="py-2.5 font-semibold">{d.ten}</td>
                      <td className={`py-2.5 pl-4 text-right font-semibold ${mauTangGiam(d.k.lai)}`}>{pt(d.k.lai)}</td>
                      <td className="py-2.5 pl-4 text-right">{pt(kq.moiNam(d.k.lai))}</td>
                      <td className="py-2.5 pl-4 text-right">{pt(d.k.sut)}</td>
                      {d.hai.map((x, i) => (
                        <td key={i} className={`py-2.5 pl-4 text-right ${mauTangGiam(x)}`}>{pt(x)}</td>
                      ))}
                    </tr>
                  ))}
                  {kq.vniLai != null && (
                    <tr>
                      <td className="py-2.5 text-chu-phu">VN-Index, chưa gồm cổ tức</td>
                      <td className={`py-2.5 pl-4 text-right ${mauTangGiam(kq.vniLai)}`}>{pt(kq.vniLai)}</td>
                      <td className="py-2.5 pl-4 text-right">{pt(kq.moiNam(kq.vniLai))}</td>
                      <td colSpan={3} />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[13px] text-chu-phu">Nửa đầu lãi mà nửa sau lỗ, hoặc ngược lại, là dấu hiệu quy tắc chỉ hợp một giai đoạn.</p>
          </section>

          <section className="mt-4 rounded-3xl bg-nen-phu p-4 sm:p-6">
            <h2 className="mb-3 text-[20px] font-bold tracking-[-0.02em]">Tài sản qua thời gian</h2>
            <BieuDoVangLs duong={kq.bieuDo} kieuSo="trieu" log={kq.soNam > 6} cao={380} />
            <p className="mt-2 text-[12px] text-chu-phu">Triệu đồng{kq.soNam > 6 ? ", thang logarit: khoảng cách bằng nhau là mức tăng bằng nhau tính theo %" : ""}.</p>
          </section>

          <section className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { nhan: "Số lần mua", chinh: so(kq.thu.lenh.length), phu: `Có cổ phiếu ${so(kq.thu.phienGiu)}% thời gian` },
              { nhan: "Lệnh có lãi", chinh: kq.xong.length ? `${so((kq.thang.length / kq.xong.length) * 100)}%` : "—", phu: `${kq.thang.length} trên ${kq.xong.length} lệnh đã bán` },
              { nhan: "Lãi, lỗ trung bình một lệnh", chinh: `${kq.thangTb == null ? "—" : pt(kq.thangTb)} / ${kq.thuaTb == null ? "—" : pt(kq.thuaTb)}`, phu: "Đã trừ phí và thuế" },
              { nhan: "Phí và thuế đã trả", chinh: tien(kq.thu.phiThue), phu: `Bằng ${so((kq.thu.phiThue / (von * 1e6)) * 100, 1)}% số tiền ban đầu` },
            ].map((t) => (
              <div key={t.nhan} className="rounded-2xl bg-nen-phu p-4">
                <p className="text-[13px] text-chu-phu">{t.nhan}</p>
                <p className="so mt-1 text-[20px] font-bold">{t.chinh}</p>
                <p className="so mt-0.5 text-[12px] text-chu-phu">{t.phu}</p>
              </div>
            ))}
          </section>

          {(kq.xong.length < 10 || kq.batThuong > 0 || kq.itGiaoDich || kq.thu.khongDuLo) && (
            <section className="mt-4 rounded-3xl border border-vien p-4 sm:p-6">
              <h2 className="font-bold">Cẩn thận khi đọc kết quả này</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-chu-phu">
                {kq.xong.length < 10 && <li>Mới có {kq.xong.length} lệnh đã bán, quá ít để kết luận quy tắc tốt hay dở. Thử chọn giai đoạn dài hơn.</li>}
                {kq.batThuong > 0 && <li>Có {kq.batThuong} phiên giá nhảy quá mọi biên độ, có thể do dữ liệu chưa điều chỉnh. Lãi lỗ dễ bị sai.</li>}
                {kq.itGiaoDich && <li>Mã này giao dịch ít so với số tiền đã chọn. Ngoài đời khó mua bán đủ ở giá đã tính.</li>}
                {kq.thu.khongDuLo && <li>Có lúc số tiền không đủ mua một lô 100 cổ phiếu nên bỏ lỡ lệnh. Thử tăng số tiền ban đầu.</li>}
              </ul>
            </section>
          )}

          {lenhMoi.length > 0 && (
            <section className="mt-4 rounded-3xl bg-nen-phu p-4 sm:p-6">
              <h2 className="text-[20px] font-bold tracking-[-0.02em]">Từng lần mua bán</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="so w-full min-w-[620px]">
                  <thead>
                    <tr className="border-b border-vien text-[12px] text-chu-phu">
                      <th className="py-2 text-left font-medium">Ngày mua</th>
                      <th className="py-2 pl-4 text-right font-medium">Giá mua</th>
                      <th className="py-2 pl-6 text-left font-medium">Ngày bán</th>
                      <th className="py-2 pl-4 text-right font-medium">Giá bán</th>
                      <th className="py-2 pl-4 text-right font-medium">Giữ (phiên)</th>
                      <th className="py-2 pl-4 text-right font-medium">Lãi lỗ</th>
                      <th className="py-2 pl-6 text-left font-medium">Lý do bán</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(hetLenh ? lenhMoi : lenhMoi.slice(0, SO_LENH_HIEN)).map((l) => (
                      <tr key={l.mua} className="border-b border-vien last:border-b-0">
                        <td className="py-2.5">{ngay(l.mua)}</td>
                        <td className="py-2.5 pl-4 text-right">{so(l.giaMua / 1000, 2)}</td>
                        <td className="py-2.5 pl-6">{l.ban ? ngay(l.ban) : "—"}</td>
                        <td className="py-2.5 pl-4 text-right">{l.ban ? "" : "nay "}{so(l.giaBan / 1000, 2)}</td>
                        <td className="py-2.5 pl-4 text-right">{l.soPhien}</td>
                        <td className={`py-2.5 pl-4 text-right font-semibold ${mauTangGiam(l.lai)}`}>{pt(l.lai)}</td>
                        <td className="py-2.5 pl-6 text-chu-phu">{LY_DO[l.lyDo]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {lenhMoi.length > SO_LENH_HIEN && (
                <button type="button" onClick={() => setHetLenh((x) => !x)} className="mt-3 rounded-full bg-nen-noi px-4 py-2 font-semibold hover:text-nhan">
                  {hetLenh ? "Thu gọn" : `Xem cả ${lenhMoi.length} lần`}
                </button>
              )}
              <p className="mt-3 text-[12px] text-chu-phu">
                Nghìn đồng, giá đã điều chỉnh cổ tức và chia tách nên khác giá trên bảng điện ngày đó.{" "}
                <Link href={`/co-phieu/${ma}/ky-thuat`} prefetch={false} className="text-nhan hover:underline">Xem phân tích kỹ thuật {ma}</Link>
              </p>
            </section>
          )}
        </>
      )}
    </>
  );
}
