"use client";
import dynamic from 'next/dynamic';

// Tắt Server-Side Rendering cho component này
const NotesApp = dynamic(() => import('./NotesApp'), { ssr: false });

export default function Page() {
  return <NotesApp />;
}