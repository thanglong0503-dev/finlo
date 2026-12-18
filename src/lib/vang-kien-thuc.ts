// Số liệu tĩnh về vàng: sự kiện lịch sử, dự trữ các nước, sản lượng khai thác, cung cầu, mốc chính sách Việt Nam.
// Mỗi nhóm ghi rõ nguồn và thời điểm. Số làm tròn; nguồn gốc có thể điều chỉnh lại số các năm trước.

export type LoaiSuKien = "chien-tranh" | "khung-hoang" | "tien-te" | "chinh-sach" | "thi-truong";

export const TEN_LOAI: Record<LoaiSuKien, string> = {
  "chien-tranh": "Chiến tranh, địa chính trị",
  "khung-hoang": "Khủng hoảng kinh tế, tài chính",
  "tien-te": "Lãi suất, tiền tệ",
  "chinh-sach": "Chính sách về vàng",
  "thi-truong": "Thị trường vàng",
};

// thang: YYYY-MM để tra giá trung bình tháng đó trong chuỗi dài hạn
export type SuKienVang = { thang: string; ngay: string; ten: string; loai: LoaiSuKien; vi: string };

export const SU_KIEN_THE_GIOI: SuKienVang[] = [
  { thang: "1971-08", ngay: "15/08/1971", ten: "Mỹ đóng cửa sổ đổi đô la lấy vàng", loai: "tien-te", vi: "Tổng thống Nixon ngừng cho đổi USD lấy vàng ở giá cố định 35 USD/oz, chấm dứt hệ thống Bretton Woods. Từ đây giá vàng được thả nổi theo thị trường." },
  { thang: "1973-10", ngay: "10/1973", ten: "Chiến tranh Yom Kippur, cấm vận dầu mỏ", loai: "chien-tranh", vi: "OPEC cấm vận dầu, giá dầu tăng gấp 4 lần, lạm phát Mỹ vọt lên. Vàng là nơi trú ẩn trước đồng tiền mất giá." },
  { thang: "1974-12", ngay: "31/12/1974", ten: "Người Mỹ được sở hữu vàng trở lại", loai: "chinh-sach", vi: "Lệnh cấm tư nhân giữ vàng từ năm 1933 được bãi bỏ. Kỳ vọng nhu cầu mới đẩy giá lên đỉnh cuối 1974, sau đó giảm gần một nửa tới 1976." },
  { thang: "1979-11", ngay: "11/1979 – 12/1979", ten: "Khủng hoảng con tin Iran, Liên Xô vào Afghanistan", loai: "chien-tranh", vi: "Cách mạng Iran, giá dầu lần hai tăng vọt, lạm phát Mỹ trên 13%. Lo ngại chiến tranh cộng với lạm phát đưa vàng vào cơn sốt." },
  { thang: "1980-01", ngay: "21/01/1980", ten: "Đỉnh 850 USD/oz", loai: "thi-truong", vi: "Giá chốt London lập đỉnh 850 USD/oz, gấp hơn 24 lần năm 1971. Tính theo sức mua hôm nay, đây vẫn là một trong những đỉnh cao nhất lịch sử." },
  { thang: "1981-01", ngay: "1980 – 1981", ten: "Fed của Volcker đẩy lãi suất lên gần 20%", loai: "tien-te", vi: "Lãi suất thực dương rất cao khiến giữ vàng (không sinh lãi) trở nên đắt đỏ. Mở đầu hai thập kỷ thị trường giá xuống." },
  { thang: "1987-10", ngay: "19/10/1987", ten: "Thứ Hai Đen tối", loai: "khung-hoang", vi: "Dow Jones mất 22,6% trong một ngày. Vàng tăng lên đỉnh tạm cuối 1987 rồi lại đi xuống." },
  { thang: "1990-08", ngay: "02/08/1990", ten: "Iraq tấn công Kuwait", loai: "chien-tranh", vi: "Vàng tăng ngắn hạn rồi giảm lại khi chiến tranh vùng Vịnh kết thúc nhanh. Ví dụ điển hình: cú sốc địa chính trị thường chỉ đẩy giá trong thời gian ngắn." },
  { thang: "1997-07", ngay: "07/1997", ten: "Khủng hoảng tài chính châu Á", loai: "khung-hoang", vi: "Các nước châu Á bán vàng lấy ngoại tệ, cùng lúc nhiều ngân hàng trung ương châu Âu bán dự trữ. Vàng tiếp tục giảm." },
  { thang: "1999-07", ngay: "05/1999 – 07/1999", ten: "Anh bán một nửa dự trữ vàng, đáy 252 USD", loai: "chinh-sach", vi: "Bộ Tài chính Anh công bố bán khoảng 395 tấn vàng, giá xuống đáy 20 năm quanh 252 USD/oz. Sau này được gọi là \"đáy Brown\"." },
  { thang: "1999-09", ngay: "26/09/1999", ten: "Hiệp định vàng của các ngân hàng trung ương", loai: "chinh-sach", vi: "15 ngân hàng trung ương châu Âu cam kết giới hạn lượng bán vàng mỗi năm. Nguồn cung bán tháo được kiểm soát, vàng bắt đầu tạo đáy." },
  { thang: "2001-09", ngay: "11/09/2001", ten: "Khủng bố 11/9, Fed hạ lãi suất mạnh", loai: "chien-tranh", vi: "Fed cắt lãi suất về 1% vào 2003, USD suy yếu. Mở đầu siêu chu kỳ tăng giá 2001 – 2011." },
  { thang: "2003-03", ngay: "20/03/2003", ten: "Chiến tranh Iraq", loai: "chien-tranh", vi: "Giá dầu tăng, thâm hụt ngân sách Mỹ phình to, USD giảm dài hạn." },
  { thang: "2004-11", ngay: "18/11/2004", ten: "Quỹ ETF vàng GLD ra đời", loai: "thi-truong", vi: "Nhà đầu tư có thể mua vàng như mua cổ phiếu. Dòng tiền từ quỹ ETF trở thành một nguồn cầu lớn mới." },
  { thang: "2008-09", ngay: "15/09/2008", ten: "Lehman Brothers phá sản", loai: "khung-hoang", vi: "Ban đầu vàng bị bán để lấy tiền mặt (giảm gần 30% từ đỉnh tháng 3/2008), sau đó bật lên mạnh khi các ngân hàng trung ương bơm tiền." },
  { thang: "2008-11", ngay: "25/11/2008", ten: "Fed bắt đầu nới lỏng định lượng (QE1)", loai: "tien-te", vi: "Fed in tiền mua trái phiếu, lãi suất về gần 0. Lãi suất thực âm là môi trường tốt nhất cho vàng." },
  { thang: "2010-05", ngay: "05/2010", ten: "Khủng hoảng nợ công châu Âu", loai: "khung-hoang", vi: "Hy Lạp nhận gói cứu trợ đầu tiên, lo ngại đồng euro tan rã đẩy dòng tiền vào vàng." },
  { thang: "2011-09", ngay: "05/08/2011 – 06/09/2011", ten: "Mỹ bị hạ tín nhiệm, đỉnh 1.921 USD", loai: "khung-hoang", vi: "S&P hạ bậc tín nhiệm nợ Mỹ lần đầu trong lịch sử. Vàng lập đỉnh 1.921 USD/oz trong phiên ngày 06/09/2011, đỉnh này đứng vững 9 năm." },
  { thang: "2013-04", ngay: "12/04/2013 – 15/04/2013", ten: "Vàng sập 13% trong hai phiên", loai: "thi-truong", vi: "Lo Fed sớm rút kích thích và tin Síp có thể bán vàng khiến quỹ ETF bán ồ ạt. Năm 2013 vàng giảm 28%, mạnh nhất trong 30 năm." },
  { thang: "2015-12", ngay: "16/12/2015", ten: "Fed tăng lãi suất lần đầu sau khủng hoảng", loai: "tien-te", vi: "Vàng tạo đáy quanh 1.050 USD/oz, khép lại chu kỳ giảm 2011 – 2015." },
  { thang: "2016-06", ngay: "23/06/2016", ten: "Anh bỏ phiếu rời EU", loai: "khung-hoang", vi: "Vàng tăng mạnh vài phiên sau kết quả trưng cầu Brexit." },
  { thang: "2019-08", ngay: "2018 – 2019", ten: "Chiến tranh thương mại Mỹ – Trung, Fed quay lại hạ lãi suất", loai: "chien-tranh", vi: "Lượng trái phiếu lợi suất âm trên thế giới vượt 17 nghìn tỷ USD, vàng vượt vùng 1.350 USD sau 6 năm đi ngang." },
  { thang: "2020-03", ngay: "03/2020", ten: "Đại dịch COVID-19", loai: "khung-hoang", vi: "Thị trường bán tháo, Fed hạ lãi suất về 0 và mua tài sản không giới hạn, chính phủ chi tiêu khổng lồ." },
  { thang: "2020-08", ngay: "07/08/2020", ten: "Đỉnh 2.075 USD", loai: "thi-truong", vi: "Lợi suất thực 10 năm của Mỹ xuống khoảng −1%, thấp nhất lịch sử. Vàng vượt đỉnh 2011." },
  { thang: "2022-02", ngay: "24/02/2022", ten: "Nga tấn công Ukraine, dự trữ của Nga bị phong toả", loai: "chien-tranh", vi: "Phương Tây phong toả khoảng 300 tỷ USD dự trữ ngoại hối của Nga. Nhiều ngân hàng trung ương nhận ra vàng giữ trong nước không thể bị phong toả, bắt đầu làn sóng mua vàng kỷ lục." },
  { thang: "2022-03", ngay: "16/03/2022", ten: "Fed bắt đầu chu kỳ tăng lãi suất nhanh nhất 40 năm", loai: "tien-te", vi: "Lãi suất từ 0 lên 5,25 – 5,5%. Theo quy luật cũ vàng phải giảm mạnh, nhưng ngân hàng trung ương mua vào giữ giá đứng vững." },
  { thang: "2023-03", ngay: "10/03/2023", ten: "Khủng hoảng ngân hàng khu vực Mỹ (SVB)", loai: "khung-hoang", vi: "Silicon Valley Bank sụp đổ, vàng tăng trở lại trên 2.000 USD." },
  { thang: "2023-10", ngay: "07/10/2023", ten: "Xung đột Israel – Hamas", loai: "chien-tranh", vi: "Rủi ro Trung Đông thêm lực đẩy cho vàng ở cuối năm 2023." },
  { thang: "2024-09", ngay: "18/09/2024", ten: "Fed cắt lãi suất lần đầu từ 2020", loai: "tien-te", vi: "Vàng liên tục lập đỉnh mới trong năm 2024, cả năm tăng hơn 25%." },
  { thang: "2025-04", ngay: "02/04/2025 – 22/04/2025", ten: "Thuế quan \"Ngày Giải phóng\", vàng vượt 3.500 USD", loai: "chien-tranh", vi: "Mỹ áp thuế nhập khẩu diện rộng, nhà đầu tư lo ngại cho USD và trái phiếu Mỹ. Vàng vượt 3.500 USD/oz lần đầu." },
  { thang: "2025-10", ngay: "08/10/2025", ten: "Vàng vượt 4.000 USD", loai: "thi-truong", vi: "Ngân hàng trung ương mua liên tục, dòng tiền quỹ ETF quay lại mạnh, lo ngại độc lập của Fed và nợ công Mỹ." },
];

