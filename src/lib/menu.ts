// Cấu trúc menu: nhóm -> trang. Dùng chung cho header (client), footer (server) và ô tra cứu.
// Thêm trang mới: đặt vào một cột của nhóm phù hợp; header không dài thêm.

export type TrangMenu = { href: string; nhan: string; moTa: string; tuKhoa?: string };
// Mỗi nhóm trên thanh menu chia thành vài cột nhỏ có tiêu đề, để bảng thả xuống rộng ra thay vì dài xuống
export type CotMenu = { ten: string; trang: TrangMenu[] };
export type NhomMenu = { ten: string; cot: CotMenu[]; trang: TrangMenu[] };

const CAY: Omit<NhomMenu, "trang">[] = [
  {
    ten: "Thị trường",
    cot: [
      {
        ten: "Toàn cảnh",
        trang: [
          { href: "/thi-truong", nhan: "Tổng quan", moTa: "Chỉ số, bản đồ nhiệt, độ rộng, khối ngoại, phái sinh, thế giới", tuKhoa: "thi truong hom nay tong quan vn-index ban do nhiet the gioi hang hoa" },
          { href: "/chi-so", nhan: "Chỉ số", moTa: "VN-INDEX, VN30, UPCoM và P/E toàn thị trường", tuKhoa: "vnindex vn30 hnx upcom pe thi truong" },
          { href: "/nganh", nhan: "Ngành", moTa: "Bản đồ nhiệt 34 ngành, P/E ngành", tuKhoa: "nganh heatmap ban do nhiet" },
          { href: "/ban-tin", nhan: "Bản tin cuối phiên", moTa: "Tóm tắt phiên mỗi ngày: chỉ số, ngành, khối ngoại, tín hiệu mới", tuKhoa: "ban tin cuoi phien tom tat hom nay thi truong dong cua" },
        ],
      },
      {
        ten: "Dòng tiền và ngành tài chính",
        trang: [
          { href: "/dong-tien-ngoai", nhan: "Dòng tiền khối ngoại", moTa: "Bản đồ mua bán ròng theo ngành, mã gom xả nhiều phiên liên tiếp", tuKhoa: "khoi ngoai nuoc ngoai dong tien mua rong ban rong gom xa foreign" },
          { href: "/ngan-hang", nhan: "Ngân hàng", moTa: "Huy động, cho vay, nợ xấu từng ngân hàng", tuKhoa: "ngan hang tin dung huy dong no xau ldr" },
          { href: "/cong-ty-chung-khoan", nhan: "Công ty chứng khoán", moTa: "Cho vay ký quỹ, tự doanh, môi giới", tuKhoa: "cong ty chung khoan margin cho vay ky quy tu doanh moi gioi" },
          { href: "/vi-mo", nhan: "Lãi suất & Vĩ mô", moTa: "Lãi suất tiết kiệm, liên ngân hàng, GDP, CPI", tuKhoa: "lai suat tiet kiem gdp cpi lam phat ty gia vi mo" },
        ],
      },
      {
        ten: "Tin tức và lịch",
        trang: [
          { href: "/bao-chi", nhan: "Tin báo chí", moTa: "CafeF, Vietstock, VnEconomy, gắn mã liên quan", tuKhoa: "tin tuc bao chi cafef vietstock phan tich" },
          { href: "/tin-tuc", nhan: "Tin công bố", moTa: "Cổ tức, giao dịch cổ đông lớn, nhân sự", tuKhoa: "tin tuc cong bo co tuc" },
          { href: "/lich-su-kien", nhan: "Lịch sự kiện", moTa: "Nghỉ lễ, cổ tức, đại hội; họp FED, CPI Mỹ, halving", tuKhoa: "lich su kien co tuc dai hoi dao han nghi le fed fomc cpi lai suat halving quyen chon crypto" },
        ],
      },
    ],
  },
  {
    ten: "Chứng khoán",
    cot: [
      {
        ten: "Giá và danh mục",
        trang: [
          { href: "/bang-gia", nhan: "Bảng giá", moTa: "1.525 mã, trần/sàn, khối ngoại, cập nhật mỗi phút", tuKhoa: "bang gia co phieu hose hnx" },
          { href: "/bang-gia/vn30", nhan: "Bảng giá VN30", moTa: "Bảng điện rổ VN30: 3 bước giá mua bán, khớp lệnh, nước ngoài, cập nhật mỗi phút", tuKhoa: "bang dien vn30 so lenh 3 buoc gia du mua du ban khop lenh room nuoc ngoai" },
          { href: "/co-phieu-nuoc-ngoai", nhan: "Cổ phiếu nước ngoài", moTa: "Apple, Nvidia, Tesla, Toyota, Samsung, VinFast: giá, biểu đồ, hồ sơ công ty", tuKhoa: "co phieu nuoc ngoai co phieu my nasdaq nyse chung khoan my nhat han trung quoc quoc te" },
          { href: "/danh-muc", nhan: "Danh mục cá nhân", moTa: "Nhập mã, giá vốn, khối lượng để xem lãi lỗ và tỷ trọng; lưu trên máy của bạn", tuKhoa: "danh muc ca nhan portfolio lai lo gia von ty trong" },
          { href: "/canh-bao", nhan: "Báo giá", moTa: "Đặt mức giá cổ phiếu, vàng, tiền số; chạm tới thì trình duyệt báo", tuKhoa: "bao gia canh bao thong bao alert muc gia nhac gia dat gia" },
        ],
      },
      {
        ten: "Biểu đồ và so sánh",
        trang: [
          { href: "/bieu-do", nhan: "Biểu đồ kỹ thuật", moTa: "Chỉ báo kỹ thuật, chỉ báo riêng FL của Finlo, tua lại quá khứ", tuKhoa: "bieu do chart chi bao ky thuat tua lai replay phat lai tap doc bieu do" },
          { href: "/bieu-do/nhieu", nhan: "Nhiều biểu đồ", moTa: "Xem cùng lúc tới 6 mã cổ phiếu, tiền số", tuKhoa: "nhieu bieu do multi chart so sanh luoi" },
          { href: "/so-sanh-kenh", nhan: "So sánh kênh đầu tư", moTa: "Vàng, VN-Index, tiết kiệm, USD, Bitcoin: cùng số tiền thì nay còn bao nhiêu", tuKhoa: "so sanh kenh dau tu vang chung khoan tiet kiem usd bitcoin lam phat nen dau tu gi kich ban ai" },
          { href: "/so-sanh", nhan: "So sánh mã", moTa: "Chồng tối đa 5 mã và chỉ số theo % thay đổi", tuKhoa: "so sanh nhieu ma hieu suat compare" },
        ],
      },
      {
        ten: "Tìm cơ hội",
        trang: [
          { href: "/bo-loc", nhan: "Bộ lọc cổ phiếu", moTa: "Lọc theo P/E, P/B, ROE, tăng trưởng, cổ tức", tuKhoa: "bo loc loc co phieu screener pe roe" },
          { href: "/quet-tin-hieu", nhan: "Quét tín hiệu", moTa: "RSI quá mua/bán, giao cắt MA, đỉnh đáy 52 tuần, mẫu hình nến", tuKhoa: "quet tin hieu scanner rsi qua mua qua ban giao cat ma200 dinh 52 tuan khoi luong dot bien mau hinh nen" },
          { href: "/thu-chien-luoc", nhan: "Thử chiến lược", moTa: "Làm theo một quy tắc mua bán mấy năm qua thì lãi hay lỗ, so với mua rồi giữ", tuKhoa: "thu chien luoc backtest kiem chung quy tac mua ban ma cat rsi macd vuot dinh lich su lai lo mo phong" },
          { href: "/bat-day", nhan: "FL Bắt đáy", moTa: "Mã giảm sâu, rẻ so với lịch sử, tín hiệu mua bán, mức cắt lỗ; tra từng mã", tuKhoa: "bat day dao roi vung re tin hieu mua ban cat lo chot loi co mua duoc khong" },
          { href: "/ket-luan", nhan: "Kết luận Finlo", moTa: "Tổng hợp mọi bộ phân tích: danh sách tích sản và đầu cơ kèm lý do", tuKhoa: "ket luan tong hop co phieu nen mua tich san dau co luot song top co phieu chon loc danh sach" },
          { href: "/fin-rating", nhan: "Fin Rating", moTa: "Chấm điểm cổ phiếu từ 1 đến 10 theo 7 trục, so với ngành và thị trường", tuKhoa: "fin rating cham diem xep hang co phieu diem so radar chat luong doanh nghiep" },
          { href: "/xep-hang-dinh-gia", nhan: "Xếp hạng định giá", moTa: "Giá so với giá trị ước tính của mô hình định giá Finlo", tuKhoa: "xep hang dinh gia re dat gia tri hop ly gia tri noi tai dcf tiem nang upside" },
          { href: "/co-phieu-co-tuc", nhan: "Cổ phiếu cổ tức", moTa: "Tỷ suất cổ tức tiền mặt, số năm trả đều, tỷ lệ chi trả", tuKhoa: "co phieu co tuc ty suat co tuc tien mat tra deu dividend yield thu nhap thu dong" },
          { href: "/khuyen-nghi", nhan: "Khuyến nghị CTCK", moTa: "Báo cáo mua/bán của các công ty chứng khoán, chấm điểm theo giá thực tế", tuKhoa: "khuyen nghi bao cao phan tich ctck gia muc tieu target mua ban" },
        ],
      },
    ],
  },
  {
    ten: "Tài sản khác",
    cot: [
      {
        ten: "Tài sản số",
        trang: [
          { href: "/tai-san-so", nhan: "Tài sản số", moTa: "Bitcoin, Ethereum, sổ lệnh realtime", tuKhoa: "tien so crypto bitcoin btc eth" },
          { href: "/tai-san-so/phai-sinh", nhan: "Phái sinh tiền số", moTa: "Funding, Open Interest, Long/Short, thanh lý", tuKhoa: "phai sinh futures funding open interest long short thanh ly liquidation" },
          { href: "/tai-san-so/funding", nhan: "So phí funding", moTa: "Giữ Long hay Short ở sàn nào rẻ hơn: Binance, OKX, Bybit, Bitget, Gate, Hyperliquid", tuKhoa: "so sanh funding rate cac san phi qua dem okx bybit bitget gate hyperliquid chenh lech arbitrage" },
          { href: "/tai-san-so/so-lenh", nhan: "Bản đồ sổ lệnh", moTa: "Lệnh chờ mua, chờ bán lớn nằm ở giá nào, đứng đó bao lâu", tuKhoa: "ban do nhiet so lenh order book heatmap tuong mua tuong ban lenh cho bitcoin" },
          { href: "/tai-san-so/giao-dich-thu", nhan: "Giao dịch thử", moTa: "Tập mua bán bằng 10.000 USDT ảo theo giá thật, có đòn bẩy, cắt lỗ, chốt lời", tuKhoa: "giao dich thu tien ao paper trading demo tap mua ban don bay long short gia lap" },
          { href: "/tai-san-so/ca-map", nhan: "Theo dõi cá mập", moTa: "Bitcoin chuyển lớn, lệnh lớn trên Binance", tuKhoa: "ca map whale vi lon giao dich lon bitcoin dong tien" },
        ],
      },
      {
        ten: "Hàng hoá",
        trang: [
          { href: "/kim-loai-quy", nhan: "Giá vàng hôm nay", moTa: "Giá vàng SJC, nhẫn trơn theo thương hiệu, vàng thế giới", tuKhoa: "vang sjc kim loai quy pnj gia vang hom nay" },
          { href: "/kim-loai-quy/so-vang", nhan: "Sổ vàng cá nhân", moTa: "Ghi các lần mua vàng, lời lỗ thật theo giá tiệm mua lại", tuKhoa: "so vang ca nhan lai lo vang da mua ban vang o dau" },
          { href: "/kim-loai-quy/nhiet-ke", nhan: "Nhiệt kế cơn sốt vàng", moTa: "Thị trường vàng trong nước đang lạnh hay sốt, điểm mỗi ngày", tuKhoa: "nhiet ke con sot vang chenh lech sjc tam ly" },
          { href: "/kim-loai-quy/xac-suat", nhan: "Xác suất lời lỗ vàng", moTa: "Mua hôm nay, sau 1, 3, 5 năm có thể ra sao", tuKhoa: "xac suat vang non du bao lo lai giu bao lau" },
          { href: "/kim-loai-quy/gia-hop-ly", nhan: "Giá vàng hợp lý", moTa: "Mô hình định giá vàng theo lợi suất thực, USD, lạm phát", tuKhoa: "gia vang hop ly dinh gia mo hinh dat re" },
          { href: "/kim-loai-quy/vang-giay", nhan: "Vàng giấy và vàng thật", moTa: "Tin 131:1 đúng hay sai, giá vàng có bị đè, so với năm 1980", tuKhoa: "vang giay vang vat ly 131 comex de nen gia thao tung 1980 gia tri thuc" },
          { href: "/kim-loai-quy/doi-song", nhan: "Vàng đo bằng lương", moTa: "Một lượng vàng bằng mấy tháng lương, thu nhập mua được mấy lượng", tuKhoa: "vang luong toi thieu luong co so thu nhap gdp" },
          { href: "/kim-loai-quy/lich-su", nhan: "Lịch sử giá vàng", moTa: "Từ 1960: chu kỳ tăng giảm, đỉnh từng năm, sự kiện làm vàng lập đỉnh", tuKhoa: "lich su gia vang chu ky dinh vang 1980 2011 chien tranh khung hoang" },
          { href: "/kim-loai-quy/vi-mo", nhan: "Vàng và vĩ mô", moTa: "Lãi suất thực, đô la Mỹ, Fed, lạm phát, vàng/bạc, vàng/dầu", tuKhoa: "vang vi mo lai suat thuc fed usd dxy lam phat ty le vang bac bach kim" },
          { href: "/kim-loai-quy/viet-nam", nhan: "Vàng ở Việt Nam", moTa: "Giá quy đổi ra đồng, so với lạm phát, tiết kiệm, chênh lệch SJC", tuKhoa: "vang viet nam sjc chenh lech nghi dinh 24 232 ty gia" },
          { href: "/kim-loai-quy/tich-san", nhan: "Tích sản vàng", moTa: "Mô phỏng mua vàng đều mỗi tháng, giữ bao lâu thì ít lỗ", tuKhoa: "tich san vang tich luy mua deu dca lai lo" },
          { href: "/kim-loai-quy/khai-thac", nhan: "Khai thác vàng", moTa: "Sản lượng, trữ lượng từng nước, cung cầu thế giới, chu kỳ mỏ", tuKhoa: "san luong khai thac vang mo tru luong cung cau chi phi aisc" },
          { href: "/kim-loai-quy/du-tru", nhan: "Dự trữ vàng các nước", moTa: "Kho vàng từng quốc gia, ngân hàng trung ương mua ròng mỗi năm", tuKhoa: "du tru vang cac nuoc kho vang ngan hang trung uong mua vang my trung quoc nga" },
        ],
      },
    ],
  },
  {
    ten: "Finlo",
    cot: [
      {
        ten: "Về Finlo",
        trang: [
          { href: "/gioi-thieu", nhan: "Giới thiệu", moTa: "Finlo là gì, dữ liệu lấy từ đâu", tuKhoa: "gioi thieu ve finlo" },
          { href: "/mcp", nhan: "Finlo MCP", moTa: "Hỏi Claude bằng dữ liệu Finlo: 22 công cụ", tuKhoa: "mcp claude ai tro ly cong cu" },
          { href: "/doi-tac", nhan: "Đối tác", moTa: "Hợp tác dữ liệu, nội dung, quảng bá", tuKhoa: "doi tac hop tac partner quang cao" },
          { href: "/lien-he", nhan: "Liên hệ", moTa: "Góp ý, báo lỗi dữ liệu", tuKhoa: "lien he email gop y bao loi" },
        ],
      },
      {
        ten: "Học đầu tư",
        trang: [
          { href: "/thuat-ngu", nhan: "Từ điển thuật ngữ", moTa: "P/E, ROE, DCF, NIM, RSI… giải thích kèm ví dụ số liệu thật", tuKhoa: "tu dien thuat ngu la gi giai thich pe pb roe roic dcf wacc nim car no xau rsi macd hoc dau tu" },
        ],
      },
    ],
  },
];

// trang: danh sách phẳng của nhóm, cho chân trang và trang chủ
export const NHOM_MENU: NhomMenu[] = CAY.map((n) => ({ ...n, trang: n.cot.flatMap((c) => c.trang) }));

// Hộp thư chung của Finlo, dùng cho trang Liên hệ, Đối tác và chân trang
export const EMAIL_LIEN_HE = "finlo.admin@gmail.com";

export const MENU: TrangMenu[] = NHOM_MENU.flatMap((n) => n.trang);
