import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "Agent Dashboard", description: "Hao's command center" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <header className="border-b border-edge px-6 py-4 flex items-center justify-between sticky top-0 bg-ink/80 backdrop-blur z-10">
          <Link href="/" className="font-semibold tracking-tight text-lg">
            <span className="text-accent">◆</span> Agent Dashboard
          </Link>
          <nav className="flex gap-5 text-sm text-zinc-400">
            <Link href="/" className="hover:text-white">Agents</Link>
            <Link href="/tools/fitness" className="hover:text-white">Fitness</Link>
            <Link href="/tools/weight" className="hover:text-white">Weight</Link>
          </nav>
        </header>
        <main className="px-6 py-8 max-w-7xl mx-auto">{children}</main>
      </body>
    </html>
  );
}