// Mốc chính sách và thị trường vàng ở Việt Nam
export const SU_KIEN_VIET_NAM: { ngay: string; ten: string; vi: string }[] = [
  { ngay: "03/04/2012", ten: "Nghị định 24/2012 về quản lý vàng", vi: "Nhà nước độc quyền sản xuất vàng miếng và xuất nhập khẩu vàng nguyên liệu. SJC được chọn làm thương hiệu vàng miếng quốc gia. Từ đây vàng miếng SJC thường đắt hơn vàng thế giới quy đổi." },
  { ngay: "28/03/2013", ten: "Ngân hàng Nhà nước đấu thầu vàng miếng", vi: "Hơn 70 phiên đấu thầu trong năm 2013 để kéo chênh lệch giá SJC – thế giới về gần nhau, sau đó tạm dừng." },
  { ngay: "2022 – 2024", ten: "Chênh lệch SJC – thế giới lên kỷ lục", vi: "Nguồn cung vàng miếng không tăng suốt hơn 10 năm. Có thời điểm vàng SJC đắt hơn thế giới quy đổi khoảng 18 – 20 triệu đồng/lượng." },
  { ngay: "22/04/2024", ten: "Đấu thầu vàng miếng trở lại sau 11 năm", vi: "Nhiều phiên đấu thầu không đủ người mua vì giá khởi điểm cao, chênh lệch chưa giảm nhiều." },
  { ngay: "03/06/2024", ten: "Bán vàng miếng trực tiếp qua 4 ngân hàng nhà nước và SJC", vi: "Vietcombank, VietinBank, BIDV, Agribank và SJC bán theo giá Ngân hàng Nhà nước niêm yết. Chênh lệch với thế giới thu hẹp từ gần 20 triệu xuống còn vài triệu đồng/lượng." },
  { ngay: "26/08/2025", ten: "Nghị định 232/2025 sửa Nghị định 24", vi: "Bỏ cơ chế Nhà nước độc quyền sản xuất vàng miếng; doanh nghiệp và ngân hàng đủ điều kiện được cấp phép sản xuất vàng miếng và nhập khẩu vàng nguyên liệu theo hạn mức. Có hiệu lực từ 10/10/2025." },
];

