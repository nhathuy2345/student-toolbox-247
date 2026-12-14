"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  PenLine,
  Quote,
  Sparkles,
  Timer,
  FileText,
  Search,
  ArrowRight,
  Layers,
  CheckCircle2,
  Calculator,
  Clock,
  Presentation,
  Network,
  Languages,
  FileStack,
  Wand2,
  Bug,
  Video,
  Camera,
} from "lucide-react";

type Category = "all" | "writing" | "study" | "document" | "utility";

const tools = [
  {
    name: "Giải thích Code & Sửa lỗi",
    desc: "Dán code lỗi kèm log compiler, AI chỉ ra dòng lỗi và sửa giúp bạn.",
    icon: Bug,
    href: "/sua-code",
    category: "study",
    badge: "Mới",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "group-hover:border-rose-500/50",
  },
  {
    name: "Tóm tắt Video YouTube",
    desc: "Ghi chú ôn thi từ bài giảng: ý chính, dàn ý, mốc tua video và quiz.",
    icon: Video,
    href: "/tom-tat-youtube",
    category: "study",
    badge: "Mới",
    color: "text-red-500",
    bg: "bg-red-500/10",
    border: "group-hover:border-red-500/50",
  },
  {
    name: "Ảnh bảng / Slide → Ghi chú",
    desc: "Bóc tách chữ từ ảnh chụp bảng/slide thành Markdown & giải thích công thức.",
    icon: Camera,
    href: "/ocr-ghi-chu",
    category: "document",
    badge: "Mới",
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    border: "group-hover:border-violet-500/50",
  },
  {
    name: "Kiểm tra Đạo văn",
    desc: "So khớp văn bản với hàng ngàn nguồn trên Internet.",
    icon: ShieldCheck,
    href: "/dao-van",
    category: "writing",
    badge: "Phổ biến",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "group-hover:border-blue-500/50",
  },
  {
    name: "Ghi chú thông minh",
    desc: "Tạo, quản lý và tóm tắt ghi chú bằng sức mạnh AI.",
    icon: PenLine,
    href: "/ghi-chu",
    category: "writing",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "group-hover:border-emerald-500/50",
  },
  {
    name: "Tạo Trích dẫn",
    desc: "Tự động tạo trích dẫn chuẩn APA, MLA, IEEE.",
    icon: Quote,
    href: "/trich-dan",
    category: "writing",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    border: "group-hover:border-purple-500/50",
  },
  {
    name: "Trợ lý AI",
    desc: "Hỏi đáp, viết lại đoạn văn và dịch thuật đa ngôn ngữ.",
    icon: Sparkles,
    href: "/tro-ly-ai",
    category: "writing",
    badge: "AI",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    border: "group-hover:border-amber-500/50",
  },
  {
    name: "Học Tiếng Trung",
    desc: "Tra từ & phân tích chữ Hán, luyện viết ô Mễ và luyện nghe Quiz.",
    icon: Languages,
    href: "/hoc-tieng-trung",
    category: "study",
    badge: "Mới",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "group-hover:border-rose-500/50",
  },
  {
    name: "Tạo Flashcard Tự động",
    desc: "Biến ghi chú hoặc từ vựng thành bộ thẻ ghi nhớ ôn tập nhanh.",
    icon: Layers,
    href: "/flashcard",
    category: "study",
    badge: "Mới",
    color: "text-indigo-500",
    bg: "bg-indigo-500/10",
    border: "group-hover:border-indigo-500/50",
  },
  {
    name: "Tạo Đề Trắc nghiệm",
    desc: "Dán nội dung bài giảng để sinh câu hỏi ôn thi có giải thích.",
    icon: CheckCircle2,
    href: "/tao-quiz",
    category: "study",
    badge: "Mới",
    color: "text-teal-500",
    bg: "bg-teal-500/10",
    border: "group-hover:border-teal-500/50",
  },
  {
    name: "Sơ đồ Tư duy AI",
    desc: "Chuyển dàn ý tiểu luận hoặc kiến thức chương thành sơ đồ cây.",
    icon: Network,
    href: "/mindmap",
    category: "study",
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    border: "group-hover:border-violet-500/50",
  },
  {
    name: "Phân tích Từ vựng Anh ngữ",
    desc: "Lọc từ vựng học thuật theo cấp độ CEFR, phiên âm và ví dụ.",
    icon: Languages,
    href: "/tu-vung-ai",
    category: "study",
    color: "text-sky-500",
    bg: "bg-sky-500/10",
    border: "group-hover:border-sky-500/50",
  },
  {
    name: "Chuyển PDF sang Text",
    desc: "Bóc tách văn bản từ file PDF nhanh chóng.",
    icon: FileText,
    href: "/pdf-to-text",
    category: "document",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    border: "group-hover:border-cyan-500/50",
  },
  {
    name: "Gộp & Tách File PDF",
    desc: "Ghép tài liệu nhóm hoặc cắt riêng từng chương sách để in ấn.",
    icon: FileStack,
    href: "/pdf-tools",
    category: "document",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    border: "group-hover:border-orange-500/50",
  },
  {
    name: "Tạo Dàn ý Slide",
    desc: "Xây dựng cấu trúc bài thuyết trình và gợi ý nội dung từng slide.",
    icon: Presentation,
    href: "/tao-slide",
    category: "document",
    color: "text-fuchsia-500",
    bg: "bg-fuchsia-500/10",
    border: "group-hover:border-fuchsia-500/50",
  },
  {
    name: "Tính điểm GPA & Mục tiêu",
    desc: "Tính điểm trung bình hệ 4/10 và dự đoán điểm thi cuối kỳ cần đạt.",
    icon: Calculator,
    href: "/tinh-gpa",
    category: "utility",
    color: "text-emerald-600",
    bg: "bg-emerald-600/10",
    border: "group-hover:border-emerald-600/50",
  },
  {
    name: "Đếm từ & Thời gian",
    desc: "Đếm số từ, ký tự và tính thời gian đọc văn bản.",
    icon: Timer,
    href: "/dem-tu",
    category: "utility",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "group-hover:border-rose-500/50",
  },
  {
    name: "Đồng hồ Pomodoro",
    desc: "Quản lý phiên học tập trung sâu kèm danh sách việc cần làm.",
    icon: Clock,
    href: "/pomodoro",
    category: "utility",
    color: "text-amber-600",
    bg: "bg-amber-600/10",
    border: "group-hover:border-amber-600/50",
  },{
    name: "Tạo CV Chuẩn ATS",
    desc: "15 mẫu CV đẹp, AI viết nội dung tự động, xem trước trực tiếp và xuất PDF chuẩn ATS.",
    icon: FileText,
    href: "/tao-cv",
    category: "utility",
    color: "text-blue-600",
    bg: "bg-blue-600/10",
    border: "group-hover:border-blue-600/50",
  },
  { 
    name: "Trợ lý Viết lách", 
    desc: "Viết lại câu, sửa lỗi và chuyển văn phong học thuật.", 
    icon: Wand2, 
    href: "/viet-lach", 
    color: "text-indigo-500", 
    bg: "bg-indigo-500/10",
    border: "group-hover:border-indigo-500/50"
  },
];

