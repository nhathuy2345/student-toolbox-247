import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "admin-config.json");

export interface ToolConfig {
  id: string;
  name: string;
  href: string;
  enabled: boolean;
}

export interface PlanConfig {
  id: "free" | "pro" | "premium" | "lifetime";
  name: string;
  price: string;
  description: string;
}

export interface AdminConfig {
  tools: ToolConfig[];
  plans: PlanConfig[];
}

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  tools: [
    { id: "mindmap", name: "Sơ đồ Tư duy AI", href: "/mindmap", enabled: true },
    { id: "flashcard", name: "Tạo Flashcard Tự động", href: "/flashcard", enabled: true },
    { id: "dem-tu", name: "Đếm từ & Thời gian", href: "/dem-tu", enabled: true },
    { id: "tom-tat", name: "Tóm tắt Văn bản AI", href: "/tom-tat", enabled: true },
    { id: "tao-cv", name: "Tạo CV Chuẩn ATS", href: "/tao-cv", enabled: true },
    { id: "dao-van", name: "Kiểm tra Đạo văn", href: "/dao-van", enabled: true },
  ],
  plans: [
    { id: "free", name: "Free", price: "0đ", description: "Trải nghiệm các công cụ cơ bản mỗi ngày." },
    { id: "pro", name: "Pro", price: "49.000đ/tháng", description: "Mở khóa giới hạn cao hơn cho học tập & làm việc." },
    { id: "premium", name: "Premium", price: "99.000đ/tháng", description: "Sức mạnh tối đa, không giới hạn mọi tính năng." },
    { id: "lifetime", name: "Vĩnh Viễn", price: "199.000đ", description: "Thanh toán 1 lần, sử dụng không giới hạn trọn đời." },
  ],
};

export async function readAdminConfig(): Promise<AdminConfig> {
  try {
    const raw = await fs.readFile(CONFIG_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<AdminConfig>;
    return {
      tools: parsed.tools?.length ? parsed.tools : DEFAULT_ADMIN_CONFIG.tools,
      plans: parsed.plans?.length ? parsed.plans : DEFAULT_ADMIN_CONFIG.plans,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export async function writeAdminConfig(config: AdminConfig): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
}
