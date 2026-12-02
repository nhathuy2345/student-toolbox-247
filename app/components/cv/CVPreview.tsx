"use client";

import React from "react";
import Image from "next/image";
import { Mail, Phone, MapPin, Globe } from "lucide-react";
import { CVData, CVTemplateConfig } from "@/lib/cv-templates";

interface CVPreviewProps {
  data: CVData;
  template: CVTemplateConfig;
  customColor?: string;
  customAccentBg?: string;
}

function AvatarOrMonogram({
  data,
  primaryColor,
  inverse = false,
}: {
  data: CVData;
  primaryColor: string;
  inverse?: boolean;
}) {
  if (!data.showAvatar) return null;
  if (data.avatarUrl) {
    return (
      <Image
        src={data.avatarUrl}
        alt={data.fullName}
        width={64}
        height={64}
        unoptimized
        className="w-16 h-16 rounded-full object-cover shrink-0 border-2"
        style={{ borderColor: inverse ? "#ffffff" : primaryColor }}
      />
    );
  }
  const initialLetter = (data.fullName || "A").trim().charAt(0).toUpperCase();
  return (
    <div
      className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold shrink-0 shadow-xs"
      style={{
        backgroundColor: inverse ? "#ffffff" : primaryColor,
        color: inverse ? primaryColor : "#ffffff",
      }}
    >
      {initialLetter}
    </div>
  );
}

function SectionTitle({ title, primaryColor }: { title: string; primaryColor: string }) {
  return (
    <h2
      className="text-[11px] font-extrabold uppercase tracking-wider pb-1 mb-2.5 border-b"
      style={{ color: primaryColor, borderColor: `${primaryColor}40` }}
    >
      {title}
    </h2>
  );
}

function PeriodBadge({ text }: { text: string }) {
  return text ? (
    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
      {text}
    </span>
  ) : null;
}

function SkillPill({
  label,
  pillStyle,
  primaryColor,
  accentBg,
}: {
  label: string;
  pillStyle: CVTemplateConfig["pillStyle"];
  primaryColor: string;
  accentBg: string;
}) {
  if (pillStyle === "outline") {
    return (
      <span
        className="text-[10.5px] font-medium px-2.5 py-0.5 rounded-md border bg-white"
        style={{ borderColor: `${primaryColor}45`, color: primaryColor }}
      >
        {label}
      </span>
    );
  }
  return (
    <span
      className="text-[10.5px] font-medium px-2.5 py-0.5 rounded-md"
      style={{ backgroundColor: accentBg, color: primaryColor }}
    >
      {label}
    </span>
  );
}