// Dự trữ vàng chính thức (tấn) và tỷ trọng vàng trong dự trữ ngoại hối. Nguồn: Hội đồng Vàng Thế giới (WGC),
// tổng hợp trên Wikipedia "Gold reserve", số đến quý III/2026. Việt Nam không công bố lượng vàng dự trữ.
export const DU_TRU_THOI_DIEM = "quý III/2026";
export const DU_TRU: { ten: string; tan: number; tyTrong: number | null; toChuc?: boolean }[] = [
  { ten: "Mỹ", tan: 8133, tyTrong: 83.8 },
  { ten: "Đức", tan: 3349, tyTrong: 84.0 },
  { ten: "IMF", tan: 2814, tyTrong: null, toChuc: true },
  { ten: "Trung Quốc", tan: 2455, tyTrong: 9.5 },
  { ten: "Ý", tan: 2452, tyTrong: 80.6 },
  { ten: "Pháp", tan: 2437, tyTrong: 81.8 },
  { ten: "Nga", tan: 2264, tyTrong: 40.6 },
  { ten: "Thuỵ Sĩ", tan: 1040, tyTrong: 15.1 },
  { ten: "Ấn Độ", tan: 881, tyTrong: 18.1 },
  { ten: "Nhật Bản", tan: 846, tyTrong: 9.1 },
  { ten: "Ba Lan", tan: 700, tyTrong: 31.9 },
  { ten: "Hà Lan", tan: 612, tyTrong: 74.2 },
  { ten: "Thổ Nhĩ Kỳ", tan: 532, tyTrong: 56.3 },
  { ten: "ECB (châu Âu)", tan: 507, tyTrong: 56.2, toChuc: true },
  { ten: "Uzbekistan", tan: 432, tyTrong: 87.4 },
  { ten: "Đài Loan", tan: 424, tyTrong: null },
  { ten: "Bồ Đào Nha", tan: 383, tyTrong: 79.9 },
  { ten: "Kazakhstan", tan: 382, tyTrong: 77.7 },
  { ten: "Ả Rập Xê Út", tan: 323, tyTrong: 10.7 },
  { ten: "Anh", tan: 310, tyTrong: 21.1 },
  { ten: "Liban", tan: 287, tyTrong: 82.1 },
  { ten: "Tây Ban Nha", tan: 282, tyTrong: 33.8 },
  { ten: "Áo", tan: 280, tyTrong: 75.3 },
  { ten: "Thái Lan", tan: 235, tyTrong: 12.7 },
  { ten: "Bỉ", tan: 227, tyTrong: 59.1 },
  { ten: "Singapore", tan: 204, tyTrong: 65.4 },
  { ten: "Azerbaijan", tan: 178, tyTrong: 38.2 },
  { ten: "Iraq", tan: 176, tyTrong: 24.8 },
  { ten: "Algeria", tan: 174, tyTrong: 34.8 },
  { ten: "Brazil", tan: 172, tyTrong: 75.1 },
  { ten: "Libya", tan: 147, tyTrong: 20.4 },
  { ten: "Philippines", tan: 134, tyTrong: 18.6 },
  { ten: "Ai Cập", tan: 130, tyTrong: 38.2 },
  { ten: "Thuỵ Điển", tan: 126, tyTrong: 24.8 },
  { ten: "Nam Phi", tan: 126, tyTrong: 23.2 },
  { ten: "Mexico", tan: 120, tyTrong: 63.6 },
  { ten: "Qatar", tan: 116, tyTrong: 30.3 },
  { ten: "Hy Lạp", tan: 115, tyTrong: 69.5 },
  { ten: "Hungary", tan: 110, tyTrong: 24.1 },
  { ten: "Hàn Quốc", tan: 104, tyTrong: 32.3 },
  { ten: "Indonesia", tan: 87, tyTrong: 87.7 },
  { ten: "Séc", tan: 82, tyTrong: 65.4 },
  { ten: "Úc", tan: 80, tyTrong: 16.7 },
];

