// Giao dịch thử bằng tiền ảo: phần tính toán thuần, không đụng tới trình duyệt để dễ kiểm tra.
// Kiểu hợp đồng vĩnh cửu, ký quỹ tách riêng từng vị thế. Mọi hàm trả về tài khoản mới, không sửa cái cũ.

export const PHI_NGAY = 0.0005; // phí lệnh khớp ngay (thị trường, cắt lỗ, thanh lý)
export const PHI_CHO = 0.0002; // phí lệnh đặt chờ (giới hạn, chốt lời)
export const KY_QUY_DUY_TRI = 0.005; // còn 0,5% giá trị vị thế thì bị thanh lý

export type Huong = "long" | "short";
export type LyDoDong = "tay" | "cat-lo" | "chot-loi" | "thanh-ly";
type Chung = { id: number; ma: string; huong: Huong; kyQuy: number; donBay: number; catLo: number | null; chotLoi: number | null; luc: number };
export type ViThe = Chung & { kl: number; giaVao: number; phiMo: number };
export type LenhCho = Chung & { gia: number };
export type LenhXong = { id: number; ma: string; huong: Huong; kyQuy: number; donBay: number; giaVao: number; giaRa: number; lai: number; lyDo: LyDoDong; luc: number; dong: number };
// xet: lần cuối đã dò giá, để khi mở lại trang biết phải dò bù từ đâu
export type TaiKhoan = { von: number; tien: number; soId: number; viThe: ViThe[]; cho: LenhCho[]; xong: LenhXong[]; xet: number };
export type YeuCau = Omit<Chung, "id" | "luc"> & { gia: number | null }; // gia null: mua bán ngay

const SO_LICH_SU = 200;
const chieu = (h: Huong) => (h === "long" ? 1 : -1);

export const taoTaiKhoan = (von: number, luc: number): TaiKhoan => ({ von, tien: von, soId: 1, viThe: [], cho: [], xong: [], xet: luc });

// null: mua lên không vay thì không bị thanh lý
export function giaThanhLy(giaVao: number, donBay: number, huong: Huong): number | null {
  if (huong === "long" && donBay <= 1) return null;
  return giaVao * (1 - chieu(huong) * (1 / donBay - KY_QUY_DUY_TRI));
}

export const laiTam = (v: ViThe, gia: number) => chieu(v.huong) * (gia - v.giaVao) * v.kl;

// Tổng tài sản: tiền rảnh + tiền giữ cho lệnh chờ + giá trị còn lại của các vị thế
export const tongTaiSan = (tk: TaiKhoan, gia: (ma: string) => number | undefined) =>
  tk.tien +
  tk.cho.reduce((s, c) => s + c.kyQuy * (1 + c.donBay * PHI_NGAY), 0) +
  tk.viThe.reduce((s, v) => s + Math.max(0, v.kyQuy + laiTam(v, gia(v.ma) ?? v.giaVao)), 0);

const canTien = (y: { kyQuy: number; donBay: number }) => y.kyQuy * (1 + y.donBay * PHI_NGAY);
export const kyQuyToiDa = (tien: number, donBay: number) => Math.floor((tien / (1 + donBay * PHI_NGAY)) * 100) / 100;

// Lỗi của lệnh, viết cho người đặt đọc; null là hợp lệ
export function kiemLenh(tk: TaiKhoan, y: YeuCau, giaNay: number): string | null {
  const g = y.gia ?? giaNay;
  if (!(y.kyQuy > 0)) return "Nhập số tiền ký quỹ.";
  if (y.kyQuy < 1) return "Ký quỹ ít nhất 1 USDT.";
  if (canTien(y) > tk.tien + 1e-6) return "Không đủ tiền rảnh cho lệnh này.";
  if (!(g > 0)) return "Nhập giá muốn khớp.";
  const c = chieu(y.huong);
  const ten = y.huong === "long" ? "mua lên" : "bán xuống";
  if (y.gia != null && c * (y.gia - giaNay) >= 0) return `Lệnh chờ ${ten} phải đặt ${c > 0 ? "thấp" : "cao"} hơn giá hiện tại. Muốn vào ngay thì chọn Khớp ngay.`;
  if (y.catLo != null && !(y.catLo > 0 && c * (g - y.catLo) > 0)) return `Lệnh ${ten} thì giá cắt lỗ phải ${c > 0 ? "thấp" : "cao"} hơn giá vào.`;
  if (y.chotLoi != null && !(y.chotLoi > 0 && c * (y.chotLoi - g) > 0)) return `Lệnh ${ten} thì giá chốt lời phải ${c > 0 ? "cao" : "thấp"} hơn giá vào.`;
  const tl = giaThanhLy(g, y.donBay, y.huong);
  if (y.catLo != null && tl != null && c * (y.catLo - tl) <= 0) return "Giá cắt lỗ nằm sau giá thanh lý nên không kịp chạy. Đặt gần giá vào hơn hoặc giảm đòn bẩy.";
  return null;
}