export default function CVPreview({
  data,
  template,
  customColor,
  customAccentBg,
}: CVPreviewProps) {
  const primaryColor = customColor || template.primaryColor;
  const accentBg = customAccentBg || template.accentBg;

  const fontClass =
    template.fontFamily === "serif"
      ? "font-serif"
      : template.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  // ==================== LAYOUT 1: CỘT TRÁI PHỦ MÀU ĐẬM (MODERN PURPLE STYLE) ====================
  if (template.layout === "sidebar-solid-left") {
    return (
      <div
        id="cv-print-area"
        className={`bg-white text-slate-800 shadow-xl border border-slate-200/80 mx-auto w-[210mm] min-h-[297mm] grid grid-cols-12 ${fontClass}`}
      >
        {/* Cột trái màu đậm toàn chiều cao */}
        <aside
          className="col-span-4 p-6 text-white flex flex-col gap-5"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="space-y-3">
            <AvatarOrMonogram data={data} primaryColor={primaryColor} inverse />
            <div>
              <h1 className="text-xl font-bold leading-snug">
                {data.fullName || "Họ và tên"}
              </h1>
              <p className="text-xs text-white/85 mt-0.5 font-medium">
                {data.jobTitle || "Vị trí ứng tuyển"}
              </p>
            </div>
          </div>

          {/* Liên hệ */}
          <div className="space-y-2 text-[11px] text-white/90 border-t border-white/20 pt-4">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/75">
              Liên hệ
            </h3>
            {data.email && (
              <div className="flex items-center gap-2 break-all">
                <Mail size={12} className="shrink-0 opacity-80" />
                <span>{data.email}</span>
              </div>
            )}
            {data.phone && (
              <div className="flex items-center gap-2">
                <Phone size={12} className="shrink-0 opacity-80" />
                <span>{data.phone}</span>
              </div>
            )}
            {data.address && (
              <div className="flex items-center gap-2">
                <MapPin size={12} className="shrink-0 opacity-80" />
                <span>{data.address}</span>
              </div>
            )}
            {data.linkedin && (
              <div className="flex items-center gap-2 break-all">
                <Globe size={12} className="shrink-0 opacity-80" />
                <span>{data.linkedin}</span>
              </div>
            )}
          </div>

          {/* Kỹ năng */}
          {data.skills.length > 0 && (
            <div className="space-y-2 border-t border-white/20 pt-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                Kỹ năng
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="text-[10.5px] px-2.5 py-0.5 rounded-md bg-white/15 text-white font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Ngoại ngữ */}
          {data.languages.length > 0 && (
            <div className="space-y-2 border-t border-white/20 pt-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                Ngoại ngữ
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.languages.map((lang, idx) => (
                  <span
                    key={idx}
                    className="text-[10.5px] px-2.5 py-0.5 rounded-md bg-white/15 text-white font-medium"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Học vấn */}
          {data.educations.length > 0 && (
            <div className="space-y-2.5 border-t border-white/20 pt-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                Học vấn
              </h3>
              {data.educations.map((edu) => (
                <div key={edu.id} className="text-[11px] space-y-0.5">
                  <p className="font-bold text-white">{edu.school}</p>
                  <p className="text-white/85">{edu.degree}</p>
                  <p className="text-white/70 text-[10px]">
                    {edu.period} {edu.gpa ? `• GPA: ${edu.gpa}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Cột phải nội dung trắng */}
        <main className="col-span-8 p-7 space-y-5">
          {data.summary && (
            <section>
              <SectionTitle title="Giới thiệu bản thân" primaryColor={primaryColor} />
              <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line">
                {data.summary}
              </p>
            </section>
          )}

          {data.experiences.length > 0 && (
            <section>
              <SectionTitle title="Kinh nghiệm làm việc" primaryColor={primaryColor} />
              <div className="space-y-3.5">
                {data.experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{exp.role}</h3>
                      <PeriodBadge text={exp.period} />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 mb-1">
                      {exp.company}
                    </p>
                    <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line">
                      {exp.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.projects.length > 0 && (
            <section>
              <SectionTitle title="Dự án nổi bật" primaryColor={primaryColor} />
              <div className="space-y-3">
                {data.projects.map((proj) => (
                  <div key={proj.id}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{proj.name}</h3>
                      <PeriodBadge text={proj.period} />
                    </div>
                    {proj.role && (
                      <p className="text-[11px] font-semibold text-slate-500 mb-0.5">
                        {proj.role}
                      </p>
                    )}
                    <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line">
                      {proj.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.certificates.length > 0 && (
            <section>
              <SectionTitle title="Chứng chỉ & Giải thưởng" primaryColor={primaryColor} />
              <div className="space-y-2">
                {data.certificates.map((cert) => (
                  <div key={cert.id} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{cert.name}</p>
                      <p className="text-[11px] text-slate-500">{cert.issuer}</p>
                    </div>
                    <PeriodBadge text={cert.year} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  // ==================== LAYOUT 2 & 3: CLASSIC 1 CỘT / MINIMAL / 2 CỘT NỀN NHẠT ====================
  const renderTopHeader = () => {
    if (template.headerStyle === "banner-bold") {
      return (
        <header
          className="p-7 text-white mb-6 flex items-center justify-between gap-4"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{data.fullName}</h1>
            <p className="text-xs font-medium text-white/90">{data.jobTitle}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/85 pt-1">
              {data.email && <span className="flex items-center gap-1"><Mail size={11} /> {data.email}</span>}
              {data.phone && <span className="flex items-center gap-1"><Phone size={11} /> {data.phone}</span>}
              {data.address && <span className="flex items-center gap-1"><MapPin size={11} /> {data.address}</span>}
              {data.linkedin && <span className="flex items-center gap-1"><Globe size={11} /> {data.linkedin}</span>}
            </div>
          </div>
          <AvatarOrMonogram data={data} primaryColor={primaryColor} inverse />
        </header>
      );
    }

    if (template.headerStyle === "centered-clean") {
      return (
        <header className="text-center pb-5 mb-5 border-b border-slate-200 flex flex-col items-center">
          {data.showAvatar && data.avatarUrl && (
            <div className="mb-2.5">
              <AvatarOrMonogram data={data} primaryColor={primaryColor} />
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {data.fullName}
          </h1>
          <p className="text-xs font-semibold mt-1" style={{ color: primaryColor }}>
            {data.jobTitle}
          </p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 mt-2.5">
            {data.email && <span className="flex items-center gap-1"><Mail size={11} /> {data.email}</span>}
            {data.phone && <span className="flex items-center gap-1"><Phone size={11} /> {data.phone}</span>}
            {data.address && <span className="flex items-center gap-1"><MapPin size={11} /> {data.address}</span>}
            {data.linkedin && <span className="flex items-center gap-1"><Globe size={11} /> {data.linkedin}</span>}
          </div>
        </header>
      );
    }

    // Classic Monogram (Giống mẫu 1 bên trái trong ảnh) hoặc Left Accent
    return (
      <header
        className={`pb-4 mb-5 flex items-center justify-between gap-4 ${
          template.headerStyle === "left-accent"
            ? "pl-4 border-l-4"
            : "border-b-2"
        }`}
        style={{ borderColor: primaryColor }}
      >
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {data.fullName}
          </h1>
          <p className="text-xs font-semibold" style={{ color: primaryColor }}>
            {data.jobTitle}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
            {data.email && <span className="flex items-center gap-1"><Mail size={11} /> {data.email}</span>}
            {data.phone && <span className="flex items-center gap-1"><Phone size={11} /> {data.phone}</span>}
            {data.address && <span className="flex items-center gap-1"><MapPin size={11} /> {data.address}</span>}
            {data.linkedin && <span className="flex items-center gap-1"><Globe size={11} /> {data.linkedin}</span>}
          </div>
        </div>
        <AvatarOrMonogram data={data} primaryColor={primaryColor} />
      </header>
    );
  };

  const renderPrimaryColumn = () => (
    <div className="space-y-4">
      {data.summary && (
        <section>
          <SectionTitle title="Tóm tắt bản thân" primaryColor={primaryColor} />
          <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line">
            {data.summary}
          </p>
        </section>
      )}

      {data.experiences.length > 0 && (
        <section>
          <SectionTitle title="Kinh nghiệm làm việc" primaryColor={primaryColor} />
          <div className="space-y-3">
            {data.experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900">{exp.role}</h3>
                  <PeriodBadge text={exp.period} />
                </div>
                <p className="text-[11px] font-semibold text-slate-500 mb-1">
                  {exp.company}
                </p>
                <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line">
                  {exp.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.projects.length > 0 && (
        <section>
          <SectionTitle title="Dự án nổi bật" primaryColor={primaryColor} />
          <div className="space-y-2.5">
            {data.projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900">
                    {proj.name} {proj.role ? `— ${proj.role}` : ""}
                  </h3>
                  <PeriodBadge text={proj.period} />
                </div>
                <p className="text-[11.5px] leading-relaxed text-slate-700 whitespace-pre-line mt-0.5">
                  {proj.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {template.layout === "single-column" && (
        <>
          {data.educations.length > 0 && (
            <section>
              <SectionTitle title="Học vấn" primaryColor={primaryColor} />
              <div className="space-y-2">
                {data.educations.map((edu) => (
                  <div key={edu.id} className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{edu.school}</h3>
                      <p className="text-[11px] text-slate-600">
                        {edu.degree} {edu.gpa ? `• GPA: ${edu.gpa}` : ""}
                      </p>
                    </div>
                    <PeriodBadge text={edu.period} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.skills.length > 0 && (
            <section>
              <SectionTitle title="Kỹ năng" primaryColor={primaryColor} />
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((skill, idx) => (
                  <SkillPill key={idx} label={skill} pillStyle={template.pillStyle} primaryColor={primaryColor} accentBg={accentBg} />
                ))}
              </div>
            </section>
          )}

          {data.certificates.length > 0 && (
            <section>
              <SectionTitle title="Chứng chỉ & Giải thưởng" primaryColor={primaryColor} />
              <div className="space-y-2">
                {data.certificates.map((cert) => (
                  <div key={cert.id} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{cert.name}</p>
                      <p className="text-[11px] text-slate-500">{cert.issuer}</p>
                    </div>
                    <PeriodBadge text={cert.year} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.languages.length > 0 && (
            <section>
              <SectionTitle title="Ngoại ngữ" primaryColor={primaryColor} />
              <div className="flex flex-wrap gap-1.5">
                {data.languages.map((lang, idx) => (
                  <SkillPill key={idx} label={lang} pillStyle={template.pillStyle} primaryColor={primaryColor} accentBg={accentBg} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );

  const renderSecondaryColumn = () => (
    <aside className="p-4 rounded-xl space-y-4" style={{ backgroundColor: accentBg }}>
      {data.educations.length > 0 && (
        <section>
          <SectionTitle title="Học vấn" primaryColor={primaryColor} />
          <div className="space-y-2.5">
            {data.educations.map((edu) => (
              <div key={edu.id}>
                <h3 className="text-xs font-bold text-slate-900">{edu.school}</h3>
                <p className="text-[11px] text-slate-600">{edu.degree}</p>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  {edu.period} {edu.gpa ? `• GPA: ${edu.gpa}` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.skills.length > 0 && (
        <section>
          <SectionTitle title="Kỹ năng" primaryColor={primaryColor} />
          <div className="flex flex-wrap gap-1.5">
            {data.skills.map((skill, idx) => (
              <SkillPill key={idx} label={skill} pillStyle={template.pillStyle} primaryColor={primaryColor} accentBg={accentBg} />
            ))}
          </div>
        </section>
      )}

      {data.languages.length > 0 && (
        <section>
          <SectionTitle title="Ngoại ngữ" primaryColor={primaryColor} />
          <div className="flex flex-wrap gap-1.5">
            {data.languages.map((lang, idx) => (
              <SkillPill key={idx} label={lang} pillStyle={template.pillStyle} primaryColor={primaryColor} accentBg={accentBg} />
            ))}
          </div>
        </section>
      )}

      {data.certificates.length > 0 && (
        <section>
          <SectionTitle title="Chứng chỉ" primaryColor={primaryColor} />
          <div className="space-y-2">
            {data.certificates.map((cert) => (
              <div key={cert.id}>
                <p className="text-xs font-bold text-slate-900">{cert.name}</p>
                <p className="text-[10.5px] text-slate-500">
                  {cert.issuer} {cert.year ? `(${cert.year})` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </aside>
  );

  return (
    <div
      id="cv-print-area"
      className={`bg-white text-slate-800 shadow-xl border border-slate-200/80 mx-auto w-[210mm] min-h-[297mm] ${
        template.headerStyle === "banner-bold" ? "" : "p-8"
      } ${fontClass}`}
    >
      {renderTopHeader()}

      <div className={template.headerStyle === "banner-bold" ? "px-8 pb-8" : ""}>
        {template.layout === "single-column" && renderPrimaryColumn()}

        {template.layout === "sidebar-tint-left" && (
          <div className="grid grid-cols-12 gap-5">
            <div className="col-span-4">
              {renderSecondaryColumn()}
            </div>
            <div className="col-span-8">
              {renderPrimaryColumn()}
            </div>
          </div>
        )}

        {template.layout === "sidebar-tint-right" && (
          <div className="grid grid-cols-12 gap-5">
            <div className="col-span-8">
              {renderPrimaryColumn()}
            </div>
            <div className="col-span-4">
              {renderSecondaryColumn()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}