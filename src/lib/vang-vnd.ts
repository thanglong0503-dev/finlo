// Quy giá vàng thế giới (USD/oz, trung bình tháng) ra đồng/lượng bằng tỷ giá chính thức bình quân năm.
// Bắt đầu từ 1991: trước đó tỷ giá đổi hàng chục lần trong vài năm (siêu lạm phát cuối thập niên 1980), quy đổi không có ý nghĩa.
import type { ChuoiViMo } from "@/lib/mofi";
import { chuoi, OZ_MOI_LUONG, type Diem } from "@/lib/vang-dai-han";

// Giá trị theo năm của một chuỗi năm: Map "1996" -> số
export const theoNam = (c: ChuoiViMo | null) =>
  new Map((c?.ky ?? []).map((k, i) => [k.slice(0, 4), c!.gt[i]]).filter((x): x is [string, number] => x[1] != null));

// Năm chưa có tỷ giá thì dùng năm gần nhất
export function vangVndThang(tyGiaNam: ChuoiViMo | null, tu = "1991-01"): Diem[] {
  const tg = theoNam(tyGiaNam);
  const namCuoi = [...tg.keys()].sort().at(-1);
  if (!namCuoi) return [];
  return chuoi("vang", tu).map((d) => {
    const tyGia = tg.get(d.time.slice(0, 4)) ?? tg.get(namCuoi)!;
    return { time: d.time, value: Math.round(d.value * tyGia * OZ_MOI_LUONG) };
  });
}
