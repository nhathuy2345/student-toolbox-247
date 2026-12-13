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

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">1. Thông tin chúng tôi thu thập</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Thông tin tài khoản (khi bạn đăng nhập):</strong> Email, tên hiển thị và thông tin gói dịch vụ bạn
              đang sử dụng (gói miễn phí hoặc các gói trả phí, thời hạn sử dụng).
            </li>
            <li>
              <strong>Thông tin truy cập cơ bản:</strong> Địa chỉ mạng (IP), thông tin trình duyệt và số lần sử dụng công
              cụ trong ngày để giới hạn lượt dùng hợp lý, tránh tình trạng spam làm chậm hệ thống.
            </li>
            <li>
              <strong>Thông tin thanh toán:</strong> Mã đơn hàng, gói dịch vụ, số tiền và trạng thái thanh toán để xác nhận
              nâng cấp tài khoản cho bạn.{" "}
              <strong>Chúng tôi tuyệt đối không thu thập hay lưu trữ số thẻ, mã bảo mật (CVV) hoặc mật khẩu ngân hàng của bạn.</strong>
            </li>
            <li>
              <strong>Nội dung bạn nhập vào công cụ:</strong> Văn bản bạn gửi cho các công cụ AI (như viết lại, dịch thuật,
              tạo câu hỏi, tạo CV...). Với các công cụ xử lý tệp như PDF, đếm từ, tạo trích dẫn hay đồng hồ tập trung, mọi
              thao tác đều diễn ra ngay trên trình duyệt của bạn, tệp của bạn không bị tải lên máy chủ.
            </li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">2. Chúng tôi dùng thông tin đó để làm gì?</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Giúp bạn đăng nhập, sử dụng các công cụ AI và đồng bộ đúng quyền lợi gói dịch vụ của mình.</li>
            <li>Ngăn chặn spam, đảm bảo hệ thống hoạt động ổn định và công bằng cho mọi người dùng.</li>
            <li>Xác nhận thanh toán tự động, nâng cấp gói kịp thời và hỗ trợ đối soát khi có khiếu nại hoặc yêu cầu hoàn tiền.</li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">3. Thời gian lưu trữ thông tin</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Lượt sử dụng trong ngày:</strong> Tự động xóa sau <strong>24 giờ</strong>.
            </li>
            <li>
              <strong>Thông tin đơn hàng &amp; giao dịch:</strong> Lưu tạm thời từ <strong>7 đến 90 ngày</strong> để theo dõi
              trạng thái, đối soát và hỗ trợ giải quyết khiếu nại tài chính nếu có.
            </li>
            <li>
              <strong>Thông tin tài khoản:</strong> Được lưu trong suốt thời gian bạn sử dụng dịch vụ, hoặc cho đến khi bạn
              yêu cầu xóa tài khoản.
            </li>
            <li>
              <strong>Nội dung bạn nhập cho AI:</strong> Chỉ dùng để trả lời ngay lúc đó, chúng tôi không lưu trữ lâu dài nội
              dung này trên hệ thống.
            </li>
          </ul>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">4. Chia sẻ thông tin với đối tác</h2>
          <p>Chúng tôi chỉ chia sẻ thông tin ở mức cần thiết nhất để dịch vụ hoạt động trơn tru:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Đối tác thanh toán (SePay):</strong> Hỗ trợ tạo mã chuyển khoản VietQR và tự động báo về hệ thống khi
              bạn chuyển khoản thành công để mở khóa gói dịch vụ.
            </li>
            <li>
              <strong>Đối tác đăng nhập &amp; hạ tầng lưu trữ:</strong> Hỗ trợ bạn đăng nhập nhanh bằng Google/Email và vận
              hành hệ thống ổn định.
            </li>
            <li>
              <strong>Đối tác trí tuệ nhân tạo (Google Gemini):</strong> Tiếp nhận nội dung bạn nhập để tạo ra câu trả lời
              cho các tính năng AI.
            </li>
          </ul>
          <p>Chúng tôi cam kết không bán, cho thuê hay chia sẻ thông tin cá nhân của bạn cho bất kỳ bên nào khác vì mục đích quảng cáo.</p>

          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">5. Bảo mật &amp; Quyền của bạn</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Mọi thông tin trao đổi giữa thiết bị của bạn và hệ thống đều được mã hóa an toàn; các thông tin nhạy cảm của hệ thống được bảo vệ nghiêm ngặt trên máy chủ.</li>
            <li>Mọi giao dịch thanh toán đều được kiểm tra và xác thực chặt chẽ để tránh sai sót hoặc cộng nhầm gói.</li>
            <li>Bạn có toàn quyền yêu cầu xem lại, chỉnh sửa hoặc xóa vĩnh viễn tài khoản và dữ liệu của mình thông qua trang <Link href="/lien-he" className="text-blue-600 hover:underline">Liên hệ</Link>.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
