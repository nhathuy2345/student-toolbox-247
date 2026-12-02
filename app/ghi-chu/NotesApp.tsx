"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, Trash2, StickyNote, Clock } from "lucide-react";

type Note = {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
};

export default function NotesApp() {
  const [notes, setNotes] = useState<Note[]>(() => {
    if (typeof window === "undefined") return [];
    const savedNotes = localStorage.getItem("student-toolbox-notes");
    if (!savedNotes) return [];
    try {
      return JSON.parse(savedNotes);
    } catch (e) {
      console.error("Lỗi đọc ghi chú", e);
      return [];
    }
  });
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Hàm lưu vào LocalStorage mỗi khi mảng notes thay đổi
  const saveNotes = (newNotes: Note[]) => {
    setNotes(newNotes);
    localStorage.setItem("student-toolbox-notes", JSON.stringify(newNotes));
  };

  const addNote = () => {
    if (!title.trim() && !content.trim()) return;
    const newNote: Note = {
      id: Date.now().toString(),
      title: title.trim() || "Ghi chú không tên",
      content: content.trim(),
      updatedAt: Date.now(),
    };
    saveNotes([newNote, ...notes]);
    setTitle("");
    setContent("");
  };

  const deleteNote = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa ghi chú này?")) {
      saveNotes(notes.filter((note) => note.id !== id));
    }
  };

  const filteredNotes = notes.filter(
    (note) =>
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30 pb-20">
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <StickyNote size={18} className="text-emerald-500" /> Ghi chú thông minh
            </h1>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* FORM THÊM */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xl sticky top-24">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Tạo ghi chú mới</h2>
              <div className="space-y-4">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Tiêu đề..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all dark:text-white font-semibold"
                />
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Nội dung ghi chú..."
                  className="w-full h-32 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all dark:text-white resize-none"
                />
                <button
                  onClick={addNote}
                  disabled={!title.trim() && !content.trim()}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  <Plus size={18} /> Lưu Ghi Chú
                </button>
              </div>
            </div>
          </div>

          {/* DANH SÁCH */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                <Search size={18} />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm ghi chú..."
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all dark:text-white"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700">
                <StickyNote size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-600 dark:text-slate-400">Chưa có ghi chú nào</h3>
                <p className="text-sm text-slate-400 mt-1">Hãy tạo ghi chú đầu tiên của bạn ở cột bên trái.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredNotes.map((note) => (
                  <div key={note.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full relative">
                    <button
                      onClick={() => deleteNote(note.id)}
                      className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                    <h3 className="font-bold text-slate-900 dark:text-white text-lg pr-8 mb-2 line-clamp-1">{note.title}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm flex-1 whitespace-pre-wrap line-clamp-4">{note.content}</p>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock size={12} /> {formatDate(note.updatedAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}