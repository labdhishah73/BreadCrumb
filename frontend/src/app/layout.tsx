import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Breadcrumb — AI DSA Tutor",
  description: "Learn DSA one small hint at a time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
