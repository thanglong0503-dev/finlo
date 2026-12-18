// Lưu giá vàng trong nước mỗi ngày vào src/data/vang-trong-nuoc.json.
// Mofi chỉ giữ khoảng 100 ngày lịch sử (và chỉ giá bán), nên Finlo tự tích luỹ: mỗi lượt chạy lấy bảng giá mới nhất
// (có cả giá mua và bán) và gộp thêm lịch sử của Mofi để bù những ngày lỡ chạy. Ngày đã có thì lượt sau ghi đè, nên
// lượt chạy cuối ngày là giá chốt ngày. Chạy: node scripts/luu-gia-vang.mjs
import { readFile, writeFile } from "node:fs/promises";

const RA = new URL("../src/data/vang-trong-nuoc.json", import.meta.url);
const GOC = "https://data.mofi.vn/vang";
const UA = { "User-Agent": "FinloBot/1.0 (+https://www.finlo.id.vn)" };

async function layJson(ten) {
  const r = await fetch(`${GOC}/${ten}`, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${ten}: HTTP ${r.status}`);
  return r.json();
}

// Ngày giờ Việt Nam dạng YYYY-MM-DD
const ngayVn = (iso) => new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 10);

// Dạng lưu theo cột cho gọn: ngay[i] ứng với phần tử i của mọi mảng.
// Bên trong xử lý theo dòng: Map ngày -> { th: { ma: { sanPham: [mua, ban] } }, tg: [usdOz, tyGia, vndLuong] }
function docCot(cu) {
  const dong = new Map();
  if (!cu) return dong;
  cu.ngay.forEach((ngay, i) => {
    const d = { th: {}, tg: null };
    for (const [ma, sp] of Object.entries(cu.gia)) {
      for (const [maSp, { mua, ban }] of Object.entries(sp)) {
        if (mua[i] == null && ban[i] == null) continue;
        (d.th[ma] ??= {})[maSp] = [mua[i], ban[i]];
      }
    }
    if (cu.theGioi.vndLuong[i] != null) d.tg = [cu.theGioi.usdOz[i], cu.theGioi.tyGia[i], cu.theGioi.vndLuong[i]];
    dong.set(ngay, d);
  });
  return dong;
}

function ghiCot(dong, ten) {
  const ngay = [...dong.keys()].sort();
  const gia = {};
  for (const [i, n] of ngay.entries()) {
    for (const [ma, sp] of Object.entries(dong.get(n).th)) {
      for (const [maSp, [mua, ban]] of Object.entries(sp)) {
        const o = ((gia[ma] ??= {})[maSp] ??= { mua: [], ban: [] });
        o.mua[i] = mua ?? null;
        o.ban[i] = ban ?? null;
      }
    }
  }
  // Lấp null cho đủ độ dài (mảng thưa sẽ thành null khi stringify, nhưng phần đuôi thì không)
  for (const sp of Object.values(gia))
    for (const o of Object.values(sp))
      for (const k of ["mua", "ban"]) o[k] = Array.from({ length: ngay.length }, (_, i) => o[k][i] ?? null);
  const tg = ngay.map((n) => dong.get(n).tg);
  return {
    donVi: "đồng theo đơn vị sản phẩm (lượng hoặc chỉ); thế giới: USD/oz, đồng/USD, đồng/lượng",
    nguon: "Bảng giá công khai của từng thương hiệu và giá thế giới, tổng hợp qua Mofi; Finlo lưu lại mỗi ngày",
    ten,
    ngay,
    gia,
    theGioi: {
      usdOz: tg.map((x) => x?.[0] ?? null),
      tyGia: tg.map((x) => x?.[1] ?? null),
      vndLuong: tg.map((x) => x?.[2] ?? null),
    },
  };
}

const [moi, lichSu] = await Promise.all([layJson("moi-nhat.json"), layJson("lich-su.json")]);
let cu = null;
try {
  cu = JSON.parse(await readFile(RA, "utf8"));
} catch {
  // Chưa có file: bắt đầu từ lịch sử của Mofi
}
const dong = docCot(cu);
const layDong = (n) => {
  if (!dong.has(n)) dong.set(n, { th: {}, tg: null });
  return dong.get(n);
};

// 1. Lịch sử Mofi (chỉ giá bán): chỉ lấp chỗ trống, không đè số đã lưu (số đã lưu có cả giá mua)
lichSu.ngay.forEach((n, i) => {
  for (const [ma, sp] of Object.entries(lichSu.gia)) {
    for (const [maSp, mang] of Object.entries(sp)) {
      const v = mang[i];
      if (v == null) continue;
      const d = layDong(n);
      if (ma === "the-gioi") {
        if (maSp === "mieng-luong" && !d.tg) d.tg = [null, null, v];
        continue;
      }
      const th = (d.th[ma] ??= {});
      if (!th[maSp]) th[maSp] = [null, v];
    }
  }
});

// 2. Bảng giá mới nhất: ghi đè theo ngày niêm yết của từng thương hiệu
for (const th of moi.thuongHieu) {
  for (const [maSp, g] of Object.entries(th.gia ?? {})) {
    if (!(g?.ban > 0)) continue;
    const n = g.ngay ?? (th.nguon?.capNhat ? ngayVn(th.nguon.capNhat) : ngayVn(moi.keoLuc));
    (layDong(n).th[th.ma] ??= {})[maSp] = [g.mua ?? null, g.ban];
  }
}
if (moi.theGioi?.vndLuong > 0) {
  const tg = moi.theGioi;
  layDong(ngayVn(tg.capNhat ?? moi.keoLuc)).tg = [tg.usdOz, tg.tyGia, tg.vndLuong];
}

// Bỏ ngày trống
for (const [n, d] of dong) if (!d.tg && Object.keys(d.th).length === 0) dong.delete(n);

const ten = { ...(cu?.ten ?? {}), ...Object.fromEntries(moi.thuongHieu.map((t) => [t.ma, t.ten])), ...Object.fromEntries(moi.sanPham.map((s) => [s.ma, s.ten])) };
const moiGhi = ghiCot(dong, ten);
const chuoiMoi = JSON.stringify(moiGhi);
if (cu && JSON.stringify(cu) === chuoiMoi) {
  console.log("Giá không đổi, giữ nguyên file");
} else {
  await writeFile(RA, chuoiMoi + "\n");
  console.log(`Đã lưu ${moiGhi.ngay.length} ngày (${moiGhi.ngay[0]} → ${moiGhi.ngay.at(-1)})`);
}
