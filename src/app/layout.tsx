import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "LectureFlow — Turn lectures into lasting knowledge",
  description:
    "AI-powered learning platform that transforms YouTube lectures and transcripts into structured notes, flashcards, quizzes, and personalized revision with Geniffy persistent memory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#09090B] text-[#FAFAFA] antialiased selection:bg-[#A3E635] selection:text-[#09090B]">
        {children}
      </body>
    </html>
  );
}
