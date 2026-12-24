"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button, buttonClass, inputClass, TwoLines, Ur } from "./ui";

/** Shown once after sending. Only rendered in the browser, so window is available. */
export function SavedLink({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const path = `/c/${token}`;
  const link = `${window.location.origin}${path}`;

  async function copy() {
    input.current?.select();
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(document.execCommand("copy")); // pages without HTTPS
    }
  }

  return (
    <div className="space-y-6">
      <h1>
        <Ur className="block text-3xl font-bold">آپ کی درخواست مل گئی</Ur>
        <span className="text-2xl font-bold">We have your request</span>
      </h1>
      <p>
        <TwoLines text="A caseworker will call you. Keep this private link. It shows what is happening with your request. · ہمارا کیس ورکر آپ کو فون کرے گا۔ یہ لنک سنبھال کر رکھیں۔ اس سے آپ اپنی درخواست کا حال دیکھ سکتے ہیں۔" />
      </p>
      <div>
        <label htmlFor="link" className="font-semibold">
          Your private link
        </label>
        <input id="link" ref={input} readOnly value={link} className={`${inputClass} mt-1`} onFocus={(e) => e.target.select()} />
      </div>
      <Button className="w-full text-lg" onClick={copy}>
        {copied ? "Copied" : "Copy the link"} <Ur>{copied ? "کاپی ہو گیا" : "لنک کاپی کریں"}</Ur>
      </Button>
      <Link href={path} className={`${buttonClass("plain")} w-full`}>
        See my status <Ur>اپنی درخواست دیکھیں</Ur>
      </Link>
      <p className="text-ink/80">Anyone with this link can see the status, so share it only with people you trust.</p>
    </div>
  );
}
