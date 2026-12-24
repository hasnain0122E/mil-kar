import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/figtree";
import "@fontsource/noto-nastaliq-urdu/400.css";
import "@fontsource/noto-nastaliq-urdu/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mil Kar",
  description: "One family. One verified case. Many hands.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <p className="bg-ink px-4 py-1.5 text-center text-sm font-medium text-paper">
          Demo data, no real payments
        </p>
        <header className="mx-auto w-full max-w-2xl px-4 pt-3">
          <Link href="/" className="inline-flex min-h-12 items-center gap-2 text-lg font-bold">
            Mil Kar
            <span lang="ur" dir="rtl" className="text-action">
              مل کر
            </span>
          </Link>
        </header>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-16">{children}</main>
      </body>
    </html>
  );
}
