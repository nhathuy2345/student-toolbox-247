"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Sparkles,
  X,
  ArrowRight,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  Video,
  Camera,
  Bug,
  Layers,
} from "lucide-react";
import Link from "next/link";

const SNOOZE_KEY = "st_promo_snooze_until_v1";
const SNOOZE_DURATION_MS = 15 * 60 * 1000; // 15 phút

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function isSnoozed() {
  try {
    const snoozeUntil = Number(localStorage.getItem(SNOOZE_KEY) || "0");
    return Date.now() < snoozeUntil;
  } catch {
    return false;
  }
}

const SLIDES = [
  {
    icon: Bug,
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    title: "Giải thích Code & Sửa lỗi tức thì",
    desc: "Dán code lỗi kèm log compiler, AI chỉ ra dòng lỗi và đề xuất cách sửa chi tiết.",
  },
  {
    icon: Video,
    color: "text-red-500",
    bg: "bg-red-500/10",
    title: "Tóm tắt Video YouTube & Tạo Quiz",
    desc: "Tự động lấy transcript, chia mốc thời gian và tạo câu hỏi ôn tập nhanh chóng.",
  },
  {
    icon: Camera,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    title: "Ảnh bảng / Slide → Ghi chú Markdown",
    desc: "Bóc tách chữ từ ảnh chụp bài giảng và giải thích công thức trực quan.",
  },
  {
    icon: ShieldCheck,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    title: "Kiểm tra Đạo văn & Trích dẫn chuẩn",
    desc: "So khớp văn bản và tự động tạo trích dẫn chuẩn APA, MLA, IEEE.",
  },
  {
    icon: Layers,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    title: "Flashcard & Ôn tập thông minh",
    desc: "Ghi nhớ từ vựng, kiến thức trọng tâm hiệu quả với lộ trình lặp lại ngắt quãng.",
  },
];

const PLAN_HIGHLIGHTS = [
  {
    name: "Gói Basic",
    badge: "Hiện tại",
    features: [
      "Truy cập các công cụ học tập cơ bản",
      "Giới hạn lượt dùng AI mỗi ngày",
    ],
  },
  {
    name: "Gói Pro / Premium",
    badge: "Khuyên dùng",
    features: [
      "Mở khóa toàn bộ công cụ AI nâng cao",
      "Không giới hạn lượt tạo & xử lý tài liệu",
      "Ưu tiên tốc độ phản hồi nhanh hơn",
    ],
  },
];

export function PromoBanner() {
  const { user, isLoaded } = useUser();
  const [dismissed, setDismissed] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const snoozed = useSyncExternalStore(
    subscribeToStorage,
    isSnoozed,
    () => false,
  );
  const plan = (user?.publicMetadata?.plan as string) || "free";
  const visible =
    isLoaded &&
    plan !== "pro" &&
    plan !== "premium" &&
    !snoozed &&
    !dismissed;

  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  const handleClose = () => {
    setDismissed(true);
  };

  const handleSnooze15m = () => {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DURATION_MS));
    } catch {
      // Bỏ qua nếu không ghi được localStorage
    }
    setDismissed(true);
  };

  const currentSlide = SLIDES[slideIndex];
  const SlideIcon = currentSlide.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-linear-to-r from-violet-600 via-indigo-600 to-blue-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <Sparkles size={17} className="text-amber-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold leading-tight">
                Khám phá Student Toolbox 247
              </h2>
              <p className="text-[11px] sm:text-xs text-white/80">
                Trợ lý học tập toàn diện dành cho sinh viên
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSnooze15m}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition cursor-pointer"
              title="Tạm ẩn thông báo này trong 15 phút"
            >
              <Clock size={13} />
              <span>Tắt 15 phút</span>
            </button>
            <button
              onClick={handleClose}
              aria-label="Đóng quảng cáo"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white/90 hover:text-white transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Slideshow lợi ích công cụ */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Lợi ích nổi bật ({slideIndex + 1}/{SLIDES.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() =>
                    setSlideIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
                  }
                  aria-label="Slide trước"
                  className="p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  onClick={() => setSlideIndex((prev) => (prev + 1) % SLIDES.length)}
                  aria-label="Slide tiếp theo"
                  className="p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition cursor-pointer"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3.5 min-h-[56px]">
              <div
                className={`w-10 h-10 rounded-xl ${currentSlide.bg} flex items-center justify-center shrink-0`}
              >
                <SlideIcon size={20} className={currentSlide.color} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {currentSlide.title}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {currentSlide.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-3">
              {SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Chuyển đến slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIndex
                      ? "w-5 bg-indigo-600 dark:bg-indigo-400"
                      : "w-1.5 bg-zinc-300 dark:bg-zinc-700"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Tiện ích các gói hiện hành */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PLAN_HIGHLIGHTS.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 bg-white dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {item.name}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      item.badge === "Khuyên dùng"
                        ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {item.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-1.5 text-xs text-zinc-600 dark:text-zinc-400"
                    >
                      <CheckCircle2
                        size={13}
                        className="text-emerald-500 shrink-0 mt-0.5"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Footer CTA */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={handleClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Để sau
            </button>
            <Link
              href="/nang-cap"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              Xem các gói nâng cấp <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