// Ngân hàng trung ương mua ròng vàng mỗi năm (tấn), làm tròn. Nguồn: WGC Gold Demand Trends.
export const NHTW_MUA_RONG: { nam: number; tan: number }[] = [
  { nam: 2010, tan: 79 }, { nam: 2011, tan: 481 }, { nam: 2012, tan: 569 }, { nam: 2013, tan: 629 },
  { nam: 2014, tan: 601 }, { nam: 2015, tan: 580 }, { nam: 2016, tan: 395 }, { nam: 2017, tan: 379 },
  { nam: 2018, tan: 656 }, { nam: 2019, tan: 605 }, { nam: 2020, tan: 255 }, { nam: 2021, tan: 450 },
  { nam: 2022, tan: 1082 }, { nam: 2023, tan: 1037 }, { nam: 2024, tan: 1045 },
];

// Sản lượng khai thác mỏ và trữ lượng còn lại (tấn), năm 2024. Nguồn: USGS Mineral Commodity Summaries 2025.
// USGS gộp vài nước cùng mức (Kazakhstan, Mexico, Ghana cùng ước 130 tấn).
export const KHAI_THAC_NAM = 2024;
export const KHAI_THAC_THE_GIOI = { sanLuong: 3300, truLuong: 64000 };
export const KHAI_THAC: { ten: string; sanLuong: number; truLuong: number }[] = [
  { ten: "Trung Quốc", sanLuong: 380, truLuong: 3100 },
  { ten: "Nga", sanLuong: 310, truLuong: 12000 },
  { ten: "Úc", sanLuong: 290, truLuong: 12000 },
  { ten: "Canada", sanLuong: 200, truLuong: 3200 },
  { ten: "Mỹ", sanLuong: 160, truLuong: 3000 },
  { ten: "Kazakhstan", sanLuong: 130, truLuong: 2300 },
  { ten: "Mexico", sanLuong: 130, truLuong: 1400 },
  { ten: "Ghana", sanLuong: 130, truLuong: 1000 },
  { ten: "Uzbekistan", sanLuong: 120, truLuong: 1800 },
  { ten: "Nam Phi", sanLuong: 100, truLuong: 5000 },
  { ten: "Indonesia", sanLuong: 100, truLuong: 3600 },
  { ten: "Peru", sanLuong: 100, truLuong: 2500 },
  { ten: "Brazil", sanLuong: 70, truLuong: 2400 },
  { ten: "Mali", sanLuong: 70, truLuong: 800 },
  { ten: "Colombia", sanLuong: 60, truLuong: 700 },
  { ten: "Tanzania", sanLuong: 60, truLuong: 400 },
];

