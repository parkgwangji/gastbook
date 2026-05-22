import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "블리고 (Bligo) - 대학생 실시간 학과 방명록 서비스",
  description: "우리 학과, 동아리의 특별한 순간들을 기록하고 나누는 실시간 디지털 방명록 플랫폼",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="theme-default">{children}</body>
    </html>
  );
}
