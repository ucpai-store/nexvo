import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "NEXVO - Platform Manajemen Aset Digital Modern",
  description: "Build Value, Grow Future. Platform manajemen aset digital berbasis komoditas terpercaya.",
  keywords: ["NEXVO", "aset digital", "komoditas", "emas", "investasi", "manajemen aset"],
  icons: {
    icon: "/nexvo-logo-shield.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground font-[Poppins,sans-serif]">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
