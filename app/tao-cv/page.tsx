"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Sparkles,
  Download,
  Plus,
  Trash2,
  LayoutTemplate,
  ZoomIn,
  ZoomOut,
  ImagePlus,
} from "lucide-react";
import {
  CV_TEMPLATES,
  DEFAULT_CV_DATA,
  THEME_COLORS,
  CVData,
} from "@/lib/cv-templates";
import CVPreview from "@/app/components/cv/CVPreview";

export default function TaoCVPage() {
  const [cvData, setCvData] = useState<CVData>(DEFAULT_CV_DATA);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(CV_TEMPLATES[0].id);
  const [customColor, setCustomColor] = useState<string>("");
  const [customAccentBg, setCustomAccentBg] = useState<string>("");
  const [showTemplateDrawer, setShowTemplateDrawer] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(0.76);
  const [skillInput, setSkillInput] = useState("");
  const [langInput, setLangInput] = useState("");
  const [loadingAI, setLoadingAI] = useState<string | null>(null);
  const [aiQuota, setAiQuota] = useState<{ remaining: number; limit: number } | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");

  const selectedTemplate =
    CV_TEMPLATES.find((t) => t.id === selectedTemplateId) || CV_TEMPLATES[0];

  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id);
    setCustomColor("");
    setCustomAccentBg("");
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCvData((prev) => ({
        ...prev,
        avatarUrl: reader.result as string,
        showAvatar: true,
      }));
    };
    reader.readAsDataURL(file);
  };

  const generateWithAI = async (
    type: "summary" | "experience" | "project",
    rawInput: string,
    context?: string,
    targetId?: string
  ) => {
    const key = targetId || type;
    setLoadingAI(key);
    try {
      const res = await fetch("/api/tao-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          jobTitle: cvData.jobTitle,
          rawInput,
          context,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Có lỗi xảy ra khi gọi AI.");
        return;
      }

      if (typeof data.remaining === "number" && typeof data.limit === "number") {
        setAiQuota({ remaining: data.remaining, limit: data.limit });
      }

      if (type === "summary") {
        setCvData((prev) => ({ ...prev, summary: data.result }));
      } else if (type === "experience" && targetId) {
        setCvData((prev) => ({
          ...prev,
          experiences: prev.experiences.map((item) =>
            item.id === targetId ? { ...item, description: data.result } : item
          ),
        }));
      } else if (type === "project" && targetId) {
        setCvData((prev) => ({
          ...prev,
          projects: prev.projects.map((item) =>
            item.id === targetId ? { ...item, description: data.result } : item
          ),
        }));
      }
    } catch {
      alert("Lỗi kết nối máy chủ AI.");
    } finally {
      setLoadingAI(null);
    }
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !cvData.skills.includes(trimmed)) {
      setCvData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
      setSkillInput("");
    }
  };

  const addLanguage = () => {
    const trimmed = langInput.trim();
    if (trimmed && !cvData.languages.includes(trimmed)) {
      setCvData((prev) => ({ ...prev, languages: [...prev.languages, trimmed] }));
      setLangInput("");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #cv-print-area,
          #cv-print-area * {
            visibility: visible;
          }
          #cv-print-area {
            position: fixed;
            left: 0;
            top: 0;
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: A4;
            margin: 0;
          }
        }
      `}</style>

      {/* TOP BAR */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
          >
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-sky-500/25">
              <FileText size={16} />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-slate-900 text-sm block leading-tight">
                CV Builder ATS
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Thiết kế chuẩn tuyển dụng
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto py-1">
          <button
            onClick={() => setShowTemplateDrawer(!showTemplateDrawer)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              showTemplateDrawer
                ? "bg-sky-50 border-sky-300 text-sky-700"
                : "bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <LayoutTemplate size={15} className="text-sky-500" />
            {selectedTemplate.name} (15 mẫu)
          </button>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80">
            {THEME_COLORS.map((c) => {
              const active = (customColor || selectedTemplate.primaryColor) === c.hex;
              return (
                <button
                  key={c.hex}
                  title={c.name}
                  onClick={() => {
                    setCustomColor(c.hex);
                    setCustomAccentBg(c.bg);
                  }}
                  className={`w-4 h-4 rounded-full transition cursor-pointer ${
                    active ? "scale-125 ring-2 ring-offset-1 ring-slate-400" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>

          {aiQuota && (
            <div className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200/80 text-violet-700 text-xs font-semibold whitespace-nowrap">
              <Sparkles size={13} />
              <span>
                AI: {aiQuota.remaining}/{aiQuota.limit} lượt
              </span>
            </div>
          )}
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-sky-500/25 transition cursor-pointer whitespace-nowrap"
        >
          <Download size={16} />
          Tải PDF
        </button>
      </header>

      {/* MOBILE TAB SWITCHER */}
      <div className="lg:hidden sticky top-16 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-2 flex gap-2">
        <button
          onClick={() => setMobileTab("edit")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            mobileTab === "edit"
              ? "bg-sky-500 text-white shadow-xs"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Chỉnh sửa nội dung
        </button>
        <button
          onClick={() => setMobileTab("preview")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            mobileTab === "preview"
              ? "bg-sky-500 text-white shadow-xs"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          Xem trước CV
        </button>
      </div>

      {/* NGĂN CHỌN 15 MẪU CV */}
      {showTemplateDrawer && (
        <div className="bg-white border-b border-slate-200/80 px-6 py-4 shadow-xs">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Chọn 1 trong 15 mẫu thiết kế CV chuẩn ATS
              </p>
              <button
                onClick={() => setShowTemplateDrawer(false)}
                className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {CV_TEMPLATES.map((tpl) => {
                const isSelected = tpl.id === selectedTemplateId;
                return (
                  <button
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? "border-sky-500 bg-sky-50/60 ring-1 ring-sky-500/20"
                        : "border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {tpl.name}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: tpl.primaryColor }}
                      />
                    </div>
                    <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200/70 text-slate-500">
                      {tpl.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MAIN 2 CỘT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CỘT TRÁI: FORM NHẬP LIỆU */}
        <div className="lg:col-span-5 space-y-4">
          {/* 1. Thông tin cá nhân */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">1. Thông tin cá nhân</h2>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cvData.showAvatar}
                    onChange={(e) => setCvData({ ...cvData, showAvatar: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Avatar
                </label>
                <label className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 cursor-pointer">
                  <ImagePlus size={14} />
                  Tải ảnh
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-slate-500">Họ và tên</label>
                <input
                  value={cvData.fullName}
                  onChange={(e) => setCvData({ ...cvData, fullName: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">Vị trí ứng tuyển</label>
                <input
                  value={cvData.jobTitle}
                  onChange={(e) => setCvData({ ...cvData, jobTitle: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">Email</label>
                <input
                  value={cvData.email}
                  onChange={(e) => setCvData({ ...cvData, email: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">Số điện thoại</label>
                <input
                  value={cvData.phone}
                  onChange={(e) => setCvData({ ...cvData, phone: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">Địa chỉ</label>
                <input
                  value={cvData.address}
                  onChange={(e) => setCvData({ ...cvData, address: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">GitHub / LinkedIn</label>
                <input
                  value={cvData.linkedin}
                  onChange={(e) => setCvData({ ...cvData, linkedin: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          </section>

          {/* 2. Tóm tắt bản thân */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">2. Tóm tắt bản thân</h2>
              <button
                onClick={() => generateWithAI("summary", cvData.summary)}
                disabled={loadingAI === "summary"}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition cursor-pointer"
              >
                <Sparkles size={13} />
                {loadingAI === "summary" ? "Đang viết..." : "AI viết tự động"}
              </button>
            </div>
            <textarea
              rows={3}
              value={cvData.summary}
              onChange={(e) => setCvData({ ...cvData, summary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-sm leading-relaxed focus:bg-white focus:outline-none focus:border-sky-400"
            />
          </section>

          {/* 3. Kinh nghiệm làm việc */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">3. Kinh nghiệm làm việc</h2>
              <button
                onClick={() =>
                  setCvData({
                    ...cvData,
                    experiences: [
                      ...cvData.experiences,
                      { id: Date.now().toString(), role: "", company: "", period: "", description: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus size={14} /> Thêm mục
              </button>
            </div>

            {cvData.experiences.map((exp) => (
              <div key={exp.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    placeholder="Vị trí công việc"
                    value={exp.role}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        experiences: cvData.experiences.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <button
                    onClick={() =>
                      setCvData({
                        ...cvData,
                        experiences: cvData.experiences.filter((x) => x.id !== exp.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Công ty / Tổ chức"
                    value={exp.company}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        experiences: cvData.experiences.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <input
                    placeholder="Thời gian (06/2026 - Nay)"
                    value={exp.period}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        experiences: cvData.experiences.map((x) =>
                          x.id === exp.id ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[11px] text-slate-400">Mô tả kết quả</span>
                  <button
                    onClick={() => generateWithAI("experience", exp.description, exp.company, exp.id)}
                    disabled={loadingAI === exp.id}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-600 hover:bg-sky-100 cursor-pointer"
                  >
                    <Sparkles size={11} />
                    {loadingAI === exp.id ? "Đang tối ưu..." : "AI viết chuẩn ATS"}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={exp.description}
                  onChange={(e) =>
                    setCvData({
                      ...cvData,
                      experiences: cvData.experiences.map((x) =>
                        x.id === exp.id ? { ...x, description: e.target.value } : x
                      ),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200/80 text-xs leading-relaxed focus:outline-none focus:border-sky-400"
                />
              </div>
            ))}
          </section>

          {/* 4. Dự án nổi bật */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">4. Dự án nổi bật</h2>
              <button
                onClick={() =>
                  setCvData({
                    ...cvData,
                    projects: [
                      ...cvData.projects,
                      { id: Date.now().toString(), name: "", role: "", period: "", description: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus size={14} /> Thêm dự án
              </button>
            </div>

            {cvData.projects.map((proj) => (
              <div key={proj.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    placeholder="Tên dự án & Công nghệ"
                    value={proj.name}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        projects: cvData.projects.map((x) =>
                          x.id === proj.id ? { ...x, name: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <button
                    onClick={() =>
                      setCvData({
                        ...cvData,
                        projects: cvData.projects.filter((x) => x.id !== proj.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Vai trò"
                    value={proj.role}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        projects: cvData.projects.map((x) =>
                          x.id === proj.id ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <input
                    placeholder="Năm thực hiện"
                    value={proj.period}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        projects: cvData.projects.map((x) =>
                          x.id === proj.id ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[11px] text-slate-400">Mô tả dự án</span>
                  <button
                    onClick={() => generateWithAI("project", proj.description, proj.name, proj.id)}
                    disabled={loadingAI === proj.id}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-600 hover:bg-sky-100 cursor-pointer"
                  >
                    <Sparkles size={11} />
                    {loadingAI === proj.id ? "Đang viết..." : "AI viết mô tả"}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) =>
                    setCvData({
                      ...cvData,
                      projects: cvData.projects.map((x) =>
                        x.id === proj.id ? { ...x, description: e.target.value } : x
                      ),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200/80 text-xs leading-relaxed focus:outline-none focus:border-sky-400"
                />
              </div>
            ))}
          </section>

          {/* 5. Học vấn */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">5. Học vấn</h2>
              <button
                onClick={() =>
                  setCvData({
                    ...cvData,
                    educations: [
                      ...cvData.educations,
                      { id: Date.now().toString(), school: "", degree: "", period: "", gpa: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus size={14} /> Thêm trường
              </button>
            </div>
            {cvData.educations.map((edu) => (
              <div key={edu.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                <input
                  placeholder="Tên trường Đại học / Cao đẳng"
                  value={edu.school}
                  onChange={(e) =>
                    setCvData({
                      ...cvData,
                      educations: cvData.educations.map((x) =>
                        x.id === edu.id ? { ...x, school: e.target.value } : x
                      ),
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                />
                <input
                  placeholder="Chuyên ngành"
                  value={edu.degree}
                  onChange={(e) =>
                    setCvData({
                      ...cvData,
                      educations: cvData.educations.map((x) =>
                        x.id === edu.id ? { ...x, degree: e.target.value } : x
                      ),
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Niên khóa"
                    value={edu.period}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        educations: cvData.educations.map((x) =>
                          x.id === edu.id ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <input
                    placeholder="GPA"
                    value={edu.gpa}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        educations: cvData.educations.map((x) =>
                          x.id === edu.id ? { ...x, gpa: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            ))}
          </section>

          {/* 6. Kỹ năng & Ngoại ngữ */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-800">6. Kỹ năng chuyên môn</h2>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addSkill()}
                  placeholder="VD: React, Docker, Figma..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs focus:bg-white focus:outline-none focus:border-sky-400"
                />
                <button
                  onClick={addSkill}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-600 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  Thêm
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cvData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    {skill}
                    <button
                      onClick={() =>
                        setCvData({ ...cvData, skills: cvData.skills.filter((s) => s !== skill) })
                      }
                      className="text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-700">Ngoại ngữ</h3>
              <div className="flex gap-2">
                <input
                  value={langInput}
                  onChange={(e) => setLangInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addLanguage()}
                  placeholder="VD: Tiếng Anh — IELTS 7.0"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs focus:bg-white focus:outline-none focus:border-sky-400"
                />
                <button
                  onClick={addLanguage}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-600 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  Thêm
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cvData.languages.map((lang) => (
                  <span
                    key={lang}
                    className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium flex items-center gap-1.5"
                  >
                    {lang}
                    <button
                      onClick={() =>
                        setCvData({
                          ...cvData,
                          languages: cvData.languages.filter((l) => l !== lang),
                        })
                      }
                      className="text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 7. Chứng chỉ & Giải thưởng */}
          <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">7. Chứng chỉ & Giải thưởng</h2>
              <button
                onClick={() =>
                  setCvData({
                    ...cvData,
                    certificates: [
                      ...cvData.certificates,
                      { id: Date.now().toString(), name: "", issuer: "", year: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus size={14} /> Thêm chứng chỉ
              </button>
            </div>
            {cvData.certificates.map((cert) => (
              <div key={cert.id} className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    placeholder="Tên chứng chỉ / Giải thưởng"
                    value={cert.name}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        certificates: cvData.certificates.map((x) =>
                          x.id === cert.id ? { ...x, name: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <button
                    onClick={() =>
                      setCvData({
                        ...cvData,
                        certificates: cvData.certificates.filter((x) => x.id !== cert.id),
                      })
                    }
                    className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    placeholder="Đơn vị cấp"
                    value={cert.issuer}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        certificates: cvData.certificates.map((x) =>
                          x.id === cert.id ? { ...x, issuer: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                  <input
                    placeholder="Năm"
                    value={cert.year}
                    onChange={(e) =>
                      setCvData({
                        ...cvData,
                        certificates: cvData.certificates.map((x) =>
                          x.id === cert.id ? { ...x, year: e.target.value } : x
                        ),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* CỘT PHẢI: KHUNG XEM TRƯỚC TỜ GIẤY A4 STICKY */}
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
          <div className="flex items-center justify-between bg-white border border-slate-200/80 rounded-xl px-4 py-2 text-xs text-slate-500 shadow-xs">
            <span>Xem trước bản in A4 (Chuẩn ATS)</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.07).toFixed(2)))}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <ZoomOut size={15} />
              </button>
              <span className="font-semibold text-slate-700 w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1, +(z + 0.07).toFixed(2)))}
                className="p-1 rounded hover:bg-slate-100 cursor-pointer"
              >
                <ZoomIn size={15} />
              </button>
            </div>
          </div>

          <div className="bg-slate-200/50 border border-slate-200/80 rounded-2xl p-4 sm:p-6 overflow-auto max-h-[calc(100vh-145px)] flex justify-center">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
              }}
            >
              <CVPreview
                data={cvData}
                template={selectedTemplate}
                customColor={customColor}
                customAccentBg={customAccentBg}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}