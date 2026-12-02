export type PlanType = "free" | "pro" | "premium";

export const PLANS = {
  free: {
    name: "Gói Cơ bản (Free)",
    price: "0đ",
    limits: {
      aiTools: 5, // 5 lượt/ngày cho các công cụ AI
      plagiarism: 3, // 3 lượt kiểm tra đạo văn/ngày
    },
    features: ["Dùng thử các công cụ AI", "5 lượt tạo CV bằng AI / ngày", "Tạo tối đa 5 câu Quiz/ngày", "Hỗ trợ qua Email"]
  },
  pro: {
    name: "Gói Pro (Sinh viên)",
    price: "30.000đ/tháng",
    limits: {
      aiTools: 100,
      plagiarism: 20,
    },
    features: ["100 lượt dùng AI/ngày", "100 lượt tạo CV bằng AI / ngày", "Không giới hạn dung lượng PDF", "Tạo Flashcard không giới hạn", "Hỗ trợ ưu tiên"]
  },
  premium: {
    name: "Gói Premium (Không giới hạn)",
    price: "99.000đ/tháng",
    limits: {
      aiTools: 99999, // Coi như vô hạn
      plagiarism: 99999,
    },
    features: ["Không giới hạn mọi công cụ", "Không giới hạn lượt tạo CV bằng AI", "Xử lý văn bản siêu dài", "API Key riêng để tích hợp", "Hỗ trợ 24/7"]
  }
};

// Lấy giới hạn dựa trên gói của user (Mặc định là free)
export function getLimit(plan: PlanType, tool: "aiTools" | "plagiarism") {
  return PLANS[plan]?.limits[tool] || PLANS.free.limits[tool];
}