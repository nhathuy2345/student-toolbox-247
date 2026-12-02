"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calculator, Plus, Trash2 } from "lucide-react";

type Subject = { id: string; name: string; credits: number; grade: number };

export default function GPACalculator() {
  const [subjects, setSubjects] = useState<Subject[]>([
    { id: "1", name: "Môn học 1", credits: 3, grade: 4.0 },
  ]);

  const addSubject = () => {
    setSubjects([...subjects, { id: Date.now().toString(), name: `Môn học ${subjects.length + 1}`, credits: 3, grade: 4.0 }]);
  };

  const removeSubject = (id: string) => {
    setSubjects(subjects.filter((s) => s.id !== id));
  };

  const updateSubject = (id: string, field: keyof Subject, value: string | number) => {
    setSubjects(subjects.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  // Tính GPA
  const totalCredits = subjects.reduce((sum, s) => sum + Number(s.credits), 0);
  const totalGradePoints = subjects.reduce((sum, s) => sum + (Number(s.credits) * Number(s.grade)), 0);
  const gpa = totalCredits === 0 ? 0 : (totalGradePoints / totalCredits).toFixed(2);

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calculator size={18} className="text-emerald-600" /> Tính điểm GPA
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-8">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Danh sách môn học</h2>
            <button onClick={addSubject} className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 rounded-xl font-semibold transition">
              <Plus size={16} /> Thêm môn
            </button>
          </div>

          <div className="space-y-3">
            {subjects.map((sub, index) => (
              <div key={sub.id} className="flex flex-wrap md:flex-nowrap items-center gap-3 p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                <input 
                  type="text" 
                  value={sub.name}
                  onChange={(e) => updateSubject(sub.id, "name", e.target.value)}
                  className="flex-1 bg-transparent border-b border-slate-300 dark:border-slate-700 py-1 px-2 focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-white font-medium"
                />
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-500 whitespace-nowrap">Tín chỉ:</label>
                  <input 
                    type="number" min="1" max="10"
                    value={sub.credits}
                    onChange={(e) => updateSubject(sub.id, "credits", Number(e.target.value))}
                    className="w-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1 px-2 text-center focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-500 whitespace-nowrap">Điểm (hệ 4):</label>
                  <select
                    value={sub.grade}
                    onChange={(e) => updateSubject(sub.id, "grade", Number(e.target.value))}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1 px-2 focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-white"
                  >
                    <option value="4.0">A (4.0)</option>
                    <option value="3.5">B+ (3.5)</option>
                    <option value="3.0">B (3.0)</option>
                    <option value="2.5">C+ (2.5)</option>
                    <option value="2.0">C (2.0)</option>
                    <option value="1.5">D+ (1.5)</option>
                    <option value="1.0">D (1.0)</option>
                    <option value="0">F (0)</option>
                  </select>
                </div>
                <button onClick={() => removeSubject(sub.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Kết quả */}
        <div className="bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-3xl p-8 text-white shadow-xl shadow-emerald-500/20 flex items-center justify-between">
          <div>
            <p className="text-emerald-50 font-medium mb-1">Điểm trung bình tích lũy (GPA)</p>
            <p className="text-sm text-emerald-100/80">Tổng tín chỉ: {totalCredits}</p>
          </div>
          <div className="text-5xl font-extrabold">
            {gpa}
          </div>
        </div>
      </main>
    </div>
  );
}