// Cung cầu vàng toàn cầu năm 2024 (tấn), làm tròn. Nguồn: WGC Gold Demand Trends cả năm 2024.
export const CUNG_CAU_NAM = 2024;
export const CUNG_2024 = [
  { ten: "Khai thác mỏ", tan: 3661, ghiChu: "kỷ lục" },
  { ten: "Vàng tái chế", tan: 1370, ghiChu: "bán lại trang sức, vàng cũ" },
  { ten: "Phòng hộ của công ty mỏ", tan: -57, ghiChu: "ròng" },
];
export const CAU_2024 = [
  { ten: "Trang sức", tan: 1877 },
  { ten: "Vàng miếng, xu", tan: 1186 },
  { ten: "Ngân hàng trung ương", tan: 1045 },
  { ten: "Công nghệ, điện tử", tan: 326 },
  { ten: "Quỹ ETF", tan: 3 },
];

// Các con số về khai thác, làm tròn. Nguồn ghi từng dòng.
export const SO_KHAI_THAC = [
  { so: "≈ 216.000 tấn", nhan: "Tổng lượng vàng đã khai thác trong lịch sử", nguon: "WGC, cuối 2024", phu: "Gom lại thành khối lập phương cạnh khoảng 22 m." },
  { so: "≈ 2/3", nhan: "Lượng vàng được khai thác từ năm 1950 tới nay", nguon: "WGC", phu: "Khai thác hiện đại tăng tốc rất nhanh so với hàng nghìn năm trước." },
  { so: "≈ 1.000 tấn", nhan: "Sản lượng Nam Phi năm 1970", nguon: "WGC", phu: "Bằng 2/3 thế giới lúc đó. Năm 2024 Nam Phi chỉ còn khoảng 100 tấn." },
  { so: "≈ 15 – 20 năm", nhan: "Từ khi phát hiện mỏ tới lúc khai thác", nguon: "S&P Global", phu: "Giá tăng hôm nay phải mất cả thập kỷ mới thành nguồn cung mới." },
  { so: "≈ 1.400 – 1.600 USD/oz", nhan: "Chi phí duy trì toàn phần (AISC) bình quân ngành", nguon: "WGC, Metals Focus, 2024 – 2025", phu: "Khi giá vàng ở dưới vùng này lâu, nhiều mỏ thua lỗ và đóng cửa." },
];

