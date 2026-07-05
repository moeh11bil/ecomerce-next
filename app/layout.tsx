import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AuthStatus from "@/components/layout/AuthStatus";
import WebSocketInit from "@/components/layout/WebSocketInit";

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "e-commerce",
  description: "App Toko Online",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${inter.className} bg-gray-50 text-gray-900 min-h-screen flex flex-col`}>
        <Toaster position="top-right" />
        <WebSocketInit />
        <Header>
          <AuthStatus />
        </Header>
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">{children}</main>
        <Footer />
      </body>
    </html>
  )
}