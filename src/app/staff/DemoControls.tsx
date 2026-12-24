"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { api, messageOf } from "@/components/api";
import { Button, buttonClass, Notice, Section } from "@/components/ui";

/** QR code for partners, tomorrow's meals and the demo reset. */
export function DemoControls({ onReset }: { onReset: () => Promise<void> }) {
  const [join, setJoin] = useState<{ link: string; image: string } | null>(null);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const link = `${window.location.origin}/org/join`;
    QRCode.toDataURL(link, { width: 640, margin: 2, color: { dark: "#14213d", light: "#ffffff" } }).then(
      (image) => setJoin({ link, image }),
      () => setJoin({ link, image: "" }),
    );
  }, []);

  async function reset() {
    setBusy(true);
    try {
      await api("/staff/reset", { method: "POST" });
      await onReset();
      setResult({ ok: true, text: "The demo data is fresh. Partners need to join again." });
    } catch (error) {
      setResult({ ok: false, text: messageOf(error) });
    }
    setAsked(false);
    setBusy(false);
  }

  return (
    <>
      <Section title="Invite organisations">
        <p>Scan to join and see the shared gaps.</p>
        {join?.image && (
          // eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise
          <img src={join.image} alt="QR code to join as an organisation" className="mt-4 w-full max-w-80 rounded-lg" />
        )}
        {join && (
          <a href={join.link} className="mt-2 inline-flex min-h-12 items-center underline underline-offset-4 wrap-anywhere">
            {join.link}
          </a>
        )}
      </Section>
      <Section title="Demo">
        <div className="flex flex-wrap gap-3">
          <Link href="/staff/meals" className={buttonClass("plain")}>
            Tomorrow&apos;s meals
          </Link>
          {!asked && (
            <Button
              kind="danger"
              onClick={() => {
                setAsked(true);
                setResult(null);
              }}
            >
              Reset demo
            </Button>
          )}
        </div>
        {asked && (
          <div className="mt-4 space-y-3 rounded-lg border-2 border-danger/50 p-4">
            <p className="font-semibold">Delete every case and pledge, and load the demo data again?</p>
            <div className="flex gap-3">
              <Button kind="danger" className="flex-1" disabled={busy} onClick={reset}>
                {busy ? "Resetting…" : "Yes, reset"}
              </Button>
              <Button kind="plain" className="flex-1" disabled={busy} onClick={() => setAsked(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {result && (
          <div className="mt-4">
            <Notice kind={result.ok ? "info" : "error"}>{result.text}</Notice>
          </div>
        )}
      </Section>
    </>
  );
}
