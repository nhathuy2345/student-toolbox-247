import Link from "next/link";
import { ArrowLeft, Mail, Phone, MapPin } from "lucide-react";

export default function Contact() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] py-16 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 p-8 md:p-12 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 mb-8 hover:underline">
          <ArrowLeft size={16} /> Quay lại trang chủ
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-3">
          <Mail className="text-blue-500" size={32} /> Liên hệ Hỗ trợ
        </h1>
        
        <p className="text-slate-600 dark:text-slate-400 mb-8">
          Nếu bạn có bất kỳ câu hỏi, góp ý, hoặc báo cáo lỗi nào trong quá trình sử dụng, vui lòng liên hệ với chúng tôi qua:
        </p>

        <div className="space-y-4">
          <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
            <Mail className="text-blue-500" />
            <div>
              <p className="text-sm font-semibold text-slate-500">Email</p>
              <p className="font-medium text-slate-800 dark:text-white">khotienich247support@gmail.com</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
            <MapPin className="text-rose-500" />
            <div>
              <p className="text-sm font-semibold text-slate-500">Địa chỉ</p>
              <p className="font-medium text-slate-800 dark:text-white">Thành Phố Hồ Chí Minh,Việt Nam</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}