// ---- Lương ở Việt Nam, dùng để đo giá vàng bằng thu nhập (đồng/tháng, áp dụng từ tháng `tu`) ----

// Lương tối thiểu chung, từ 2013 gọi là lương cơ sở: mức để tính lương khu vực nhà nước
export const LUONG_CO_SO: { tu: string; gt: number; vb: string }[] = [
  { tu: "1993-04", gt: 120_000, vb: "NĐ 25/CP" },
  { tu: "1997-01", gt: 144_000, vb: "NĐ 06/CP" },
  { tu: "2000-01", gt: 180_000, vb: "NĐ 175/1999" },
  { tu: "2001-01", gt: 210_000, vb: "NĐ 77/2000" },
  { tu: "2003-01", gt: 290_000, vb: "NĐ 03/2003" },
  { tu: "2005-10", gt: 350_000, vb: "NĐ 118/2005" },
  { tu: "2006-10", gt: 450_000, vb: "NĐ 94/2006" },
  { tu: "2008-01", gt: 540_000, vb: "NĐ 166/2007" },
  { tu: "2009-05", gt: 650_000, vb: "NĐ 33/2009" },
  { tu: "2010-05", gt: 730_000, vb: "NĐ 28/2010" },
  { tu: "2011-05", gt: 830_000, vb: "NĐ 22/2011" },
  { tu: "2012-05", gt: 1_050_000, vb: "NĐ 31/2012" },
  { tu: "2013-07", gt: 1_150_000, vb: "NĐ 66/2013" },
  { tu: "2016-05", gt: 1_210_000, vb: "NĐ 47/2016" },
  { tu: "2017-07", gt: 1_300_000, vb: "NĐ 47/2017" },
  { tu: "2018-07", gt: 1_390_000, vb: "NĐ 72/2018" },
  { tu: "2019-07", gt: 1_490_000, vb: "NĐ 38/2019" },
  { tu: "2023-07", gt: 1_800_000, vb: "NĐ 24/2023" },
  { tu: "2024-07", gt: 2_340_000, vb: "NĐ 73/2024" },
];

// Lương tối thiểu vùng I cho người lao động ở doanh nghiệp (Hà Nội, TP.HCM nội thành…), áp dụng chung mọi loại doanh nghiệp từ 10/2011
export const LUONG_TOI_THIEU_VUNG_1: { tu: string; gt: number; vb: string }[] = [
  { tu: "2011-10", gt: 2_000_000, vb: "NĐ 70/2011" },
  { tu: "2013-01", gt: 2_350_000, vb: "NĐ 103/2012" },
  { tu: "2014-01", gt: 2_700_000, vb: "NĐ 182/2013" },
  { tu: "2015-01", gt: 3_100_000, vb: "NĐ 103/2014" },
  { tu: "2016-01", gt: 3_500_000, vb: "NĐ 122/2015" },
  { tu: "2017-01", gt: 3_750_000, vb: "NĐ 153/2016" },
  { tu: "2018-01", gt: 3_980_000, vb: "NĐ 141/2017" },
  { tu: "2019-01", gt: 4_180_000, vb: "NĐ 157/2018" },
  { tu: "2020-01", gt: 4_420_000, vb: "NĐ 90/2019" },
  { tu: "2022-07", gt: 4_680_000, vb: "NĐ 38/2022" },
  { tu: "2024-07", gt: 4_960_000, vb: "NĐ 74/2024" },
  { tu: "2026-01", gt: 5_310_000, vb: "NĐ 293/2025" },
];

// Mức lương có hiệu lực tại tháng t (YYYY-MM), null nếu trước mốc đầu tiên
export function luongTai(bang: { tu: string; gt: number }[], t: string): number | null {
  let gt: number | null = null;
  for (const m of bang) if (m.tu <= t) gt = m.gt;
  return gt;
}
