import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BangMo } from "@/components/KhungCho";
import { DauTrang, soVn, The } from "@/components/vang/KhoiVang";
import { SoVang, type BangGiaChi, type GiaChi } from "@/components/vang/SoVang";
import { layBangVang, type BangVang } from "@/lib/mofi";

export const metadata: Metadata = {
  title: "Sổ vàng cá nhân: ghi các lần mua vàng, xem lời lỗ thật",
  description: "Ghi lại các lần mua vàng miếng, nhẫn tròn trơn; Finlo tính lời lỗ theo giá tiệm mua lại hôm nay, so với gửi tiết kiệm và chỉ ra tiệm mua lại giá cao nhất.",
};

export default function TrangSoVang() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <DauTrang
        nhan="Kim loại quý · Sổ vàng"
        tieuDe="Sổ vàng của bạn"
        moTa="Ghi lại những lần mua vàng: ngày, tiệm, loại vàng, số chỉ, số tiền đã trả. Finlo tính bạn đang lời lỗ thật bao nhiêu nếu đem bán hôm nay, tức theo giá tiệm mua vào chứ không phải giá niêm yết bán ra. Sổ chỉ lưu trên trình duyệt của bạn, không cần đăng nhập."
      />
      <Suspense fallback={<BangMo dong={6} />}>
        <NoiDung />
      </Suspense>
    </div>
  );
}

const chi = (g: { mua: number | null; ban: number } | undefined, chia = 1): GiaChi | null =>
  g && g.ban > 0 ? { mua: g.mua ? Math.round(g.mua / chia) : null, ban: Math.round(g.ban / chia) } : null;

function bangGia(vang: BangVang): BangGiaChi {
  return vang.thuongHieu.map((t) => ({
    ma: t.ma,
    ten: t.ten,
    mieng: chi(t.gia["mieng-chi"]) ?? chi(t.gia["mieng-luong"], 10),
    nhan: chi(t.gia["nhan-chi"]),
  }));
}

// Ngày hôm nay theo giờ Việt Nam (chạy lúc có request, sau connection())
function ngayHomNayVn() {
  return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
}

const trieu = (x: number) => `${soVn(x / 1e6, 2)} triệu`;

async function NoiDung() {
  await connection();
  const vang = await layBangVang();
  const bang = bangGia(vang);
  const homNay = ngayHomNayVn();
  const capNhat = new Date(new Date(vang.capNhat).getTime() + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  const banO = (l: "mieng" | "nhan") =>
    bang
      .flatMap((b) => {
        const g = b[l];
        return g?.mua ? [{ ten: b.ten, mua: g.mua, ban: g.ban, chenh: ((g.ban - g.mua) / g.ban) * 100 }] : [];
      })
      .sort((a, b) => b.mua - a.mua);

  return (
    <>
      <The tieuDe="Thêm lần mua và xem lời lỗ">
        <SoVang bang={bang} homNay={homNay} capNhat={capNhat} />
      </The>

      <div className="grid gap-x-6 lg:grid-cols-2">
        {(["mieng", "nhan"] as const).map((l) => {
          const ds = banO(l);
          return (
            <The
              key={l}
              tieuDe={l === "mieng" ? "Bán vàng miếng ở đâu được giá nhất" : "Bán nhẫn tròn trơn ở đâu được giá nhất"}
              moTa="Giá mỗi chỉ tiệm mua vào hôm nay, cao nhất ở trên. Chênh lệch mua – bán càng nhỏ, mua rồi bán lại càng ít mất."
              nguon="Bảng giá công khai của các thương hiệu, tổng hợp qua Mofi."
            >
              {ds.length === 0 ? (
                <p className="text-chu-phu">Hôm nay chưa có thương hiệu nào niêm yết giá mua vào.</p>
              ) : (
                <table className="w-full text-[13px]">
                  <thead className="text-chu-phu">
                    <tr className="border-b border-vien">
                      <th className="py-2 text-left font-medium">Thương hiệu</th>
                      <th className="py-2 text-right font-medium">Mua vào</th>
                      <th className="py-2 text-right font-medium">Bán ra</th>
                      <th className="py-2 text-right font-medium">Chênh lệch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ds.map((x, i) => (
                      <tr key={x.ten} className="border-b border-vien/60">
                        <td className={`py-2 ${i === 0 ? "font-bold text-nhan" : "font-semibold"}`}>{x.ten}</td>
                        <td className="so py-2 text-right font-semibold">{trieu(x.mua)}</td>
                        <td className="so py-2 text-right text-chu-phu">{trieu(x.ban)}</td>
                        <td className="so py-2 text-right">{soVn(x.chenh, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </The>
          );
        })}
      </div>
    </>
  );
}