function moViThe(l: Chung, gia: number, phi: number, luc: number): ViThe {
  return { id: l.id, ma: l.ma, huong: l.huong, kyQuy: l.kyQuy, donBay: l.donBay, catLo: l.catLo, chotLoi: l.chotLoi, luc, kl: (l.kyQuy * l.donBay) / gia, giaVao: gia, phiMo: l.kyQuy * l.donBay * phi };
}

export function datLenh(tk: TaiKhoan, y: YeuCau, giaNay: number, luc: number): TaiKhoan {
  const chung: Chung = { id: tk.soId, ma: y.ma, huong: y.huong, kyQuy: y.kyQuy, donBay: y.donBay, catLo: y.catLo, chotLoi: y.chotLoi, luc };
  const moi = { ...tk, soId: tk.soId + 1, tien: tk.tien - canTien(y) };
  return y.gia == null ? { ...moi, viThe: [...tk.viThe, moViThe(chung, giaNay, PHI_NGAY, luc)] } : { ...moi, cho: [...tk.cho, { ...chung, gia: y.gia }] };
}

export function huyLenh(tk: TaiKhoan, id: number): TaiKhoan {
  const c = tk.cho.find((x) => x.id === id);
  return c ? { ...tk, tien: tk.tien + canTien(c), cho: tk.cho.filter((x) => x.id !== id) } : tk;
}

export function dongViThe(tk: TaiKhoan, id: number, gia: number, luc: number, lyDo: LyDoDong = "tay"): TaiKhoan {
  const v = tk.viThe.find((x) => x.id === id);
  if (!v) return tk;
  const phi = gia * v.kl * (lyDo === "chot-loi" ? PHI_CHO : PHI_NGAY);
  // Thanh lý là mất trọn ký quỹ; các cách đóng khác cũng không lỗ quá ký quỹ
  const tra = lyDo === "thanh-ly" ? 0 : Math.max(0, v.kyQuy + laiTam(v, gia) - phi);
  const x: LenhXong = { id, ma: v.ma, huong: v.huong, kyQuy: v.kyQuy, donBay: v.donBay, giaVao: v.giaVao, giaRa: gia, lai: tra - v.kyQuy - v.phiMo, lyDo, luc: v.luc, dong: luc };
  return { ...tk, tien: tk.tien + tra, viThe: tk.viThe.filter((o) => o.id !== id), xong: [x, ...tk.xong].slice(0, SO_LICH_SU) };
}

function khopCho(tk: TaiKhoan, c: LenhCho, luc: number): TaiKhoan {
  const v = moViThe(c, c.gia, PHI_CHO, luc);
  // Lúc đặt đã giữ phí mức cao, trả lại phần chênh
  return { ...tk, tien: tk.tien + c.kyQuy * c.donBay * (PHI_NGAY - PHI_CHO), cho: tk.cho.filter((x) => x.id !== c.id), viThe: [...tk.viThe, v] };
}

