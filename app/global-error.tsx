"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="vi">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-bold">Đã có lỗi không mong muốn xảy ra</h2>
          <p className="text-sm text-slate-500">
            Lỗi đã được ghi nhận tự động để đội ngũ kỹ thuật kiểm tra.
          </p>
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
