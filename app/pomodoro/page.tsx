"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Play, Pause, RotateCcw } from "lucide-react";

export default function Pomodoro() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<"focus" | "break">("focus");

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          queueMicrotask(() => {
            setIsRunning(false);
            if (mode === "focus") {
              setMode("break");
              setTimeLeft(5 * 60);
              alert("Hết giờ tập trung! Nghỉ ngơi 5 phút thôi.");
            } else {
              setMode("focus");
              setTimeLeft(25 * 60);
              alert("Hết giờ nghỉ! Quay lại học nào.");
            }
          });
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, mode]);

  const toggleTimer = () => setIsRunning(!isRunning);
  
  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(mode === "focus" ? 25 * 60 : 5 * 60);
  };

  const switchMode = (newMode: "focus" | "break") => {
    setMode(newMode);
    setIsRunning(false);
    setTimeLeft(newMode === "focus" ? 25 * 60 : 5 * 60);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20 flex flex-col">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock size={18} className="text-amber-600" /> Đồng hồ Pomodoro
          </h1>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6">
        {/* Chọn chế độ */}
        <div className="flex gap-2 p-1 bg-slate-200/50 dark:bg-slate-900 rounded-xl mb-12">
          <button 
            onClick={() => switchMode("focus")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition ${mode === "focus" ? "bg-white dark:bg-slate-800 text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
          >
            Tập trung (25p)
          </button>
          <button 
            onClick={() => switchMode("break")}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition ${mode === "break" ? "bg-white dark:bg-slate-800 text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
          >
            Nghỉ ngơi (5p)
          </button>
        </div>

        {/* Đồng hồ */}
        <div className={`w-72 h-72 rounded-full border-8 flex flex-col items-center justify-center mb-12 shadow-2xl transition-colors duration-500 ${mode === "focus" ? "border-amber-500 shadow-amber-500/20 text-amber-500" : "border-emerald-500 shadow-emerald-500/20 text-emerald-500"}`}>
          <div className="text-7xl font-extrabold tracking-tighter font-mono">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </div>
          <div className="text-sm font-bold uppercase tracking-widest mt-2 opacity-60">
            {isRunning ? "Đang chạy..." : "Tạm dừng"}
          </div>
        </div>

        {/* Nút điều khiển */}
        <div className="flex items-center gap-6">
          <button 
            onClick={toggleTimer} 
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-105 active:scale-95 ${mode === "focus" ? "bg-amber-500 hover:bg-amber-400 shadow-amber-500/30" : "bg-emerald-500 hover:bg-emerald-400 shadow-emerald-500/30"}`}
          >
            {isRunning ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
          </button>
          
          <button 
            onClick={resetTimer} 
            className="w-12 h-12 rounded-full flex items-center justify-center bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700 transition"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </main>
    </div>
  );
}