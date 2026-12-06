import { ClerkProvider } from "@clerk/nextjs";
import { koKR } from "@clerk/localizations";
import type { Metadata } from "next";
import { Suspense } from "react";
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
  title: "AI 뉴스 수집기",
  description: "해외 AI 뉴스를 한국어로 번역·요약해 카테고리별로 보여줍니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* cacheComponents: ClerkProvider가 요청 데이터를 읽으므로 Suspense 안에 둔다 */}
        <Suspense>
          <ClerkProvider localization={koKR}>{children}</ClerkProvider>
        </Suspense>
      </body>
    </html>
  );
}
