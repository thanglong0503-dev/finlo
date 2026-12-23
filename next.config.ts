import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  partialPrefetching: true,
  // Bot đọc thẻ og:image phải thấy trong <head> (không chờ stream). Danh sách mặc định của Next.js
  // thêm các ứng dụng hay dùng ở Việt Nam: Zalo, Telegram, Viber, Cốc Cốc, Teams/Outlook
  htmlLimitedBots:
    /[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|Zalo|TelegramBot|Viber|coccocbot|MicrosoftPreview|Pinterest|Embedly/i,
  experimental: {
    // Trình duyệt giữ trang đã xem 5 phút: chuyển qua lại giữa các tab không phải tải lại
    // (dữ liệu trên server cũng chỉ làm mới mỗi phút nên không mất tính cập nhật)
    staleTimes: { dynamic: 300, static: 300 },
  },
  // Bảo vệ cơ bản phía trình duyệt. Chưa giới hạn nguồn script (CSP đầy đủ) vì trang nhúng FireAnt và nối thẳng Binance
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Không cho web lạ nhúng Finlo vào khung của họ để giả mạo
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // Giữ một địa chỉ chính là www (trước đây Vercel tự chuyển, nay host khác thì tự làm trong app)
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "finlo.id.vn" }],
        destination: "https://www.finlo.id.vn/:path*",
        permanent: true,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
