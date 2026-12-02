import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-8 md:p-12 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 mb-8 hover:underline">
          <ArrowLeft size={16} /> Quay lại trang chủ
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <ShieldCheck className="text-emerald-500" size={32} /> Chính sách Bảo mật
        </h1>
        <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 space-y-4">
          <p>Chào mừng bạn đến với Student Toolbox 247. Chúng tôi cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của bạn.</p>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">1. Thu thập thông tin</h2>
          <p>Chúng tôi chỉ thu thập các thông tin cần thiết để cung cấp dịch vụ, bao gồm: Địa chỉ email (khi đăng nhập bằng Google) và nội dung văn bản bạn tải lên (để xử lý qua AI).</p>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">2. Bảo mật dữ liệu</h2>
          <p>Mọi dữ liệu tải lên các công cụ như PDF hay Flashcard đều được xử lý trực tiếp trên trình duyệt của bạn (Client-side). Chúng tôi không lưu trữ lại các file này trên máy chủ. Văn bản gửi tới AI được bảo mật qua kết nối mã hóa HTTPS.</p>
        </div>
      </div>
    </div>
  );
}