// Một giá mới: khớp lệnh chờ, rồi xét thanh lý, cắt lỗ, chốt lời. Không có gì xảy ra thì trả lại đúng tk cũ.
export function xetGia(tk: TaiKhoan, ma: string, gia: number, luc: number): TaiKhoan {
  let kq = tk;
  for (const c of tk.cho) if (c.ma === ma && c.luc <= luc && chieu(c.huong) * (gia - c.gia) <= 0) kq = khopCho(kq, c, luc);
  for (const v of kq.viThe) {
    if (v.ma !== ma || v.luc > luc) continue; // dò bù: giá cũ hơn lúc đặt thì không tính
    const c = chieu(v.huong);
    const tl = giaThanhLy(v.giaVao, v.donBay, v.huong);
    if (tl != null && c * (gia - tl) <= 0) kq = dongViThe(kq, v.id, tl, luc, "thanh-ly");
    else if (v.catLo != null && c * (gia - v.catLo) <= 0) kq = dongViThe(kq, v.id, gia, luc, "cat-lo");
    else if (v.chotLoi != null && c * (gia - v.chotLoi) >= 0) kq = dongViThe(kq, v.id, v.chotLoi, luc, "chot-loi");
  }
  return kq;
}

export type NenDo = { luc: number; mo: number; cao: number; thap: number };

// Dò bù lúc trang đóng, theo từng nến. Trong một nến không biết giá đi hướng nào trước nên luôn tính điều xấu trước.
export function xetNen(tk: TaiKhoan, ma: string, nen: NenDo[]): TaiKhoan {
  let kq = tk;
  for (const n of nen) {
    if (!kq.viThe.some((v) => v.ma === ma) && !kq.cho.some((c) => c.ma === ma)) break;
    kq = xetGia(kq, ma, n.mo, n.luc); // giá mở nến có thể đã nhảy qua mức cắt lỗ
    const moiKhop = new Set<number>();
    for (const c of kq.cho) {
      if (c.ma !== ma || c.luc > n.luc) continue;
      if (c.huong === "long" ? n.thap <= c.gia : n.cao >= c.gia) {
        kq = khopCho(kq, c, n.luc);
        moiKhop.add(c.id);
      }
    }
    for (const v of kq.viThe) {
      if (v.ma !== ma || (v.luc > n.luc && !moiKhop.has(v.id))) continue;
      const c = chieu(v.huong);
      const xau = c > 0 ? n.thap : n.cao;
      const tot = c > 0 ? n.cao : n.thap;
      const tl = giaThanhLy(v.giaVao, v.donBay, v.huong);
      // Cắt lỗ luôn nằm trước giá thanh lý (đã kiểm lúc đặt)
      if (v.catLo != null && c * (xau - v.catLo) <= 0) kq = dongViThe(kq, v.id, v.catLo, n.luc, "cat-lo");
      else if (tl != null && c * (xau - tl) <= 0) kq = dongViThe(kq, v.id, tl, n.luc, "thanh-ly");
      // Vừa khớp trong nến này thì chưa chắc chốt lời đến sau lúc khớp, chờ nến kế
      else if (v.chotLoi != null && !moiKhop.has(v.id) && c * (tot - v.chotLoi) >= 0) kq = dongViThe(kq, v.id, v.chotLoi, n.luc, "chot-loi");
    }
  }
  return kq;
}

const laSo = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
// Dữ liệu trong máy có thể hỏng hoặc của bản cũ: sai dạng là bỏ
export function docTaiKhoan(x: unknown): TaiKhoan | null {
  const t = x as TaiKhoan | null;
  if (!t || typeof t !== "object" || ![t.von, t.tien, t.soId, t.xet].every(laSo)) return null;
  if (![t.viThe, t.cho, t.xong].every(Array.isArray)) return null;
  const chung = (d: Chung) => d && laSo(d.id) && typeof d.ma === "string" && /^[A-Z0-9]{1,12}$/.test(d.ma) && (d.huong === "long" || d.huong === "short") && laSo(d.kyQuy) && laSo(d.donBay) && laSo(d.luc);
  if (!t.viThe.every((v) => chung(v) && laSo(v.kl) && laSo(v.giaVao) && laSo(v.phiMo))) return null;
  if (!t.cho.every((c) => chung(c) && laSo(c.gia))) return null;
  if (!t.xong.every((l) => l && typeof l.ma === "string" && [l.giaVao, l.giaRa, l.lai, l.kyQuy, l.dong].every(laSo))) return null;
  return t;
}
