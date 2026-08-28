import type { Metadata } from "next";
import { Instrument_Serif, Instrument_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Kanban — Papan kerja yang keliatan",
  description: "Kelola tugas dengan papan, daftar, dan kartu. Drag & drop presisi, checklist, label, dan komentar — tanpa ribet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${display.variable} ${sans.variable} ${mono.variable} min-h-screen`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
