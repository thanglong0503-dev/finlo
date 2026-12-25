// Kho riêng cho các bảng toàn thị trường mà gần như trang nào cũng cần (bảng giá, chỉ số, ngành…).
// Bộ đệm "use cache" của Next.js cho nhiều người cùng chờ một lượt tính mà không có hạn: lượt đó kẹt thì mọi trang kẹt theo.
// Ở đây mỗi lượt có hạn, và nguồn hỏng thì dùng số gần nhất. Bảng nằm thẳng trong bộ nhớ nên cũng đỡ tốn CPU đọc ra.
// Kết quả dùng chung cho mọi người xem: không được sửa trực tiếp (sort, push…), hãy chép ra trước.
// Số vừa hết hạn vẫn trả ngay cho người xem, việc tải số mới chạy phía sau; máy chủ tự làm mới đều (lib/giu-am.ts) nên số không cũ lâu.
// Hàm tính chạy ngoài lượt xem trang nên chỉ được gọi layJson hoặc hàm luuChung khác, không gọi hàm "use cache".

import { AsyncLocalStorage } from "node:async_hooks";
import { voiHan } from "@/lib/tai";

const HAN_TINH = 25_000; // một lượt tính lâu nhất
const CHO_TOI_DA = 4_000; // đã có số cũ thì chờ số mới tối đa ngần này
const CU_DUNG_TAM = 6 * 60_000; // hết hạn chưa quá ngần này thì đưa luôn số cũ, không bắt người xem chờ
const NGHI_SAU_LOI = 5_000; // nguồn vừa lỗi: không dồn dập hỏi lại

type O = { giaTri?: unknown; luc: number; loiLuc: number; dang: Promise<unknown> | null };
type Chay = <T>(viec: () => T) => T;
const g = globalThis as typeof globalThis & { __luuChung?: Map<string, O>; __ngoaiLuotXem?: Chay; __canSoMoi?: AsyncLocalStorage<boolean> };
// globalThis: trang và API là hai gói mã khác nhau nhưng dùng chung một kho
const kho = (g.__luuChung ??= new Map());
const canSoMoi = (g.__canSoMoi ??= new AsyncLocalStorage<boolean>());

// Việc cần số vừa hết hạn là phải lấy lại ngay (quét cuối phiên, hoặc bảng này tính từ bảng kia): chờ số mới thay vì dùng tạm số cũ
export const choSoMoi: Chay = (viec) => canSoMoi.run(true, viec);

// Gọi lúc máy chủ khởi động, khi chưa có lượt xem nào: việc tính không dính vào lượt xem đã mở nó (người đó có thể đóng trang)
export function ghiNhoNgoaiLuotXem() {
  g.__ngoaiLuotXem ??= AsyncLocalStorage.snapshot() as Chay;
}
const chayNgoai: Chay = (viec) => (g.__ngoaiLuotXem ? g.__ngoaiLuotXem(viec) : viec());

const bayGio = () => performance.now();
const NEVER = Number.NEGATIVE_INFINITY;

function dongBang(x: unknown) {
  if (Array.isArray(x)) Object.freeze(x);
  else if (x && typeof x === "object" && !(x instanceof Map)) for (const v of Object.values(x)) if (Array.isArray(v)) Object.freeze(v);
}

export function luuChung<T>(ten: string, moi: number, tinh: () => Promise<T>): () => Promise<T> {
  return async () => {
    let o = kho.get(ten);
    if (!o) kho.set(ten, (o = { luc: NEVER, loiLuc: NEVER, dang: null }));
    const muc = o;
    const coCu = muc.luc !== NEVER;
    if (coCu && bayGio() - muc.luc < moi) return muc.giaTri as T;
    if (!muc.dang) {
      if (coCu && bayGio() - muc.loiLuc < NGHI_SAU_LOI) return muc.giaTri as T;
      const luot = chayNgoai(() => choSoMoi(() => voiHan(HAN_TINH, ten, () => tinh()))).then(
        (v) => {
          dongBang(v);
          muc.giaTri = v;
          muc.luc = bayGio();
          muc.dang = null;
          return v;
        },
        (e: unknown) => {
          muc.loiLuc = bayGio();
          muc.dang = null;
          console.error(`[nguồn] ${ten}: ${e instanceof Error ? e.message : e}${coCu ? `, dùng số cách đây ${Math.round((bayGio() - muc.luc) / 1000)} giây` : ""}`);
          throw e;
        },
      );
      luot.catch(() => {}); // không ai chờ tới cuối thì lỗi cũng không làm sập máy chủ
      muc.dang = luot;
    }
    const dang = muc.dang as Promise<T>;
    if (!coCu) return dang;
    if (!canSoMoi.getStore() && bayGio() - muc.luc < moi + CU_DUNG_TAM) return muc.giaTri as T;
    return voiHan(CHO_TOI_DA, ten, () => dang).catch(() => muc.giaTri as T);
  };
}
