"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, UploadCloud, CheckCircle2, XCircle, RefreshCw, AlertCircle, Award } from "lucide-react";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export default function QuizGenerator() {
  const [fileText, setFileText] = useState("");
  const [fileName, setFileName] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Trạng thái bài thi
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Xử lý Upload File (Word hoặc Txt)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setError("");
    setIsLoading(true);

    try {
      if (file.name.endsWith(".txt")) {
        const text = await file.text();
        setFileText(text);
      } else if (file.name.endsWith(".docx")) {
        // Đọc file Word bằng mammoth
        const mammoth = (await import("mammoth")).default;
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setFileText(result.value);
      } else {
        throw new Error("Chỉ hỗ trợ file .docx hoặc .txt");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi đọc file");
      setFileName("");
      setFileText("");
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Gọi AI tạo đề
  const generateQuiz = async () => {
    if (!fileText) return;
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fileText, numQuestions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setQuiz(data.quiz);
      setAnswers({});
      setIsSubmitted(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Chấm điểm
  const calculateScore = () => {
    if (!quiz) return 0;
    let correct = 0;
    quiz.forEach((q, index) => {
      if (answers[index] === q.correctIndex) correct++;
    });
    return correct;
  };

  const handleSelectAnswer = (questionIndex: number, optionIndex: number) => {
    if (isSubmitted) return; // Không cho đổi đáp án khi đã nộp
    setAnswers({ ...answers, [questionIndex]: optionIndex });
  };

  const resetQuiz = () => {
    setQuiz(null);
    setFileText("");
    setFileName("");
    setAnswers({});
    setIsSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 size={18} className="text-teal-500" /> Tạo Đề Trắc nghiệm
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-8">
        
        {error && (
          <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl flex items-center gap-2 border border-rose-200">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {/* GIAO DIỆN 1: UPLOAD VÀ CÀI ĐẶT */}
        {!quiz && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition mb-6"
            >
              <UploadCloud size={48} className={`mb-4 ${fileText ? "text-emerald-500" : "text-teal-500"}`} />
              <p className="text-lg font-bold text-slate-700 dark:text-slate-300">
                {fileName || "Chọn file Word (.docx) hoặc Text (.txt)"}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {fileText ? `Đã trích xuất ${fileText.length} ký tự` : "Hệ thống sẽ dùng AI để đọc hiểu và tạo đề"}
              </p>
            </div>
            <input type="file" accept=".docx,.txt" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />

            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Số lượng câu hỏi:</label>
                <select 
                  value={numQuestions} 
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value={5}>5 câu</option>
                  <option value={10}>10 câu</option>
                  <option value={15}>15 câu</option>
                  <option value={20}>20 câu</option>
                  <option value={30}>30 câu</option>
                </select>
              </div>
              <button
                onClick={generateQuiz}
                disabled={isLoading || !fileText}
                className="w-full md:w-auto px-8 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl shadow-lg shadow-teal-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? <><RefreshCw size={18} className="animate-spin" /> AI đang tạo đề...</> : "Tạo đề ngay"}
              </button>
            </div>
          </div>
        )}

        {/* GIAO DIỆN 2: LÀM BÀI THI */}
        {quiz && !isSubmitted && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Bài kiểm tra: {quiz.length} câu</h2>
              <button onClick={resetQuiz} className="text-sm text-rose-500 font-semibold hover:underline">Hủy bài thi</button>
            </div>

            {quiz.map((q, qIndex) => (
              <div key={qIndex} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 flex gap-2">
                  <span className="text-teal-500">Câu {qIndex + 1}:</span> {q.question}
                </h3>
                <div className="space-y-2">
                  {q.options.map((opt, oIndex) => (
                    <label 
                      key={oIndex} 
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        answers[qIndex] === oIndex 
                          ? "border-teal-500 bg-teal-50 dark:bg-teal-500/10" 
                          : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                    >
                      <input 
                        type="radio" 
                        name={`question-${qIndex}`} 
                        checked={answers[qIndex] === oIndex}
                        onChange={() => handleSelectAnswer(qIndex, oIndex)}
                        className="w-4 h-4 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <button
              onClick={() => setIsSubmitted(true)}
              disabled={Object.keys(answers).length < quiz.length}
              className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-2xl shadow-xl transition disabled:opacity-50"
            >
              Nộp bài & Chấm điểm
            </button>
            {Object.keys(answers).length < quiz.length && (
              <p className="text-center text-sm text-slate-500">Vui lòng trả lời hết tất cả các câu để nộp bài.</p>
            )}
          </div>
        )}

        {/* GIAO DIỆN 3: KẾT QUẢ */}
        {quiz && isSubmitted && (
          <div className="space-y-6">
            <div className="bg-linear-to-tr from-teal-500 to-emerald-400 rounded-3xl p-10 text-white shadow-xl text-center">
              <Award size={64} className="mx-auto mb-4 opacity-80" />
              <h2 className="text-2xl font-medium mb-2">Kết quả của bạn</h2>
              <div className="text-6xl font-extrabold mb-2">
                {calculateScore()} <span className="text-3xl opacity-70">/ {quiz.length}</span>
              </div>
              <p className="text-teal-50 font-medium">
                Đạt {Math.round((calculateScore() / quiz.length) * 100)}%
              </p>
            </div>

            <div className="space-y-4 mt-8">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Xem lại bài làm</h3>
              {quiz.map((q, qIndex) => {
                const isCorrect = answers[qIndex] === q.correctIndex;
                return (
                  <div key={qIndex} className={`p-6 rounded-2xl border-2 ${isCorrect ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/5" : "border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-500/5"}`}>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-start gap-2">
                      {isCorrect ? <CheckCircle2 className="text-emerald-500 shrink-0" size={20} /> : <XCircle className="text-rose-500 shrink-0" size={20} />}
                      Câu {qIndex + 1}: {q.question}
                    </h4>
                    <div className="space-y-1 ml-7 text-sm">
                      {q.options.map((opt, oIndex) => {
                        let textClass = "text-slate-600 dark:text-slate-400";
                        if (oIndex === q.correctIndex) textClass = "text-emerald-600 font-bold dark:text-emerald-400";
                        else if (oIndex === answers[qIndex]) textClass = "text-rose-600 line-through dark:text-rose-400";
                        
                        return (
                          <div key={oIndex} className={`flex gap-2 ${textClass}`}>
                            <span>{String.fromCharCode(65 + oIndex)}.</span>
                            <span>{opt}</span>
                            {oIndex === q.correctIndex && <CheckCircle2 size={16} className="ml-2" />}
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-3 ml-7 p-3 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-600 dark:text-slate-400 border border-slate-100 dark:border-slate-800 italic">
                      💡 Giải thích: {q.explanation}
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={resetQuiz} className="w-full py-4 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-2xl hover:bg-slate-300 dark:hover:bg-slate-700 transition">
              Tạo bài kiểm tra mới
            </button>
          </div>
        )}

      </main>
    </div>
  );
}