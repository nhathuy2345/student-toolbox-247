import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from '@clerk/nextjs';
// 1. Import Footer vừa tạo
import { Footer } from "./components/Footer";
import { PromoBanner } from "./components/PromoBanner";
import { TermsConsentGate } from "./components/TermsConsentGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Student Toolbox 247",
  description: "Nền tảng học tập thế hệ mới",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html
        lang="vi"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        {/* 2. Thêm màu nền vào body để đồng bộ toàn trang */}
        <body className="min-h-full flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
          
          {/* 3. Bọc children trong thẻ div flex-1 để đẩy Footer xuống đáy */}
          <div className="flex-1 flex flex-col">
            {children}
          </div>
          
          {/* 4. Gọi Footer ở đây */}
          <Footer />
          <PromoBanner />
          <TermsConsentGate />
          
        </body>
      </html>
    </ClerkProvider>
  );
}