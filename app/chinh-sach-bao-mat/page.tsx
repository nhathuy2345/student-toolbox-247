import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-8 md:p-12 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 mb-8 hover:underline">
          <ArrowLeft size={16} /> Quay lại trang chủ
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-3">
          <ShieldCheck className="text-emerald-500" size={32} /> Chính sách Bảo mật
        </h1>
        <p className="text-xs text-slate-400 mb-6">Cập nhật lần cuối: 12/2026 — Áp dụng cho nền tảng Student Toolbox 247</p>

        <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 space-y-4">
          <p>
            Student Toolbox 247 cam kết minh bạch trong việc thu thập, xử lý, lưu trữ và chia sẻ dữ liệu cá nhân
            của người dùng theo đúng quy định pháp luật hiện hành về bảo vệ dữ liệu cá nhân.
          </p>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">1. Dữ liệu chúng tôi thu thập</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Thông tin tài khoản (khi đăng nhập):</strong> Địa chỉ email, tên hiển thị, mã định danh người dùng
              (User ID) và thông tin gói dịch vụ (<code>free</code>, <code>pro</code>, <code>premium</code>,{" "}
              <code>lifetime</code>, ngày bắt đầu/hết hạn) được quản lý qua dịch vụ xác thực Clerk.
            </li>
            <li>
              <strong>Dữ liệu kỹ thuật &amp; chống lạm dụng (bao gồm người dùng miễn phí không đăng nhập):</strong> Địa chỉ IP
              (từ header mạng <code>x-vercel-forwarded-for</code> / <code>x-real-ip</code>), chuỗi User-Agent và bộ đếm
              số lượt gọi API theo phút/ngày nhằm giới hạn tần suất (rate limiting), ngăn chặn spam và bảo vệ hệ thống AI.
            </li>
            <li>
              <strong>Dữ liệu thanh toán &amp; đối soát đơn hàng:</strong> Mã đơn hàng (<code>STBX...</code>), gói dịch vụ,
              số tiền thanh toán, mã giao dịch ngân hàng (<code>transaction_id</code>), trạng thái đơn hàng
              (<code>pending</code>, <code>paid</code>, <code>failed</code>, <code>expired</code>, <code>refunded</code>),
              thời gian giao dịch và log payload webhook từ cổng thanh toán SePay.{" "}
              <strong>Chúng tôi không thu thập và không lưu trữ số thẻ, mã CVV hay mật khẩu ngân hàng của bạn.</strong>
            </li>
            <li>
              <strong>Nội dung bạn nhập vào công cụ:</strong> Văn bản bạn chủ động gửi tới các công cụ AI (trợ lý, viết lại,
              dịch, tạo quiz, flashcard, CV...). Các công cụ xử lý trực tiếp trên trình duyệt (PDF Tools, Đếm từ, Trích dẫn,
              Pomodoro) chạy hoàn toàn phía client-side và không tải tệp lên máy chủ.
            </li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">2. Mục đích sử dụng dữ liệu</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Cung cấp tính năng AI, đồng bộ gói dịch vụ và xác thực quyền truy cập của tài khoản.</li>
            <li>Chống spam, bot tự động và đảm bảo công bằng hạn mức sử dụng miễn phí theo IP/tài khoản.</li>
            <li>Xác nhận thanh toán tự động qua webhook SePay, xử lý idempotency (tránh cộng gói trùng lặp), đối soát giao dịch và hỗ trợ hoàn tiền/khiếu nại.</li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">3. Thời gian lưu trữ dữ liệu (Data Retention)</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Bộ đếm giới hạn tần suất theo IP/User ID:</strong> Bộ đếm theo phút tự động hết hạn sau{" "}
              <strong>60 giây</strong>; bộ đếm lượt dùng ngày tự động xóa sau <strong>24 giờ</strong> trên Upstash Redis.
            </li>
            <li>
              <strong>Đơn hàng thanh toán:</strong> Lưu trong bộ nhớ đệm tối đa <strong>7 ngày</strong> để theo dõi trạng thái
              và đối soát khiếu nại phát sinh.
            </li>
            <li>
              <strong>Log webhook &amp; mã giao dịch (<code>transaction_id</code>) đối soát SePay:</strong> Lưu tối đa{" "}
              <strong>90 ngày</strong> phục vụ chống xử lý trùng lặp (idempotency), kiểm toán và đối soát tài chính.
            </li>
            <li>
              <strong>Thông tin tài khoản (Clerk):</strong> Lưu giữ trong suốt thời gian tài khoản hoạt động hoặc cho đến khi
              bạn yêu cầu xóa tài khoản.
            </li>
            <li>
              <strong>Văn bản gửi tới AI:</strong> Chỉ dùng để tạo phản hồi theo yêu cầu tức thời, không lưu trữ lâu dài trên
              cơ sở dữ liệu nội bộ của Student Toolbox 247.
            </li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">4. Chia sẻ dữ liệu với bên thứ ba</h2>
          <p>Chúng tôi chỉ chia sẻ dữ liệu ở mức tối thiểu cần thiết để vận hành dịch vụ với các đối tác sau:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>SePay (Cổng thanh toán chuyển khoản VietQR):</strong> Khi bạn tạo đơn nâng cấp, hệ thống tạo mã đơn
              hàng (<code>STBX...</code>) và số tiền tương ứng để hiển thị QR. Khi bạn chuyển khoản, SePay gửi thông báo biến
              động số dư (webhook) gồm mã giao dịch, số tiền, nội dung chuyển khoản và thời gian giao dịch về máy chủ của
              chúng tôi để xác nhận nâng cấp gói và đối soát.
            </li>
            <li>
              <strong>Clerk:</strong> Cung cấp dịch vụ đăng nhập (Google/Email) và lưu trữ trạng thái gói dịch vụ của tài khoản.
            </li>
            <li>
              <strong>Google Gemini API:</strong> Tiếp nhận nội dung văn bản bạn gửi ở các tính năng AI để sinh kết quả.
            </li>
            <li>
              <strong>Vercel &amp; Upstash Redis:</strong> Hạ tầng lưu trữ tạm thời (rate limit, trạng thái đơn hàng, log đối
              soát) và thực thi API phía máy chủ.
            </li>
          </ul>
          <p>Chúng tôi cam kết không bán, cho thuê hoặc chia sẻ dữ liệu cá nhân của bạn cho bên thứ ba vì mục đích quảng cáo.</p>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">5. Biện pháp bảo mật &amp; Quyền của bạn</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Toàn bộ dữ liệu truyền tải được mã hóa qua HTTPS/TLS; khóa bí mật (API key, Webhook secret, Redis token) chỉ lưu tại biến môi trường máy chủ (server-only), tuyệt đối không nhúng vào mã nguồn trình duyệt.</li>
            <li>Webhook thanh toán từ SePay được xác thực khóa bí mật/chữ ký theo thời gian thực (constant-time verification), kiểm tra cửa sổ thời gian chống replay và khóa giao dịch duy nhất theo <code>transaction_id</code>.</li>
            <li>Bạn có quyền yêu cầu truy xuất thông tin tài khoản, chỉnh sửa hoặc xóa vĩnh viễn tài khoản và dữ liệu liên quan thông qua trang <Link href="/lien-he" className="text-blue-600 hover:underline">Liên hệ</Link>.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
