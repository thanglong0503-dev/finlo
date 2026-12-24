// Tự quét ngay sau khi đóng cửa, không chờ lịch của GitHub (hay trễ nhiều giờ).
// Bản tin và dòng tiền khối ngoại có trước (vài giây), rồi quét tín hiệu và bắt đáy thật chậm để không giành CPU với người xem.
// Kết quả chỉ nằm trong bộ nhớ: máy chủ khởi động lại thì lấy từ nhánh du-lieu, thiếu nữa thì quét lại.

import { docKho, ghiKho, lamTron, SO_MA_TOI_THIEU } from "@/lib/kho-ngay";
import { BAN_GOC } from "@/lib/kho-ngay-dong-bo";
import { laNgayGiaoDich, ngayVN, PHUT_CHOT, phienChuaChot } from "@/lib/lich-nghi";
import { layBangGia } from "@/lib/mofi";
import { quetBatDay } from "@/lib/quet-bat-day";
import { coAnhChotPhien, quetCuoiPhien } from "@/lib/quet-cuoi-phien";
import { quetTinHieu } from "@/lib/quet-tin-hieu";

const NHE_TAY = { lo: 2, nghi: 700 }; // mỗi lượt 2 mã rồi nghỉ: cả hai bộ quét mất khoảng 10 phút
const TOI_DA_THU = 3;
const CACH_THU = 20 * 60_000;

type TrangThai = { dangChay: boolean; phien: string; soLan: number; lanCuoi: number; canTinHieu: boolean; canBatDay: boolean };
const g = globalThis as typeof globalThis & { __quetDungGio?: TrangThai };
const tt = (g.__quetDungGio ??= { dangChay: false, phien: "", soLan: 0, lanCuoi: 0, canTinHieu: false, canBatDay: false });

const phutVN = (giay: number) => Math.floor(((giay + 7 * 3600) % 86400) / 60);

// Phiên gần nhất đã đóng cửa
function phienDaXong(giay: number) {
  let t = phutVN(giay) >= PHUT_CHOT ? giay : giay - 86400;
  for (let i = 0; i < 15 && !laNgayGiaoDich(ngayVN(t)); i++) t -= 86400;
  return ngayVN(t);
}

const banTin = () => docKho("ban-tin", BAN_GOC["ban-tin"]);
const tinHieu = () => docKho("quet-tin-hieu", BAN_GOC["quet-tin-hieu"]);
const batDay = () => docKho("bat-day", BAN_GOC["bat-day"]);
const gon = <T,>(x: T) => JSON.parse(JSON.stringify(x, lamTron)) as T;

async function lamBanTin(phien: string) {
  const kq = await quetCuoiPhien(banTin().ds, tinHieu());
  if (kq.dongTien.soMa < SO_MA_TOI_THIEU || kq.dongTien.ngay < phien) throw new Error(`cuối phiên: mới có tới ${kq.dongTien.ngay}`);
  ghiKho("dong-tien-ngoai", kq.dongTien);
  ghiKho("ban-tin", { ds: kq.banTin });
}

async function chay(phien: string) {
  if (banTin().ds[0].ngay < phien) {
    await lamBanTin(phien);
    // Chưa có bản tin mà đã có tín hiệu của phiên này: đó là bản quét lỡ giữa phiên, phải quét lại bằng giá chốt
    tt.canTinHieu = tt.canBatDay = true;
  }
  if (phienChuaChot()) return; // quét tín hiệu cần giá đã chốt, để sau giờ đóng cửa
  // Nguồn chập chờn thì bảng giá có thể là số cũ giữa phiên: chờ lượt sau
  const p = (await layBangGia()).phien;
  if (p?.ngay === phien && p.gio < "15:00") throw new Error(`bảng giá mới tới ${p.gio}`);
  let coMoi = false;
  if (tt.canTinHieu || ngayVN(tinHieu().ngay) < phien) {
    const kq = await quetTinHieu(NHE_TAY);
    if (kq.soMa < SO_MA_TOI_THIEU || ngayVN(kq.ngay) < phien) throw new Error(`tín hiệu: ${kq.soMa} mã, phiên ${ngayVN(kq.ngay)}`);
    ghiKho("quet-tin-hieu", gon(kq));
    tt.canTinHieu = false;
    coMoi = true;
  }
  // Bản tin có thêm mục tín hiệu kỹ thuật của đúng phiên
  if (coMoi) await lamBanTin(phien);
  if (tt.canBatDay || ngayVN(batDay().ngay) < phien) {
    const kq = await quetBatDay(NHE_TAY);
    if (kq.soMa < SO_MA_TOI_THIEU || ngayVN(kq.ngay) < phien) throw new Error(`bắt đáy: ${kq.soMa} mã, phiên ${ngayVN(kq.ngay)}`);
    ghiKho("bat-day", gon(kq));
    tt.canBatDay = false;
  }
}

// Gọi vài phút một lần; tự biết lúc nào có việc. Trả lời ngay, việc quét chạy tiếp phía sau.
export async function quetNeuDenGio(): Promise<string> {
  const bayGio = Date.now();
  const phien = phienDaXong(bayGio / 1000);
  if (tt.dangChay) return "đang quét";
  if (banTin().ds[0].ngay >= phien && (phienChuaChot() || (!tt.canTinHieu && !tt.canBatDay && ngayVN(tinHieu().ngay) >= phien && ngayVN(batDay().ngay) >= phien))) return `đã đủ phiên ${phien}`;
  if (tt.phien !== phien) Object.assign(tt, { phien, soLan: 0, lanCuoi: 0, canTinHieu: false, canBatDay: false });
  if (tt.soLan >= TOI_DA_THU || bayGio - tt.lanCuoi < CACH_THU) return "chờ lượt thử sau";
  tt.dangChay = true;
  try {
    // Ảnh chốt chưa lên thì chưa tính là một lần thử
    if (!(await coAnhChotPhien(phien))) {
      tt.dangChay = false;
      return `chưa có ảnh chốt phiên ${phien}`;
    }
  } catch {
    tt.dangChay = false;
    return "không hỏi được Mofi";
  }
  tt.soLan++;
  tt.lanCuoi = bayGio;
  const batDau = Date.now();
  void chay(phien)
    .then(() => console.log(`[quét] xong phiên ${phien} sau ${Math.round((Date.now() - batDau) / 1000)} giây`))
    .catch((e) => console.error("[quét] lỗi:", e instanceof Error ? e.message : e))
    .finally(() => {
      tt.dangChay = false;
    });
  return `bắt đầu quét phiên ${phien}`;
}
