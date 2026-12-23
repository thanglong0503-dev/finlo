"use client";

import { useEffect, useState } from "react";
import { DAU_HASH, docGoi, docLink, nhanGoi, taoLink, type GoiChuyen } from "@/lib/chuyen-may";

const QR_TOI_DA = 1800; // dài hơn thì mã QR quá dày, máy ảnh điện thoại khó đọc

const moTa = (g: GoiChuyen) =>
  [
    g.danhMuc.length && `${g.danhMuc.length} mã trong danh mục`,
    g.theoDoi.length && `${g.theoDoi.length} mã theo dõi`,
    g.soVang.length && `${g.soVang.length} lần mua vàng`,
    g.bao.length && `${g.bao.length} mức báo giá`,
  ]
    .filter(Boolean)
    .join(", ");

const NUT = "h-9 rounded-full px-5 font-semibold";

// Mở link chuyển (…/danh-muc#nhan=…) thì hỏi trước khi ghi vào máy
export function NhanDuLieu() {
  const [goi, datGoi] = useState<GoiChuyen | null>(null);
  const [bao, datBao] = useState("");

  useEffect(() => {
    const xem = async () => {
      if (!location.hash.startsWith(DAU_HASH)) return;
      const g = await docLink(location.hash);
      // Xoá khỏi thanh địa chỉ để không nằm lại trong lịch sử hay bị gửi nhầm
      history.replaceState(null, "", location.pathname);
      datGoi(g);
      datBao(g ? "" : "Link chuyển dữ liệu bị thiếu hoặc sai, hãy tạo lại ở máy cũ.");
    };
    void xem();
    window.addEventListener("hashchange", xem);
    return () => window.removeEventListener("hashchange", xem);
  }, []);

  if (!goi) return bao ? <p role="status" className="mt-6 rounded-2xl border border-vien p-4 text-chu-phu">{bao}</p> : null;
  return <HoiNhan goi={goi} xong={(cau) => { datGoi(null); datBao(cau); }} />;
}

function HoiNhan({ goi, xong }: { goi: GoiChuyen; xong: (cau: string) => void }) {
  const lam = (thay: boolean) => xong(nhanGoi(goi, thay) ? `Đã nhận ${moTa(goi)}.` : "Trình duyệt không cho lưu dữ liệu, có thể bạn đang ở chế độ riêng tư.");
  return (
    <section role="alertdialog" aria-label="Nhận dữ liệu từ máy khác" className="mt-6 rounded-2xl border border-nhan bg-nen-phu p-4">
      <p className="font-semibold">Nhận dữ liệu từ máy khác</p>
      <p className="mt-1 text-[13px] text-chu-phu">Link này có {moTa(goi)}. Chỉ nhận nếu chính bạn tạo link.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => lam(false)} className={`${NUT} bg-chu text-nen hover:bg-nhan hover:text-white`}>
          Thêm phần chưa có
        </button>
        <button type="button" onClick={() => lam(true)} className={`${NUT} bg-nen-noi`}>
          Thay dữ liệu trên máy này
        </button>
        <button type="button" onClick={() => xong("")} className={`${NUT} text-chu-phu hover:text-chu`}>
          Bỏ qua
        </button>
      </div>
    </section>
  );
}

export function ChuyenMay() {
  const [link, datLink] = useState("");
  const [qr, datQr] = useState("");
  const [bao, datBao] = useState("");
  const [dan, datDan] = useState("");
  const [goi, datGoi] = useState<GoiChuyen | null>(null);

  const tao = async () => {
    const g = docGoi();
    if (!moTa(g)) return datBao("Máy này chưa có dữ liệu nào để chuyển.");
    const l = await taoLink(g);
    const { toString } = await import("qrcode");
    datQr(l.length <= QR_TOI_DA ? await toString(l, { type: "svg", margin: 2, errorCorrectionLevel: "L" }).catch(() => "") : "");
    datLink(l);
    datBao(`Gồm ${moTa(g)}.`);
  };
  const chep = async () => {
    try {
      await navigator.clipboard.writeText(link);
      datBao("Đã chép link. Gửi cho chính bạn rồi mở ở máy kia.");
    } catch {
      datBao("Trình duyệt không cho chép, hãy bấm giữ vào link để chép.");
    }
  };

  return (
    <section className="rounded-2xl bg-nen-phu p-4">
      <h2 className="font-semibold">Dùng trên máy khác</h2>
      <p className="mt-1 text-[13px] text-chu-phu">
        Chép danh mục, mã theo dõi, sổ vàng và mức báo giá sang điện thoại hoặc máy tính khác, không cần tài khoản. Đây là chép một lần: sau này sửa ở máy nào thì máy đó đổi, muốn giống nhau thì
        chép lại.
      </p>
      {!link ? (
        <button type="button" onClick={tao} className={`${NUT} mt-3 bg-nen-noi`}>
          Tạo mã chuyển
        </button>
      ) : (
        <div className="mt-3 flex flex-wrap items-start gap-4">
          {qr && <div role="img" aria-label="Mã QR chuyển dữ liệu" className="size-52 shrink-0 overflow-hidden rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: qr }} />}
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-[13px]">{qr ? "Mở máy ảnh ở máy kia và quét mã, hoặc chép link." : "Dữ liệu dài nên không vừa mã QR, hãy chép link."}</p>
            <input readOnly value={link} aria-label="Link chuyển dữ liệu" onFocus={(e) => e.target.select()} className="mt-2 h-9 w-full rounded-full border border-vien bg-nen px-4 text-[12px] text-chu-phu" />
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={chep} className={`${NUT} bg-chu text-nen hover:bg-nhan hover:text-white`}>
                Chép link
              </button>
              <button
                type="button"
                onClick={() => {
                  datLink("");
                  datBao("");
                }}
                className={`${NUT} text-chu-phu hover:text-chu`}
              >
                Đóng
              </button>
            </div>
            <p className="mt-2 text-[12px] text-chu-phu">Dữ liệu nằm ngay trong link và mã QR, ai có đều xem được, nên đừng gửi cho người khác. Finlo không nhận bản nào.</p>
          </div>
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const g = await docLink(dan);
          if (!g) return datBao("Link chưa đúng, hãy chép lại đầy đủ từ máy cũ.");
          datBao("");
          datDan("");
          datGoi(g);
        }}
        className="mt-4 flex flex-wrap gap-2 border-t border-vien pt-4"
      >
        <input value={dan} onChange={(e) => datDan(e.target.value)} placeholder="Dán link từ máy khác" aria-label="Dán link từ máy khác" autoComplete="off" className="h-9 min-w-0 flex-1 basis-56 rounded-full border border-vien bg-nen px-4 outline-none focus:border-nhan" />
        <button type="submit" disabled={!dan.trim()} className={`${NUT} bg-nen-noi disabled:opacity-40`}>
          Nhận
        </button>
      </form>
      <p className="mt-2 text-[12px] text-chu-phu">Trên iPhone, quét mã sẽ mở Safari, còn app Finlo cài ở màn hình chính lưu dữ liệu riêng. Muốn dùng trong app thì chép link rồi dán vào ô này ngay trong app.</p>
      {goi && (
        <HoiNhan
          goi={goi}
          xong={(cau) => {
            datGoi(null);
            datBao(cau);
          }}
        />
      )}
      <p role="status" className="mt-2 min-h-5 text-[12px] text-chu-phu">
        {bao}
      </p>
    </section>
  );
}
