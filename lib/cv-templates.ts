export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  period: string;
  gpa: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  period: string;
  description: string;
}

export interface CertificateItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface CVData {
  avatarUrl: string;
  showAvatar: boolean;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  address: string;
  linkedin: string;
  summary: string;
  skills: string[];
  languages: string[];
  experiences: ExperienceItem[];
  educations: EducationItem[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
}

export interface CVTemplateConfig {
  id: string;
  name: string;
  tag: string;
  layout: "single-column" | "sidebar-solid-left" | "sidebar-tint-left" | "sidebar-tint-right";
  primaryColor: string;
  accentBg: string;
  pillStyle: "outline" | "soft" | "solid-tint";
  headerStyle: "classic-monogram" | "centered-clean" | "banner-bold" | "left-accent";
  fontFamily: "sans" | "serif" | "mono";
}

export const THEME_COLORS = [
  { name: "Xanh Classic", hex: "#1D4ED8", bg: "#EFF6FF" },
  { name: "Tím Modern", hex: "#6D28D9", bg: "#F5F3FF" },
  { name: "Xanh Bạc Hà", hex: "#0F766E", bg: "#F0FDFA" },
  { name: "Đen ATS", hex: "#111827", bg: "#F8FAFC" },
  { name: "Xanh Sky", hex: "#0284C7", bg: "#F0F9FF" },
  { name: "Xanh Lá", hex: "#15803D", bg: "#F0FDF4" },
  { name: "Đỏ Đô", hex: "#9F1239", bg: "#FFF1F2" },
  { name: "Cam Hổ Phách", hex: "#B45309", bg: "#FFFBEB" },
];

export const CV_TEMPLATES: CVTemplateConfig[] = [
  // Nhóm 1: Giống 3 mẫu trong ảnh
  { id: "classic-blue", name: "01. Classic Chuyên Nghiệp", tag: "Phổ biến", layout: "single-column", primaryColor: "#1D4ED8", accentBg: "#EFF6FF", pillStyle: "outline", headerStyle: "classic-monogram", fontFamily: "sans" },
  { id: "modern-purple", name: "02. Modern Cột Tím", tag: "Hiện đại", layout: "sidebar-solid-left", primaryColor: "#6D28D9", accentBg: "#F5F3FF", pillStyle: "soft", headerStyle: "classic-monogram", fontFamily: "sans" },
  { id: "minimal-mint", name: "03. Minimal Thanh Lịch", tag: "Tối giản", layout: "single-column", primaryColor: "#0F766E", accentBg: "#F0FDFA", pillStyle: "soft", headerStyle: "centered-clean", fontFamily: "sans" },

  // Nhóm 2: Biến thể Cột Màu Đậm (Sidebar Solid giống mẫu giữa)
  { id: "modern-navy", name: "04. Executive Navy", tag: "2 Cột Đậm", layout: "sidebar-solid-left", primaryColor: "#1E3A8A", accentBg: "#EFF6FF", pillStyle: "soft", headerStyle: "classic-monogram", fontFamily: "sans" },
  { id: "modern-emerald", name: "05. Emerald Studio", tag: "2 Cột Đậm", layout: "sidebar-solid-left", primaryColor: "#065F46", accentBg: "#ECFDF5", pillStyle: "soft", headerStyle: "classic-monogram", fontFamily: "sans" },
  { id: "modern-burgundy", name: "06. Crimson Quản Trị", tag: "2 Cột Đậm", layout: "sidebar-solid-left", primaryColor: "#881337", accentBg: "#FFF1F2", pillStyle: "soft", headerStyle: "classic-monogram", fontFamily: "serif" },

  // Nhóm 3: Biến thể 1 Cột Chuẩn ATS cao cấp
  { id: "ats-harvard", name: "07. Harvard Chuẩn ATS", tag: "ATS 99%", layout: "single-column", primaryColor: "#111827", accentBg: "#F8FAFC", pillStyle: "outline", headerStyle: "centered-clean", fontFamily: "serif" },
  { id: "ats-tech-sky", name: "08. Software Engineer", tag: "IT / Dev", layout: "single-column", primaryColor: "#0284C7", accentBg: "#F0F9FF", pillStyle: "soft", headerStyle: "left-accent", fontFamily: "mono" },
  { id: "ats-banner-slate", name: "09. Tech Lead Banner", tag: "Banner", layout: "single-column", primaryColor: "#0F172A", accentBg: "#F1F5F9", pillStyle: "outline", headerStyle: "banner-bold", fontFamily: "sans" },
  { id: "ats-intern", name: "10. Thực Tập Sinh Năng Động", tag: "Sinh viên", layout: "single-column", primaryColor: "#2563EB", accentBg: "#EFF6FF", pillStyle: "soft", headerStyle: "classic-monogram", fontFamily: "sans" },

  // Nhóm 4: Biến thể 2 Cột Nền Nhạt (Trái & Phải)
  { id: "split-left-indigo", name: "11. Indigo Cân Đối", tag: "2 Cột Trái", layout: "sidebar-tint-left", primaryColor: "#3730A3", accentBg: "#EEF2FF", pillStyle: "outline", headerStyle: "classic-monogram", fontFamily: "sans" },
  { id: "split-right-teal", name: "12. Product & Data", tag: "2 Cột Phải", layout: "sidebar-tint-right", primaryColor: "#115E59", accentBg: "#F0FDFA", pillStyle: "soft", headerStyle: "left-accent", fontFamily: "sans" },
  { id: "split-left-amber", name: "13. Business & Marketing", tag: "2 Cột Trái", layout: "sidebar-tint-left", primaryColor: "#B45309", accentBg: "#FFFBEB", pillStyle: "soft", headerStyle: "banner-bold", fontFamily: "sans" },
  { id: "split-right-blue", name: "14. Full-stack Pro", tag: "2 Cột Phải", layout: "sidebar-tint-right", primaryColor: "#1D4ED8", accentBg: "#EFF6FF", pillStyle: "outline", headerStyle: "classic-monogram", fontFamily: "mono" },
  { id: "creative-violet", name: "15. Creative Portfolio", tag: "Sáng tạo", layout: "sidebar-tint-left", primaryColor: "#581C87", accentBg: "#FAF5FF", pillStyle: "soft", headerStyle: "banner-bold", fontFamily: "sans" },
];

export const DEFAULT_CV_DATA: CVData = {
  avatarUrl: "",
  showAvatar: true,
  fullName: "Nguyễn Văn An",
  jobTitle: "Frontend Developer • React & Next.js Specialist",
  email: "nguyenvanan.dev@gmail.com",
  phone: "0901 234 567",
  address: "TP. Hồ Chí Minh",
  linkedin: "github.com/nguyenvanan",
  summary:
    "Sinh viên năm 3 ngành Công nghệ Thông tin với kinh nghiệm xây dựng ứng dụng web hiệu năng cao bằng React, Next.js và TypeScript. Tư duy sản phẩm tốt, chú trọng trải nghiệm người dùng và tối ưu chuẩn ATS.",
  skills: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Node.js", "SQL Server", "Git / GitHub", "REST API"],
  languages: ["Tiếng Anh — IELTS 7.0", "Tiếng Nhật — N4"],
  experiences: [
    {
      id: "exp-1",
      role: "Frontend Developer Intern",
      company: "FPT Software • TP.HCM",
      period: "06/2026 - Nay",
      description:
        "Phát triển dashboard quản trị với React + TypeScript cho 2000+ users. Tối ưu Core Web Vitals đạt 95/100 điểm Lighthouse và tham gia review code cùng team.",
    },
    {
      id: "exp-2",
      role: "Web Developer (Dự án nhóm)",
      company: "Câu lạc bộ Công nghệ Sinh viên",
      period: "09/2025 - 05/2026",
      description:
        "Xây dựng cổng thông tin sinh viên và hệ thống đăng ký sự kiện tự động, giúp giảm 60% thời gian xử lý thủ công.",
    },
  ],
  educations: [
    {
      id: "edu-1",
      school: "ĐH Ngoại ngữ - Tin học TP.HCM (HUFLIT)",
      degree: "Cử nhân Công nghệ Thông tin",
      period: "2024 - 2028",
      gpa: "3.55 / 4.0",
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "Student Toolbox 247 (Next.js, Clerk, Gemini AI)",
      role: "Full-stack Developer",
      period: "2026",
      description:
        "Nền tảng hỗ trợ sinh viên tích hợp AI tạo Flashcard, trắc nghiệm, tóm tắt tài liệu và tạo CV chuẩn ATS xuất PDF trực tiếp.",
    },
  ],
  certificates: [
    {
      id: "cert-1",
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      year: "2026",
    },
  ],
};