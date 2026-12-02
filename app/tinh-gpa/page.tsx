"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calculator,
  Plus,
  X,
  FileSpreadsheet,
  FlaskConical,
  RotateCcw,
  GraduationCap,
  Info,
  Target,
  LayoutGrid,
} from "lucide-react";

type Subject = {
  id: string;
  included: boolean;
  name: string;
  credits: string;
  grade: string;
};

const INITIAL_SUBJECTS: Subject[] = [
  { id: "1", included: true, name: "", credits: "3", grade: "" },
  { id: "2", included: true, name: "", credits: "3", grade: "" },
  { id: "3", included: true, name: "", credits: "3", grade: "" },
];

const SAMPLE_SUBJECTS: Subject[] = [
  { id: "s1", included: true, name: "Giải tích 1", credits: "3", grade: "3.5" },
  { id: "s2", included: true, name: "Đại số tuyến tính", credits: "3", grade: "4.0" },
  { id: "s3", included: true, name: "Nhập môn lập trình", credits: "4", grade: "3.7" },
  { id: "s4", included: true, name: "Tiếng Anh 1", credits: "2", grade: "3.0" },
];

function getLetterGrade(scoreStr: string): string {
  if (scoreStr.trim() === "") return "—";
  const score = parseFloat(scoreStr);
  if (isNaN(score) || score < 0 || score > 4) return "—";
  if (score >= 3.85) return "A+";
  if (score >= 3.6) return "A";
  if (score >= 3.2) return "B+";
  if (score >= 2.5) return "B";
  if (score >= 2.0) return "C";
  if (score >= 1.5) return "D+";
  if (score >= 1.0) return "D";
  return "F";
}

function getClassification(gpa: number) {
  if (gpa >= 3.6) return { label: "Xuất sắc", color: "bg-emerald-100 text-emerald-700" };
  if (gpa >= 3.2) return { label: "Giỏi", color: "bg-blue-100 text-blue-700" };
  if (gpa >= 2.5) return { label: "Khá", color: "bg-cyan-100 text-cyan-700" };
  if (gpa >= 2.0) return { label: "Trung bình", color: "bg-amber-100 text-amber-700" };
  if (gpa >= 1.0) return { label: "Yếu", color: "bg-orange-100 text-orange-700" };
  return { label: "Kém", color: "bg-rose-100 text-rose-700" };
}

