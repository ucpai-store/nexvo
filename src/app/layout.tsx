import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "NEXVO - Modern Digital Asset Management Platform",
  description: "Build Value, Grow Future. A trusted global digital asset management platform based on commodities.",
  keywords: ["NEXVO", "digital assets", "commodities", "gold", "investment", "asset management"],
  icons: {
    icon: "/nexvo-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground font-[Poppins,sans-serif]">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
