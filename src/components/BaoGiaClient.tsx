"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { chuGia, ghiBao, hienThongBao, khoaGia, layGiaBao, linkBao, quyenBao, tenBao, TOI_DA_BAO, useBao, VANG_BAO, xinQuyen, type LoaiBao, type MucBao } from "@/lib/canh-bao";

const LOAI: { k: LoaiBao; ten: string }[] = [
  { k: "ck", ten: "Cổ phiếu" },
  { k: "ts", ten: "Tiền số" },
  { k: "vang", ten: "Vàng" },
];

// "20,5" hoặc "20.5" -> 20.5; "3.657,5" -> 3657.5; "95.000" với tiền số hiểu là chín mươi lăm nghìn
function docSo(t: string) {
  const s = t.trim().replace(/\s/g, "");
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  return Number(/^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
}
// Người dùng gõ cổ phiếu theo nghìn đồng, vàng SJC theo triệu đồng
const heSo = (loai: LoaiBao, ma: string) => (loai === "ck" ? 1000 : loai === "vang" && ma === "SJC" ? 1e6 : 1);

const luc = (ms: number) => {
  const d = new Date(ms);
  const h = (x: number) => String(x).padStart(2, "0");
  return `${h(d.getHours())}:${h(d.getMinutes())} ngày ${h(d.getDate())}/${h(d.getMonth() + 1)}`;
};
const khongDoi = () => () => {};
const dangKyHash = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};

export function BaoGiaClient() {
  // Mở từ nút "Báo giá" ở trang mã: /canh-bao#ck-FPT. key đổi theo hash để biểu mẫu điền sẵn đúng mã.
  const hash = useSyncExternalStore(dangKyHash, () => location.hash.slice(1), () => "");
  return (
    <div className="mt-6 space-y-6">
      <ThongBao />
      <BieuMau key={hash} hash={hash} />
      <DanhSach />
    </div>
  );
}

function ThongBao() {
  const quyenDau = useSyncExternalStore(khongDoi, quyenBao, () => "default" as const);
  const [doi, datDoi] = useState<ReturnType<typeof quyenBao> | null>(null);
  const [thu, datThu] = useState("");
  const quyen = doi ?? quyenDau;
  const nut = "h-9 shrink-0 rounded-full px-5 font-semibold";
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-nen-phu p-4">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">
          {quyen === "granted" ? "Thông báo đã bật" : quyen === "denied" ? "Thông báo đang bị chặn" : quyen === "khong-ho-tro" ? "Trình duyệt này chưa hỗ trợ thông báo" : "Bật thông báo trên máy này"}
        </p>
        <p className="mt-0.5 text-[13px] text-chu-phu">
          {quyen === "granted"
            ? thu || "Giá chạm mức thì hiện thông báo của máy, kể cả khi bạn đang ở tab khác."
            : quyen === "denied"
              ? "Mở phần cài đặt của trình duyệt cho trang này, đổi Thông báo sang Cho phép rồi tải lại trang."
              : quyen === "khong-ho-tro"
                ? "Trên iPhone, hãy cài Finlo ra màn hình chính rồi mở từ đó. Chưa bật được thì Finlo vẫn báo ngay trong trang."
                : "Chưa bật thì Finlo chỉ báo bằng khung nhỏ trong trang."}
        </p>
      </div>
      {quyen === "default" && (
        <button type="button" onClick={async () => datDoi(await xinQuyen())} className={`${nut} bg-chu text-nen hover:bg-nhan hover:text-white`}>
          Bật thông báo
        </button>
      )}
      {quyen === "granted" && (
        <button
          type="button"
          onClick={async () => datThu((await hienThongBao("Finlo thử thông báo", "Báo giá sẽ hiện như thế này.", "/canh-bao", "thu")) ? "Đã gửi thử. Không thấy thì kiểm tra cài đặt thông báo của máy." : "Máy chưa hiện được thông báo.")}
          className={`${nut} bg-nen-noi`}
        >
          Thử
        </button>
      )}
    </section>
  );
}