export default function GPACalculator() {
  const [subjects, setSubjects] = useState<Subject[]>(INITIAL_SUBJECTS);
  const [calculated, setCalculated] = useState<{
    gpa: number;
    totalCredits: number;
    subjectCount: number;
    maxGrade: number;
  } | null>(null);

  // Graduation target predictor state
  const [targetType, setTargetType] = useState<string>("custom");
  const [targetGpa, setTargetGpa] = useState<string>("3.20");
  const [totalProgramCredits, setTotalProgramCredits] = useState<string>("");
  const [predictionResult, setPredictionResult] = useState<{
    type: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addSubject = () => {
    setSubjects((prev) => [
      ...prev,
      { id: Date.now().toString(), included: true, name: "", credits: "3", grade: "" },
    ]);
  };

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSubject = (id: string, field: keyof Subject, value: string | boolean) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const computeResults = (list: Subject[]) => {
    const valid = list.filter((s) => {
      if (!s.included) return false;
      const c = parseFloat(s.credits);
      const g = parseFloat(s.grade);
      return !isNaN(c) && c > 0 && !isNaN(g) && g >= 0 && g <= 4;
    });

    if (valid.length === 0) {
      setCalculated(null);
      return null;
    }

    const totalCredits = valid.reduce((sum, s) => sum + parseFloat(s.credits), 0);
    const totalPoints = valid.reduce(
      (sum, s) => sum + parseFloat(s.credits) * parseFloat(s.grade),
      0
    );
    const maxGrade = Math.max(...valid.map((s) => parseFloat(s.grade)));
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

    const result = {
      gpa,
      totalCredits,
      subjectCount: valid.length,
      maxGrade,
    };
    setCalculated(result);
    return result;
  };

  const handleCalculate = () => {
    computeResults(subjects);
  };

  const handleSimulate = () => {
    setSubjects(SAMPLE_SUBJECTS);
    computeResults(SAMPLE_SUBJECTS);
  };

  const handleReset = () => {
    setSubjects(INITIAL_SUBJECTS.map((s, idx) => ({ ...s, id: `${Date.now()}-${idx}` })));
    setCalculated(null);
    setPredictionResult(null);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: Subject[] = [];
      lines.forEach((line, idx) => {
        const parts = line.split(/[,;\t]/).map((p) => p.trim());
        if (parts.length >= 2) {
          // Skip header row if detected
          if (idx === 0 && isNaN(parseFloat(parts[1]))) return;
          const name = parts[0] || "";
          const credits = !isNaN(parseFloat(parts[1])) ? parts[1] : "3";
          const grade = parts[2] && !isNaN(parseFloat(parts[2])) ? parts[2] : "";
          parsed.push({
            id: `imp-${Date.now()}-${idx}`,
            included: true,
            name,
            credits,
            grade,
          });
        }
      });
      if (parsed.length > 0) {
        setSubjects(parsed);
        computeResults(parsed);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleTargetTypeChange = (val: string) => {
    setTargetType(val);
    if (val === "xuatsac") setTargetGpa("3.60");
    else if (val === "gioi") setTargetGpa("3.20");
    else if (val === "kha") setTargetGpa("2.50");
    else if (val === "trungbinh") setTargetGpa("2.00");
  };

  const handlePredict = () => {
    const current = calculated ?? computeResults(subjects);
    const target = parseFloat(targetGpa);
    const totalTC = parseFloat(totalProgramCredits);

    if (isNaN(target) || target < 0 || target > 4) {
      setPredictionResult({ type: "error", message: "GPA mục tiêu phải nằm trong khoảng 0.00 – 4.00." });
      return;
    }
    if (isNaN(totalTC) || totalTC <= 0) {
      setPredictionResult({ type: "error", message: "Vui lòng nhập Tổng TC toàn khoá hợp lệ." });
      return;
    }

    const earnedCredits = current ? current.totalCredits : 0;
    const currentGpa = current ? current.gpa : 0;
    const remainingCredits = totalTC - earnedCredits;

    if (remainingCredits <= 0) {
      setPredictionResult({
        type: currentGpa >= target ? "success" : "warning",
        message:
          currentGpa >= target
            ? `Bạn đã hoàn thành đủ tín chỉ và đạt GPA ${currentGpa.toFixed(2)} ≥ ${target.toFixed(2)}.`
            : `Bạn đã hết tín chỉ còn lại. GPA hiện tại là ${currentGpa.toFixed(2)}.`,
      });
      return;
    }

    const requiredGpa = (target * totalTC - currentGpa * earnedCredits) / remainingCredits;

    if (requiredGpa > 4.0) {
      setPredictionResult({
        type: "error",
        message: `Cần trung bình ${requiredGpa.toFixed(2)}/4.0 cho ${remainingCredits} TC còn lại — vượt quá mức tối đa 4.00.`,
      });
    } else if (requiredGpa <= 0) {
      setPredictionResult({
        type: "success",
        message: `Bạn đã chắc chắn đạt mục tiêu! Chỉ cần hoàn thành ${remainingCredits} TC còn lại.`,
      });
    } else {
      setPredictionResult({
        type: "success",
        message: `Cần đạt trung bình ${requiredGpa.toFixed(2)}/4.0 cho ${remainingCredits} TC còn lại.`,
      });
    }
  };

  const classification = calculated ? getClassification(calculated.gpa) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#6d28d9] font-sans pb-16">
      {/* Top minimal nav */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between text-white">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-sm font-medium transition"
        >
          <ArrowLeft size={16} />
          <span>Trang chủ</span>
        </Link>
        <div className="flex items-center gap-2 text-sm font-semibold bg-white/15 px-3.5 py-1.5 rounded-full backdrop-blur-md">
          <Calculator size={16} />
          <span>Tính điểm GPA</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* Semester 1 Card */}
            <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-5 sm:p-7">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                  <LayoutGrid size={16} />
                </div>
                <h2 className="text-lg font-bold text-slate-800">Học kỳ 1</h2>
              </div>

              {/* Table Header */}
              <div className="hidden sm:grid grid-cols-[28px_40px_1fr_80px_115px_64px_36px] gap-3 items-center px-2 pb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <div className="text-center">#</div>
                <div className="text-center">Tính</div>
                <div>Tên môn học</div>
                <div className="text-center">Tín chỉ</div>
                <div className="text-center">
                  Điểm <span className="text-rose-500">(MAX 4.0)</span>
                </div>
                <div className="text-center">Hệ chữ</div>
                <div></div>
              </div>

              {/* Subject Rows */}
              <div className="space-y-3">
                {subjects.map((sub, index) => {
                  const letter = getLetterGrade(sub.grade);
                  return (
                    <div
                      key={sub.id}
                      className="grid grid-cols-1 sm:grid-cols-[28px_40px_1fr_80px_115px_64px_36px] gap-3 items-center p-3 sm:p-2 rounded-2xl border border-slate-100 sm:border-transparent bg-slate-50/60 sm:bg-transparent hover:bg-slate-50/80 transition"
                    >
                      {/* # */}
                      <div className="hidden sm:block text-center text-sm font-medium text-slate-400">
                        {index + 1}
                      </div>

                      {/* Checkbox */}
                      <div className="flex items-center justify-between sm:justify-center">
                        <span className="sm:hidden text-xs font-semibold text-slate-500">
                          Môn #{index + 1}
                        </span>
                        <input
                          type="checkbox"
                          checked={sub.included}
                          onChange={(e) => updateSubject(sub.id, "included", e.target.checked)}
                          className="w-4 h-4 rounded accent-violet-600 cursor-pointer"
                        />
                      </div>

                      {/* Subject Name */}
                      <input
                        type="text"
                        placeholder="Tên môn (tùy chọn)..."
                        value={sub.name}
                        onChange={(e) => updateSubject(sub.id, "name", e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition"
                      />

                      {/* Credits */}
                      <input
                        type="number"
                        min="1"
                        max="15"
                        value={sub.credits}
                        onChange={(e) => updateSubject(sub.id, "credits", e.target.value)}
                        className="w-full h-10 px-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 text-center focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition"
                      />

                      {/* Grade */}
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="4"
                        placeholder="VD: 3.5"
                        value={sub.grade}
                        onChange={(e) => updateSubject(sub.id, "grade", e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 text-center focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition"
                      />

                      {/* Letter Grade */}
                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-[40px] h-7 px-2.5 rounded-full text-xs font-bold ${
                            letter === "—"
                              ? "bg-slate-100 text-slate-400"
                              : "bg-violet-100 text-violet-700"
                          }`}
                        >
                          {letter}
                        </span>
                      </div>

                      {/* Delete */}
                      <div className="flex justify-end sm:justify-center">
                        <button
                          type="button"
                          onClick={() => removeSubject(sub.id)}
                          aria-label="Xóa môn"
                          className="w-7 h-7 rounded-full border border-rose-200 bg-rose-50/70 text-rose-500 hover:bg-rose-100 flex items-center justify-center transition cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={addSubject}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 text-sm font-semibold transition cursor-pointer"
                >
                  <Plus size={16} />
                  <span>Thêm môn</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleImportCSV}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 text-sm font-semibold transition cursor-pointer"
                >
                  <FileSpreadsheet size={16} />
                  <span>Nhập từ Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulate}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/70 text-sm font-semibold transition cursor-pointer"
                >
                  <FlaskConical size={16} />
                  <span>Giả lập</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-sm font-semibold transition cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Làm lại</span>
                </button>

                <button
                  type="button"
                  onClick={handleCalculate}
                  className="flex-1 sm:flex-none sm:ml-auto inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-sm font-bold shadow-lg shadow-violet-600/30 transition cursor-pointer"
                >
                  <Calculator size={16} />
                  <span>Tính GPA</span>
                </button>
              </div>
            </div>

            {/* Classification Table Card */}
            <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-5 sm:p-7">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                  <LayoutGrid size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-800">
                  Bảng xếp loại theo quy chế Bộ GD&amp;ĐT
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Hệ 4 */}
                <div>
                  <h3 className="text-xs font-bold text-violet-600 mb-3">
                    Hệ 4 (GPA tích lũy)
                  </h3>
                  <div className="overflow-hidden rounded-2xl border border-slate-100">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-slate-500 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Xếp loại</th>
                          <th className="py-2.5 px-3">GPA</th>
                          <th className="py-2.5 px-3">Hệ chữ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                              Xuất sắc
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">3.60 – 4.00</td>
                          <td className="py-2.5 px-3 font-medium">A, A+</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                              Giỏi
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">3.20 – 3.59</td>
                          <td className="py-2.5 px-3 font-medium">B+</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-700">
                              Khá
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">2.50 – 3.19</td>
                          <td className="py-2.5 px-3 font-medium">B</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                              Trung bình
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">2.00 – 2.49</td>
                          <td className="py-2.5 px-3 font-medium">C</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                              Yếu
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">1.00 – 1.99</td>
                          <td className="py-2.5 px-3 font-medium">D</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                              Kém
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">Dưới 1.00</td>
                          <td className="py-2.5 px-3 font-medium">F</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Hệ 10 */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 mb-3">
                    Hệ 10 (Điểm trung bình)
                  </h3>
                  <div className="overflow-hidden rounded-2xl border border-slate-100">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-slate-400 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Xếp loại</th>
                          <th className="py-2.5 px-3">Điểm TB</th>
                          <th className="py-2.5 px-3">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-500">
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600">
                              Xuất sắc
                            </span>
                          </td>
                          <td className="py-2.5 px-3">9.00 – 10</td>
                          <td className="py-2.5 px-3">Excellent</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600">
                              Giỏi
                            </span>
                          </td>
                          <td className="py-2.5 px-3">8.00 – 8.99</td>
                          <td className="py-2.5 px-3">Very Good</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-600">
                              Khá
                            </span>
                          </td>
                          <td className="py-2.5 px-3">7.00 – 7.99</td>
                          <td className="py-2.5 px-3">Good</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-600">
                              Trung bình
                            </span>
                          </td>
                          <td className="py-2.5 px-3">5.00 – 6.99</td>
                          <td className="py-2.5 px-3">Average</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-600">
                              Yếu
                            </span>
                          </td>
                          <td className="py-2.5 px-3">4.00 – 4.99</td>
                          <td className="py-2.5 px-3">Weak</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-600">
                              Kém
                            </span>
                          </td>
                          <td className="py-2.5 px-3">Dưới 4.00</td>
                          <td className="py-2.5 px-3">Fail</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* Results Card */}
            <div className="bg-[#f8f7ff] rounded-3xl shadow-xl shadow-indigo-950/15 p-6">
              <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-400 mb-5">
                Kết quả học kỳ
              </p>

              {/* Circular GPA Badge */}
              <div className="flex justify-center mb-5">
                <div className="w-36 h-36 rounded-full bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 p-1.5 shadow-xl shadow-violet-500/30 flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-gradient-to-b from-white/15 to-transparent flex flex-col items-center justify-center text-white">
                    <GraduationCap size={20} className="mb-1 opacity-90" />
                    <span className="text-3xl font-extrabold leading-none">
                      {calculated ? calculated.gpa.toFixed(2) : "—"}
                    </span>
                    <span className="text-xs text-white/80 mt-1 font-medium">/ 4.0</span>
                  </div>
                </div>
              </div>

              {/* Status Pill */}
              <div className="mb-4">
                {classification ? (
                  <div
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-center ${classification.color}`}
                  >
                    Xếp loại: {classification.label}
                  </div>
                ) : (
                  <div className="w-full py-2 px-3 rounded-xl bg-slate-200/60 text-slate-500 text-xs font-semibold flex items-center justify-center gap-1.5">
                    <Info size={14} />
                    <span>Chưa có điểm</span>
                  </div>
                )}
              </div>

              {/* 3 Mini Stat Cards */}
              <div className="grid grid-cols-3 gap-2.5 mb-3">
                <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100">
                  <div className="text-base font-bold text-violet-600">
                    {calculated ? calculated.totalCredits : "—"}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Tín chỉ</div>
                </div>
                <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100">
                  <div className="text-base font-bold text-violet-600">
                    {calculated ? calculated.subjectCount : "—"}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Môn học</div>
                </div>
                <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100">
                  <div className="text-base font-bold text-violet-600">
                    {calculated ? calculated.maxGrade.toFixed(1) : "—"}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Điểm cao nhất</div>
                </div>
              </div>

              {/* Cumulative GPA Row */}
              <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">GPA tích lũy</div>
                  <div className="text-base font-bold text-slate-800">
                    {calculated ? calculated.gpa.toFixed(2) : "—"}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    classification
                      ? classification.color
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {classification ? classification.label : "—"}
                </span>
              </div>
            </div>

            {/* Graduation Goal Predictor Card */}
            <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                  <Target size={14} />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  Dự đoán mục tiêu tốt nghiệp
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Muốn tốt nghiệp loại
                  </label>
                  <select
                    value={targetType}
                    onChange={(e) => handleTargetTypeChange(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                  >
                    <option value="custom">— Tự nhập GPA —</option>
                    <option value="xuatsac">Xuất sắc (3.60)</option>
                    <option value="gioi">Giỏi (3.20)</option>
                    <option value="kha">Khá (2.50)</option>
                    <option value="trungbinh">Trung bình (2.00)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    GPA mục tiêu
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4"
                    value={targetGpa}
                    onChange={(e) => {
                      setTargetType("custom");
                      setTargetGpa(e.target.value);
                    }}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="mb-2.5">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Tổng TC toàn khoá
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder="VD: 130"
                    value={totalProgramCredits}
                    onChange={(e) => setTotalProgramCredits(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                  />
                  <button
                    type="button"
                    onClick={handlePredict}
                    className="px-4 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-violet-600/25 transition cursor-pointer"
                  >
                    Dự đoán
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Tín chỉ còn lại = Tổng TC toàn khoá – tín chỉ đã có điểm.
              </p>

              {predictionResult && (
                <div
                  className={`mt-3 p-3 rounded-xl text-xs font-medium ${
                    predictionResult.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : predictionResult.type === "warning"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {predictionResult.message}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
