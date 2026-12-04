"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft, Calculator, Plus, X, FileSpreadsheet, FlaskConical, 
  RotateCcw, GraduationCap, Info, Target, LayoutGrid, Settings2, Lightbulb
} from "lucide-react";

// ==========================================
// LOGIC CHO TÍNH ĐIỂM MÔN LẺ (TÍNH NĂNG MỚI)
// ==========================================
const gradeScale = [
  { label: "A+", gpa: 4.0, minScore: 9.0 },
  { label: "A", gpa: 4.0, minScore: 8.5 },
  { label: "B+", gpa: 3.5, minScore: 8.0 },
  { label: "B", gpa: 3.0, minScore: 7.0 },
  { label: "C+", gpa: 2.5, minScore: 6.5 },
  { label: "C", gpa: 2.0, minScore: 5.5 },
  { label: "D+", gpa: 1.5, minScore: 5.0 },
  { label: "D", gpa: 1.0, minScore: 4.0 },
];

function SingleSubjectCalculator() {
  const [processWeight, setProcessWeight] = useState(40);
  const [processScore, setProcessScore] = useState(5);
  const finalWeight = 100 - processWeight;
  const earnedScore = (processScore * processWeight) / 100;

  const calculateRequiredFinal = (targetScore: number) => {
    if (finalWeight === 0) return 0;
    const required = (targetScore - earnedScore) / (finalWeight / 100);
    if (required > 10) return null;
    if (required <= 0) return 0;
    return required;
  };

  const passScore = calculateRequiredFinal(4.0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* CỘT TRÁI: CẤU HÌNH */}
      <div className="space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
            <Settings2 size={20} className="text-violet-600" /> Cấu hình môn học
          </h2>

          <div className="space-y-3 mb-8">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Tỷ lệ (Quá trình / Cuối kỳ)</label>
            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
              {[30, 40, 50].map((weight) => (
                <button
                  key={weight}
                  onClick={() => setProcessWeight(weight)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
                    processWeight === weight 
                      ? "bg-white text-violet-600 shadow-sm" 
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {weight}/{100 - weight}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex justify-between items-end">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Điểm quá trình (Hệ 10)</label>
              <span className="text-3xl font-extrabold text-violet-600">{processScore}</span>
            </div>
            <input 
              type="range" min="0" max="10" step="0.1" value={processScore} 
              onChange={(e) => setProcessScore(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-violet-600"
            />
            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>0</span><span>5</span><span>10</span>
            </div>
          </div>

          <div className="space-y-3 mt-8">
            <div className="flex justify-between items-center p-4 bg-violet-50 rounded-2xl border border-violet-100">
              <div>
                <p className="font-bold text-violet-800">Điểm đã có</p>
                <p className="text-xs text-violet-600/70 mt-1">(Quá trình × Tỷ lệ)</p>
              </div>
              <span className="text-2xl font-extrabold text-violet-600">{earnedScore.toFixed(2)}</span>
            </div>
            
            <div className="flex justify-between items-center p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
              <div>
                <p className="font-bold text-emerald-800">Điểm cần qua môn</p>
                <p className="text-xs text-emerald-600/70 mt-1">(Thi cuối kỳ tối thiểu)</p>
              </div>
              <span className="text-2xl font-extrabold text-emerald-600">
                {passScore === null ? "Không thể" : passScore === 0 ? "Đã qua" : passScore.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
            <Lightbulb size={18} className="text-amber-500" /> MẸO SỬ DỤNG
          </h3>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 shrink-0" />
              Chọn tỷ lệ phần trăm tương ứng với môn học của bạn.
            </li>
            <li className="flex gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 shrink-0" />
              Nhập điểm quá trình để xem số điểm cần qua môn tối thiểu.
            </li>
            <li className="flex gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 shrink-0" />
              Bảng mục tiêu bên phải giúp bạn biết điểm cuối kỳ cần thi để đạt GPA mong muốn.
            </li>
          </ul>
        </div>
      </div>

      {/* CỘT PHẢI: MỤC TIÊU */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-2">
          <Target size={20} className="text-violet-600" /> Mục tiêu Điểm thi
        </h2>
        <p className="text-sm text-slate-500 mb-8">Điểm thi cần đạt để đạt từng mức GPA mục tiêu.</p>

        <div className="space-y-4">
          {gradeScale.map((grade, index) => {
            const requiredFinal = calculateRequiredFinal(grade.minScore);
            const progressPercent = requiredFinal === null ? 100 : (requiredFinal / 10) * 100;
            
            let colorClass = "bg-slate-300";
            let textClass = "text-slate-500";
            
            if (requiredFinal === 0) {
              colorClass = "bg-emerald-500"; textClass = "text-emerald-600";
            } else if (requiredFinal !== null && requiredFinal <= 5) {
              colorClass = "bg-violet-500"; textClass = "text-violet-600";
            } else if (requiredFinal !== null && requiredFinal <= 8) {
              colorClass = "bg-amber-500"; textClass = "text-amber-600";
            } else if (requiredFinal !== null && requiredFinal <= 10) {
              colorClass = "bg-orange-500"; textClass = "text-orange-600";
            }

            return (
              <div key={index} className="relative p-4 rounded-2xl border border-slate-100 bg-white hover:bg-slate-50 transition">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-slate-200 flex items-center justify-center font-bold text-slate-700">
                      {grade.label}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">GPA {grade.gpa.toFixed(1)}</p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {requiredFinal === null ? (
                      <span className="text-sm font-bold text-slate-400">KHÔNG KHẢ THI</span>
                    ) : requiredFinal === 0 ? (
                      <span className="text-lg font-extrabold text-emerald-500">ĐÃ ĐẠT</span>
                    ) : (
                      <>
                        <p className={`text-xl font-extrabold ${textClass}`}>{requiredFinal.toFixed(2)}</p>
                        <p className="text-xs font-semibold text-slate-400 uppercase">Cần đạt / 10</p>
                      </>
                    )}
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// LOGIC CŨ CỦA BẠN (TÍNH GPA HỌC KỲ)
// ==========================================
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

export default function CombinedGPACalculator() {
  const [activeTab, setActiveTab] = useState<"gpa" | "subject">("gpa");

  // State cũ
  const [subjects, setSubjects] = useState<Subject[]>(INITIAL_SUBJECTS);
  const [calculated, setCalculated] = useState<{ gpa: number; totalCredits: number; subjectCount: number; maxGrade: number; } | null>(null);
  const [targetType, setTargetType] = useState<string>("custom");
  const [targetGpa, setTargetGpa] = useState<string>("3.20");
  const [totalProgramCredits, setTotalProgramCredits] = useState<string>("");
  const [predictionResult, setPredictionResult] = useState<{ type: "success" | "warning" | "error"; message: string; } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addSubject = () => setSubjects((prev) => [...prev, { id: Date.now().toString(), included: true, name: "", credits: "3", grade: "" }]);
  const removeSubject = (id: string) => setSubjects((prev) => prev.filter((s) => s.id !== id));
  const updateSubject = (id: string, field: keyof Subject, value: string | boolean) => setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));

  const computeResults = (list: Subject[]) => {
    const valid = list.filter((s) => {
      if (!s.included) return false;
      const c = parseFloat(s.credits);
      const g = parseFloat(s.grade);
      return !isNaN(c) && c > 0 && !isNaN(g) && g >= 0 && g <= 4;
    });

    if (valid.length === 0) { setCalculated(null); return null; }
    const totalCredits = valid.reduce((sum, s) => sum + parseFloat(s.credits), 0);
    const totalPoints = valid.reduce((sum, s) => sum + parseFloat(s.credits) * parseFloat(s.grade), 0);
    const maxGrade = Math.max(...valid.map((s) => parseFloat(s.grade)));
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
    const result = { gpa, totalCredits, subjectCount: valid.length, maxGrade };
    setCalculated(result);
    return result;
  };

  const handleCalculate = () => computeResults(subjects);
  const handleSimulate = () => { setSubjects(SAMPLE_SUBJECTS); computeResults(SAMPLE_SUBJECTS); };
  const handleReset = () => { setSubjects(INITIAL_SUBJECTS.map((s, idx) => ({ ...s, id: `${Date.now()}-${idx}` }))); setCalculated(null); setPredictionResult(null); };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string; if (!text) return;
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed: Subject[] = [];
      lines.forEach((line, idx) => {
        const parts = line.split(/[,;\t]/).map((p) => p.trim());
        if (parts.length >= 2) {
          if (idx === 0 && isNaN(parseFloat(parts[1]))) return;
          parsed.push({ id: `imp-${Date.now()}-${idx}`, included: true, name: parts[0] || "", credits: !isNaN(parseFloat(parts[1])) ? parts[1] : "3", grade: parts[2] && !isNaN(parseFloat(parts[2])) ? parts[2] : "" });
        }
      });
      if (parsed.length > 0) { setSubjects(parsed); computeResults(parsed); }
    };
    reader.readAsText(file); e.target.value = "";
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

    if (isNaN(target) || target < 0 || target > 4) { setPredictionResult({ type: "error", message: "GPA mục tiêu phải nằm trong khoảng 0.00 – 4.00." }); return; }
    if (isNaN(totalTC) || totalTC <= 0) { setPredictionResult({ type: "error", message: "Vui lòng nhập Tổng TC toàn khoá hợp lệ." }); return; }

    const earnedCredits = current ? current.totalCredits : 0;
    const currentGpa = current ? current.gpa : 0;
    const remainingCredits = totalTC - earnedCredits;

    if (remainingCredits <= 0) {
      setPredictionResult({ type: currentGpa >= target ? "success" : "warning", message: currentGpa >= target ? `Bạn đã hoàn thành đủ tín chỉ và đạt GPA ${currentGpa.toFixed(2)} ≥ ${target.toFixed(2)}.` : `Bạn đã hết tín chỉ còn lại. GPA hiện tại là ${currentGpa.toFixed(2)}.` });
      return;
    }

    const requiredGpa = (target * totalTC - currentGpa * earnedCredits) / remainingCredits;
    if (requiredGpa > 4.0) {
      setPredictionResult({ type: "error", message: `Cần trung bình ${requiredGpa.toFixed(2)}/4.0 cho ${remainingCredits} TC còn lại — vượt quá mức tối đa 4.00.` });
    } else if (requiredGpa <= 0) {
      setPredictionResult({ type: "success", message: `Bạn đã chắc chắn đạt mục tiêu! Chỉ cần hoàn thành ${remainingCredits} TC còn lại.` });
    } else {
      setPredictionResult({ type: "success", message: `Cần đạt trung bình ${requiredGpa.toFixed(2)}/4.0 cho ${remainingCredits} TC còn lại.` });
    }
  };

  const classification = calculated ? getClassification(calculated.gpa) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#6d28d9] font-sans pb-16">
      <header className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between text-white">
        <Link href="/" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-sm font-medium transition">
          <ArrowLeft size={16} /> <span>Trang chủ</span>
        </Link>
        <div className="flex items-center gap-2 text-sm font-semibold bg-white/15 px-3.5 py-1.5 rounded-full backdrop-blur-md">
          <Calculator size={16} /> <span>Công cụ Tính điểm</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        
        {/* TABS CHUYỂN ĐỔI CHẾ ĐỘ */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex bg-white/10 backdrop-blur-md p-1.5 rounded-2xl shadow-sm border border-white/20">
            <button
              onClick={() => setActiveTab("gpa")}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeTab === "gpa" ? "bg-white text-violet-700 shadow-md" : "text-white hover:bg-white/10"
              }`}
            >
              Tính GPA Học kỳ
            </button>
            <button
              onClick={() => setActiveTab("subject")}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeTab === "subject" ? "bg-white text-violet-700 shadow-md" : "text-white hover:bg-white/10"
              }`}
            >
              Tính Điểm Môn lẻ
            </button>
          </div>
        </div>

        {/* RENDER TAB 1: TÍNH ĐIỂM MÔN LẺ */}
        {activeTab === "subject" && <SingleSubjectCalculator />}

        {/* RENDER TAB 2: TÍNH GPA HỌC KỲ (CODE CŨ CỦA BẠN) */}
        {activeTab === "gpa" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start animate-in fade-in duration-500">
            <div className="space-y-6">
              <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-5 sm:p-7">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                    <LayoutGrid size={16} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-800">Học kỳ 1</h2>
                </div>

                <div className="hidden sm:grid grid-cols-[28px_40px_1fr_80px_115px_64px_36px] gap-3 items-center px-2 pb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <div className="text-center">#</div>
                  <div className="text-center">Tính</div>
                  <div>Tên môn học</div>
                  <div className="text-center">Tín chỉ</div>
                  <div className="text-center">Điểm <span className="text-rose-500">(MAX 4.0)</span></div>
                  <div className="text-center">Hệ chữ</div>
                  <div></div>
                </div>

                <div className="space-y-3">
                  {subjects.map((sub, index) => {
                    const letter = getLetterGrade(sub.grade);
                    return (
                      <div key={sub.id} className="grid grid-cols-1 sm:grid-cols-[28px_40px_1fr_80px_115px_64px_36px] gap-3 items-center p-3 sm:p-2 rounded-2xl border border-slate-100 sm:border-transparent bg-slate-50/60 sm:bg-transparent hover:bg-slate-50/80 transition">
                        <div className="hidden sm:block text-center text-sm font-medium text-slate-400">{index + 1}</div>
                        <div className="flex items-center justify-between sm:justify-center">
                          <span className="sm:hidden text-xs font-semibold text-slate-500">Môn #{index + 1}</span>
                          <input type="checkbox" checked={sub.included} onChange={(e) => updateSubject(sub.id, "included", e.target.checked)} className="w-4 h-4 rounded accent-violet-600 cursor-pointer" />
                        </div>
                        <input type="text" placeholder="Tên môn (tùy chọn)..." value={sub.name} onChange={(e) => updateSubject(sub.id, "name", e.target.value)} className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition" />
                        <input type="number" min="1" max="15" value={sub.credits} onChange={(e) => updateSubject(sub.id, "credits", e.target.value)} className="w-full h-10 px-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-center focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition" />
                        <input type="number" step="0.1" min="0" max="4" placeholder="VD: 3.5" value={sub.grade} onChange={(e) => updateSubject(sub.id, "grade", e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-center focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition" />
                        <div className="flex justify-center">
                          <span className={`inline-flex items-center justify-center min-w-[40px] h-7 px-2.5 rounded-full text-xs font-bold ${letter === "—" ? "bg-slate-100 text-slate-400" : "bg-violet-100 text-violet-700"}`}>{letter}</span>
                        </div>
                        <div className="flex justify-end sm:justify-center">
                          <button type="button" onClick={() => removeSubject(sub.id)} className="w-7 h-7 rounded-full border border-rose-200 bg-rose-50/70 text-rose-500 hover:bg-rose-100 flex items-center justify-center transition"><X size={14} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                  <button type="button" onClick={addSubject} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 text-sm font-semibold transition"><Plus size={16} /> <span>Thêm môn</span></button>
                  <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleImportCSV} className="hidden" />
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 text-sm font-semibold transition"><FileSpreadsheet size={16} /> <span>Nhập Excel</span></button>
                  <button type="button" onClick={handleSimulate} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/70 text-sm font-semibold transition"><FlaskConical size={16} /> <span>Giả lập</span></button>
                  <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-sm font-semibold transition"><RotateCcw size={15} /> <span>Làm lại</span></button>
                  <button type="button" onClick={handleCalculate} className="flex-1 sm:flex-none sm:ml-auto inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-sm font-bold shadow-lg shadow-violet-600/30 transition"><Calculator size={16} /> <span>Tính GPA</span></button>
                </div>
              </div>

              <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-5 sm:p-7">
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center"><LayoutGrid size={16} /></div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">Bảng xếp loại theo quy chế Bộ GD&amp;ĐT</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-bold text-violet-600 mb-3">Hệ 4 (GPA tích lũy)</h3>
                    <div className="overflow-hidden rounded-2xl border border-slate-100">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-semibold"><tr><th className="py-2.5 px-3">Xếp loại</th><th className="py-2.5 px-3">GPA</th><th className="py-2.5 px-3">Hệ chữ</th></tr></thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">Xuất sắc</span></td><td className="py-2.5 px-3 font-medium">3.60 – 4.00</td><td className="py-2.5 px-3 font-medium">A, A+</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">Giỏi</span></td><td className="py-2.5 px-3 font-medium">3.20 – 3.59</td><td className="py-2.5 px-3 font-medium">B+</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-700">Khá</span></td><td className="py-2.5 px-3 font-medium">2.50 – 3.19</td><td className="py-2.5 px-3 font-medium">B</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">Trung bình</span></td><td className="py-2.5 px-3 font-medium">2.00 – 2.49</td><td className="py-2.5 px-3 font-medium">C</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">Yếu</span></td><td className="py-2.5 px-3 font-medium">1.00 – 1.99</td><td className="py-2.5 px-3 font-medium">D</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">Kém</span></td><td className="py-2.5 px-3 font-medium">Dưới 1.00</td><td className="py-2.5 px-3 font-medium">F</td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 mb-3">Hệ 10 (Điểm trung bình)</h3>
                    <div className="overflow-hidden rounded-2xl border border-slate-100">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-slate-400 font-semibold"><tr><th className="py-2.5 px-3">Xếp loại</th><th className="py-2.5 px-3">Điểm TB</th><th className="py-2.5 px-3">Ghi chú</th></tr></thead>
                        <tbody className="divide-y divide-slate-100 text-slate-500">
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600">Xuất sắc</span></td><td className="py-2.5 px-3">9.00 – 10</td><td className="py-2.5 px-3">Excellent</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600">Giỏi</span></td><td className="py-2.5 px-3">8.00 – 8.99</td><td className="py-2.5 px-3">Very Good</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-600">Khá</span></td><td className="py-2.5 px-3">7.00 – 7.99</td><td className="py-2.5 px-3">Good</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-600">Trung bình</span></td><td className="py-2.5 px-3">5.00 – 6.99</td><td className="py-2.5 px-3">Average</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-600">Yếu</span></td><td className="py-2.5 px-3">4.00 – 4.99</td><td className="py-2.5 px-3">Weak</td></tr>
                          <tr><td className="py-2.5 px-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-600">Kém</span></td><td className="py-2.5 px-3">Dưới 4.00</td><td className="py-2.5 px-3">Fail</td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-[#f8f7ff] rounded-3xl shadow-xl shadow-indigo-950/15 p-6">
                <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-400 mb-5">Kết quả học kỳ</p>
                <div className="flex justify-center mb-5">
                  <div className="w-36 h-36 rounded-full bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 p-1.5 shadow-xl shadow-violet-500/30 flex items-center justify-center">
                    <div className="w-full h-full rounded-full bg-gradient-to-b from-white/15 to-transparent flex flex-col items-center justify-center text-white">
                      <GraduationCap size={20} className="mb-1 opacity-90" />
                      <span className="text-3xl font-extrabold leading-none">{calculated ? calculated.gpa.toFixed(2) : "—"}</span>
                      <span className="text-xs text-white/80 mt-1 font-medium">/ 4.0</span>
                    </div>
                  </div>
                </div>
                <div className="mb-4">
                  {classification ? (
                    <div className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-center ${classification.color}`}>Xếp loại: {classification.label}</div>
                  ) : (
                    <div className="w-full py-2 px-3 rounded-xl bg-slate-200/60 text-slate-500 text-xs font-semibold flex items-center justify-center gap-1.5"><Info size={14} /> <span>Chưa có điểm</span></div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2.5 mb-3">
                  <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100"><div className="text-base font-bold text-violet-600">{calculated ? calculated.totalCredits : "—"}</div><div className="text-[11px] text-slate-400 mt-0.5">Tín chỉ</div></div>
                  <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100"><div className="text-base font-bold text-violet-600">{calculated ? calculated.subjectCount : "—"}</div><div className="text-[11px] text-slate-400 mt-0.5">Môn học</div></div>
                  <div className="bg-white rounded-2xl p-3 text-center shadow-xs border border-slate-100"><div className="text-base font-bold text-violet-600">{calculated ? calculated.maxGrade.toFixed(1) : "—"}</div><div className="text-[11px] text-slate-400 mt-0.5">Điểm cao nhất</div></div>
                </div>
                <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-100 flex items-center justify-between">
                  <div><div className="text-[11px] text-slate-400 font-medium">GPA tích lũy</div><div className="text-base font-bold text-slate-800">{calculated ? calculated.gpa.toFixed(2) : "—"}</div></div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${classification ? classification.color : "bg-slate-100 text-slate-400"}`}>{classification ? classification.label : "—"}</span>
                </div>
              </div>

              <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/15 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center"><Target size={14} /></div>
                  <h3 className="text-sm font-bold text-slate-800">Dự đoán mục tiêu tốt nghiệp</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Muốn tốt nghiệp loại</label>
                    <select value={targetType} onChange={(e) => handleTargetTypeChange(e.target.value)} className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition">
                      <option value="custom">— Tự nhập GPA —</option>
                      <option value="xuatsac">Xuất sắc (3.60)</option>
                      <option value="gioi">Giỏi (3.20)</option>
                      <option value="kha">Khá (2.50)</option>
                      <option value="trungbinh">Trung bình (2.00)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">GPA mục tiêu</label>
                    <input type="number" step="0.01" min="0" max="4" value={targetGpa} onChange={(e) => { setTargetType("custom"); setTargetGpa(e.target.value); }} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition" />
                  </div>
                </div>
                <div className="mb-2.5">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tổng TC toàn khoá</label>
                  <div className="flex gap-2">
                    <input type="number" min="1" placeholder="VD: 130" value={totalProgramCredits} onChange={(e) => setTotalProgramCredits(e.target.value)} className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition" />
                    <button type="button" onClick={handlePredict} className="px-4 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-violet-600/25 transition">Dự đoán</button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">Tín chỉ còn lại = Tổng TC toàn khoá – tín chỉ đã có điểm.</p>
                {predictionResult && (
                  <div className={`mt-3 p-3 rounded-xl text-xs font-medium ${predictionResult.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : predictionResult.type === "warning" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                    {predictionResult.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}