function BieuMau({ hash }: { hash: string }) {
  const m = /^(ck|ts|vang)-([A-Z0-9-]{1,12})$/i.exec(hash);
  const ds = useBao();
  const [loai, datLoai] = useState<LoaiBao>((m?.[1].toLowerCase() as LoaiBao) ?? "ck");
  const [maGo, datMaGo] = useState(m ? m[2].toUpperCase() : "");
  const [mucGo, datMucGo] = useState("");
  const [gia, datGia] = useState<{ khoa: string; gia: number | null } | null>(null);
  const [loi, datLoi] = useState("");

  const ma = loai === "vang" ? (VANG_BAO.some((v) => v.ma === maGo) ? maGo : "SJC") : maGo.trim().toUpperCase();
  const khoa = khoaGia({ loai, ma });
  const giaNay = gia?.khoa === khoa ? gia.gia : undefined; // undefined: chưa hỏi xong
  const donVi = loai === "ck" ? "nghìn đồng" : loai === "vang" ? VANG_BAO.find((v) => v.ma === ma)!.donVi : "USD";

  // Gõ xong mã nửa giây thì hỏi giá hiện tại
  useEffect(() => {
    if (!/^[A-Z0-9-]{2,12}$/.test(ma)) return;
    let bo = false;
    const id = setTimeout(async () => {
      const g = (await layGiaBao([{ loai, ma }])).get(khoa) ?? null;
      if (!bo) datGia({ khoa, gia: g });
    }, 500);
    return () => {
      bo = true;
      clearTimeout(id);
    };
  }, [loai, ma, khoa]);

  const them = async (e: React.FormEvent) => {
    e.preventDefault();
    const muc = docSo(mucGo) * heSo(loai, ma);
    if (!/^[A-Z0-9-]{2,12}$/.test(ma)) return datLoi("Nhập mã trước đã.");
    if (!(muc > 0)) return datLoi(`Nhập mức giá theo ${donVi}.`);
    if (ds.length >= TOI_DA_BAO) return datLoi(`Tối đa ${TOI_DA_BAO} mức, hãy xoá bớt mức cũ.`);
    const g = giaNay ?? (await layGiaBao([{ loai, ma }])).get(khoa);
    if (!g) return datLoi(`Không tìm thấy giá của ${ma}. Kiểm tra lại mã.`);
    if (g === muc) return datLoi("Giá đang đúng bằng mức này rồi.");
    if (muc > g * 20 || muc < g / 20) return datLoi(`Mức này cách quá xa giá hiện tại (${chuGia({ loai, ma }, g)}). Kiểm tra lại đơn vị ${donVi}.`);
    const moi: MucBao = { id: `${Date.now().toString(36)}-${ma}`, loai, ma, muc, huong: muc > g ? "len" : "xuong", tao: Date.now() };
    if (!ghiBao([moi, ...ds])) return datLoi("Trình duyệt không cho lưu dữ liệu, có thể bạn đang ở chế độ riêng tư.");
    datLoi(`Đã đặt: báo khi ${tenBao(moi)} ${moi.huong === "len" ? "lên tới" : "xuống tới"} ${chuGia(moi, muc)}.`);
    datMucGo("");
  };

  const O = "h-10 w-full rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan";
  return (
    <form onSubmit={them} className="rounded-2xl bg-nen-phu p-4">
      <div className="flex w-fit gap-1 rounded-full bg-nen p-1">
        {LOAI.map((l) => (
          <button
            key={l.k}
            type="button"
            aria-pressed={loai === l.k}
            onClick={() => {
              datLoai(l.k);
              datMaGo("");
              datLoi("");
            }}
            className={`rounded-full px-4 py-1.5 font-semibold ${loai === l.k ? "bg-chu text-nen" : "text-chu-phu hover:text-chu"}`}
          >
            {l.ten}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="block">
          <span className="mb-1 block text-[12px] text-chu-phu">{loai === "vang" ? "Loại vàng" : loai === "ck" ? "Mã cổ phiếu" : "Mã tiền số"}</span>
          {loai === "vang" ? (
            <select value={ma} onChange={(e) => datMaGo(e.target.value)} className={O}>
              {VANG_BAO.map((v) => (
                <option key={v.ma} value={v.ma}>
                  {v.ten}
                </option>
              ))}
            </select>
          ) : (
            <input value={maGo} onChange={(e) => datMaGo(e.target.value)} placeholder={loai === "ck" ? "FPT" : "BTC"} autoComplete="off" className={`${O} uppercase`} />
          )}
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-chu-phu">Báo khi giá tới ({donVi})</span>
          <input value={mucGo} onChange={(e) => datMucGo(e.target.value)} inputMode="decimal" autoComplete="off" className={`${O} tabular-nums`} />
        </label>
        <button type="submit" className="h-10 self-end rounded-full bg-chu px-6 font-semibold text-nen hover:bg-nhan hover:text-white">
          Đặt mức
        </button>
      </div>
      <p role="status" className="so mt-2 min-h-5 text-[12px] text-chu-phu">
        {loi || (giaNay ? `Giá hiện tại của ${tenBao({ loai, ma })}: ${chuGia({ loai, ma }, giaNay)}. Đặt cao hơn thì báo khi giá lên, thấp hơn thì báo khi giá xuống.` : giaNay === null ? `Chưa thấy giá của ${ma}.` : "")}
      </p>
    </form>
  );
}

function DanhSach() {
  const ds = useBao();
  const cho = ds.filter((b) => !b.bao);
  const roi = ds.filter((b) => b.bao).sort((a, b) => b.bao!.luc - a.bao!.luc);
  if (!ds.length) return <p className="rounded-2xl border border-vien p-6 text-chu-phu">Chưa đặt mức nào. Chọn mã và mức giá ở trên, Finlo sẽ báo khi giá chạm tới.</p>;
  const dong = (b: MucBao) => (
    <li key={b.id} className="flex items-center justify-between gap-3 border-b border-vien px-4 py-3 last:border-0">
      <div className="min-w-0">
        <Link href={linkBao(b)} prefetch={false} className="font-semibold text-nhan hover:underline">
          {tenBao(b)}
        </Link>
        <p className="so text-[13px] text-chu-phu">
          {b.huong === "len" ? "Lên tới" : "Xuống tới"} {chuGia(b, b.muc)}
          {b.bao && ` · đã báo lúc ${luc(b.bao.luc)}, giá ${chuGia(b, b.bao.gia)}`}
        </p>
      </div>
      <button type="button" onClick={() => ghiBao(ds.filter((x) => x.id !== b.id))} aria-label={`Xoá mức ${tenBao(b)} ${chuGia(b, b.muc)}`} className="shrink-0 text-chu-phu hover:text-giam">
        Xoá
      </button>
    </li>
  );
  return (
    <>
      {cho.length > 0 && (
        <section>
          <h2 className="font-semibold">Đang chờ ({cho.length})</h2>
          <ul className="mt-2 rounded-2xl border border-vien">{cho.map(dong)}</ul>
        </section>
      )}
      {roi.length > 0 && (
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Đã báo ({roi.length})</h2>
            <button type="button" onClick={() => ghiBao(cho)} className="text-[13px] text-chu-phu hover:text-giam">
              Xoá hết mục đã báo
            </button>
          </div>
          <ul className="mt-2 rounded-2xl border border-vien">{roi.map(dong)}</ul>
        </section>
      )}
    </>
  );
}
