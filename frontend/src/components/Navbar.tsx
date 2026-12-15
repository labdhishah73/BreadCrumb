"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const linkClass = (href: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      pathname.startsWith(href)
        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
        : "text-gray-300 hover:text-white hover:bg-white/5"
    }`;

  return (
    <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg text-white">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" />
            Breadcrumb
          </Link>
          <nav className="flex items-center gap-2">
            <Link href="/dashboard" className={linkClass("/dashboard")}>
              Dashboard
            </Link>
            <Link href="/import" className={linkClass("/import")}>
              Import Sheet
            </Link>
            <Link href="/history" className={linkClass("/history")}>
              History & Mistakes
            </Link>
          </nav>
        </div>

        <button
          onClick={() => {
            clearAuth();
            router.push("/");
          }}
          className="text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg border border-gray-800 hover:border-gray-700"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
