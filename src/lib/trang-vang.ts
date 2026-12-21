// Danh sách các trang trong mục Kim loại quý: dùng cho thanh tab (client) và lưới thẻ ở trang chính (server)
export const GOC_VANG = "/kim-loai-quy";

export const TRANG_VANG = [
  { duoi: "", nhan: "Giá hôm nay", mo: "" },
  { duoi: "/so-vang", nhan: "Sổ vàng", mo: "Ghi các lần mua vàng, xem lời lỗ thật theo giá tiệm mua lại hôm nay" },
  { duoi: "/nhiet-ke", nhan: "Nhiệt kế", mo: "Thị trường vàng trong nước đang lạnh hay đang sốt, chấm điểm mỗi ngày" },
  { duoi: "/xac-suat", nhan: "Xác suất", mo: "Mua hôm nay thì sau 1, 3, 5 năm có thể lời lỗ ra sao, theo 55 năm giá thật" },
  { duoi: "/gia-hop-ly", nhan: "Giá hợp lý", mo: "Mô hình định giá vàng theo lợi suất thực, đồng USD, lạm phát" },
  { duoi: "/vang-giay", nhan: "Vàng giấy", mo: "Vàng giấy có gấp 131 lần vàng thật không, giá có bị đè không, so với đỉnh 1980" },
  { duoi: "/doi-song", nhan: "Đo bằng đời sống", mo: "Một lượng vàng bằng mấy tháng lương, thu nhập một năm mua được mấy lượng" },
  { duoi: "/lich-su", nhan: "Lịch sử & chu kỳ", mo: "Giá từ 1960, chu kỳ tăng giảm, đỉnh từng năm, sự kiện khiến vàng lập đỉnh" },
  { duoi: "/vi-mo", nhan: "Vĩ mô", mo: "Lợi suất thực, đô la Mỹ, lãi suất Fed, lạm phát, tỷ lệ vàng/bạc, vàng/dầu" },
  { duoi: "/viet-nam", nhan: "Vàng ở Việt Nam", mo: "Giá quy đổi ra đồng từ 1991, so với lạm phát, tiết kiệm, chênh lệch SJC" },
  { duoi: "/tich-san", nhan: "Tích sản", mo: "Mô phỏng mua đều mỗi tháng, giữ bao lâu thì ít lỗ, các đợt giảm sâu" },
  { duoi: "/khai-thac", nhan: "Khai thác", mo: "Sản lượng, trữ lượng từng nước, cung cầu thế giới, chu kỳ mỏ" },
  { duoi: "/du-tru", nhan: "Dự trữ các nước", mo: "Kho vàng từng quốc gia, ngân hàng trung ương mua ròng mỗi năm" },
];
