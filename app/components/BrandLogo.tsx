import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md";
  hideTextOnMobile?: boolean;
}

export function BrandLogo({ size = "md", hideTextOnMobile = false }: BrandLogoProps) {
  const imgSize = size === "sm" ? "w-8 h-8 rounded-lg" : "w-9 h-9 rounded-xl";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-icon.png"
        alt="Student Toolbox 247"
        className={`${imgSize} object-contain bg-white shadow-sm border border-slate-200/80 dark:border-slate-800`}
      />
      <div
        className={`flex-col leading-none ${
          hideTextOnMobile ? "hidden sm:flex" : "flex"
        }`}
      >
        <span className={`${textSize} font-extrabold tracking-tight text-[#13325b] dark:text-white leading-none`}>
          studenttoolbox<span className="text-[#f38020]">247</span>
        </span>
        <span className="mt-0.5 text-[9px] font-semibold tracking-[0.16em] text-[#13325b]/80 dark:text-slate-400 uppercase">
          YOUR ACADEMIC ESSENTIALS
        </span>
      </div>
    </div>
  );
}
