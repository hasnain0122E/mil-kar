import type { ComponentProps, ReactNode } from "react";

const KIND = {
  main: "bg-action text-white hover:bg-action/90",
  plain: "border-2 border-ink/25 bg-white text-ink hover:border-ink/60",
  danger: "border-2 border-danger/50 bg-white text-danger hover:border-danger",
};

export const buttonClass = (kind: keyof typeof KIND = "main") =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${KIND[kind]}`;

export function Button({ kind, className = "", ...props }: ComponentProps<"button"> & { kind?: keyof typeof KIND }) {
  return <button type="button" className={`${buttonClass(kind)} ${className}`} {...props} />;
}

export const inputClass =
  "block min-h-12 w-full rounded-lg border-2 border-ink/25 bg-white px-3 py-2 text-base text-ink focus:border-action";

export function Ur({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span lang="ur" dir="rtl" className={className}>
      {children}
    </span>
  );
}

/** English on the left, Urdu on the right. */
export function Both({ en, ur }: { en: string; ur: string }) {
  return (
    <span className="flex flex-wrap items-center justify-between gap-x-4">
      <span>{en}</span>
      <Ur className="ml-auto">{ur}</Ur>
    </span>
  );
}

/** A message written as "English · اردو", each part in its own font. */
export function TwoLines({ text }: { text: string }) {
  const [en, ur] = text.split(" · ");
  return (
    <>
      <span className="block">{en}</span>
      {ur && <Ur className="block">{ur}</Ur>}
    </>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "error"; children: ReactNode }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-lg px-4 py-3 ${kind === "error" ? "bg-danger/10 text-danger" : "bg-fund/20"}`}
    >
      {children}
    </div>
  );
}

export const Loading = () => (
  <p role="status" className="py-12 text-center text-ink/70">
    Loading…
  </p>
);

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 border-t-2 border-ink/10 pt-6">
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
