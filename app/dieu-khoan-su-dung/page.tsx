import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-8 md:p-12 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 mb-8 hover:underline">
          <ArrowLeft size={16} /> Quay lại trang chủ
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
          <Scale className="text-purple-500" size={32} /> Điều khoản Sử dụng
        </h1>
        <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 space-y-4">
          <p>Bằng việc sử dụng Student Toolbox 247, bạn đồng ý với các điều khoản sau đây.</p>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">1. Mục đích sử dụng</h2>
          <p>Các công cụ của chúng tôi được thiết kế để hỗ trợ việc học tập. Bạn không được sử dụng các công cụ AI để tạo ra nội dung vi phạm pháp luật, đồi trụy, hoặc gây hại cho người khác.</p>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 mt-8">2. Giới hạn trách nhiệm</h2>
          <p>Kết quả do AI trả về (như tạo Quiz, tóm tắt văn bản) chỉ mang tính chất tham khảo. Chúng tôi không chịu trách nhiệm về tính chính xác tuyệt đối của nội dung do AI tạo ra.</p>
        </div>
      </div>
    </div>
  );
}