const categories: { id: Category; label: string }[] = [
  { id: "all", label: `Tất cả (${tools.length})` },
  { id: "writing", label: "Viết lách & AI" },
  { id: "study", label: "Ôn tập & Thi cử" },
  { id: "document", label: "Tài liệu & PDF" },
  { id: "utility", label: "Quản lý & Tính điểm" },
];

export function ToolsSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("all");
  const [disabledHrefs, setDisabledHrefs] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/admin/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tools) {
          const disabled = new Set<string>(
            data.tools
              .filter((t: { href: string; enabled: boolean }) => !t.enabled)
              .map((t: { href: string }) => t.href)
          );
          setDisabledHrefs(disabled);
        }
      })
      .catch(() => {});
  }, []);

  const filteredTools = tools.filter((tool) => {
    if (disabledHrefs.has(tool.href)) return false;
    const matchesCategory =
      selectedCategory === "all" || tool.category === selectedCategory;
    const matchesSearch =
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.desc.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <>
      {/* THANH TÌM KIẾM */}
      <div className="max-w-md mx-auto relative group mb-10">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
          <Search size={20} />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm công cụ (VD: Tạo trích dẫn, GPA...)"
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white"
        />
      </div>

      {/* BỘ LỌC DANH MỤC */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
        {categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* GRID CÁC CÔNG CỤ */}
      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link key={tool.name} href={tool.href}>
                <div
                  className={`group relative h-full p-6 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-black/50 transition-all duration-300 transform hover:-translate-y-1 overflow-hidden ${tool.border}`}
                >
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 opacity-20 blur-3xl rounded-full translate-x-10 -translate-y-10 transition-transform duration-500 group-hover:scale-150 ${tool.bg}`}
                  ></div>

                  <div className="relative flex items-start justify-between mb-6">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${tool.bg} ${tool.color}`}
                    >
                      <Icon size={24} strokeWidth={2} />
                    </div>
                    {tool.badge && (
                      <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                        {tool.badge}
                      </span>
                    )}
                  </div>

                  <div className="relative">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between">
                      {tool.name}
                      <ArrowRight
                        size={18}
                        className="opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 text-slate-400"
                      />
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      {tool.desc}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 dark:text-slate-400">
            Không tìm thấy công cụ nào khớp với từ khóa{" "}
            <span className="font-semibold text-slate-900 dark:text-white">
              &quot;{searchQuery}&quot;
            </span>
            .
          </p>
        </div>
      )}
    </>
  );
}