"use client";

import { useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/components/api";
import { CaseFields } from "@/components/CaseFields";
import { type CaseForm, EMPTY_FORM, findErrors, type FormErrors, mergeDraft, toPayload, withTypedText } from "@/components/caseForm";
import { Consent, type ConsentValue } from "@/components/Consent";
import { shrinkPhoto } from "@/components/photo";
import { Recorder } from "@/components/Recorder";
import { SavedLink } from "@/components/SavedLink";
import { Both, Button, buttonClass, inputClass, Notice, TwoLines, Ur } from "@/components/ui";
import type { DraftCase } from "@/core/types";

type Step = "tell" | "check" | "consent" | "sent";
const STEPS = [
  { key: "tell", en: "Tell us", ur: "بتائیں" },
  { key: "check", en: "Check", ur: "دیکھیں" },
  { key: "consent", en: "Agree and send", ur: "اجازت دیں اور بھیجیں" },
];

export default function RequestPage() {
  const [step, setStep] = useState<Step>("tell");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; base64: string } | null>(null);
  const [text, setText] = useState("");
  const [form, setForm] = useState<CaseForm>(EMPTY_FORM);
  const [questions, setQuestions] = useState<string[]>([]);
  const [drafted, setDrafted] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [consent, setConsent] = useState<ConsentValue>({ gap: false, full: false });
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const reading = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step === "tell") return;
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [step]);

  function openForm(message: string | null) {
    reading.current?.abort();
    reading.current = null;
    setBusy(false);
    setForm((f) => withTypedText(f, text));
    setNote(message);
    setStep("check");
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setNote(null);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setNote("We could not open this photo. Please try another one, or go on without it. · یہ تصویر نہیں کھل سکی۔ دوسری تصویر لگائیں یا تصویر کے بغیر آگے بڑھیں۔");
    }
  }

  async function read() {
    const turn = new AbortController();
    reading.current = turn;
    setBusy(true);
    setNote(null);
    const body = new FormData();
    if (text.trim()) body.set("text", text.trim());
    if (audio) body.set("audio", audio, "voice");
    if (photo) body.set("image", photo.blob, "photo.jpg");
    try {
      const draft = await api<DraftCase>("/intake/extract", { body, signal: turn.signal });
      if (reading.current !== turn) return; // the person moved on to the form
      setForm((f) => mergeDraft(f, draft));
      setQuestions(draft.missingInfo);
      setDrafted(true);
      openForm(null);
    } catch {
      if (reading.current !== turn) return;
      openForm("We could not read this just now. Please fill in the form yourself. What you typed is still here. · ہم ابھی یہ نہیں پڑھ سکے۔ براہ کرم فارم خود بھر دیں۔");
    }
  }

  function check() {
    const found = findErrors(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setNote(null);
    setStep("consent");
  }

  async function send() {
    setBusy(true);
    setNote(null);
    try {
      const sent = await api<{ token: string }>("/cases", {
        body: { ...toPayload(form), photo: photo?.base64 ?? null, consentGap: consent.gap, consentFull: consent.full },
      });
      setToken(sent.token);
      setStep("sent");
    } catch (error) {
      setNote(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  if (step === "sent") return <SavedLink token={token} />;

  const now = STEPS.findIndex((s) => s.key === step);
  return (
    <div>
      <p className="text-sm font-medium text-ink/70">Step {now + 1} of 3</p>
      <h1 ref={heading} tabIndex={-1} className="mb-5 text-2xl font-bold outline-none">
        <Both en={STEPS[now].en} ur={STEPS[now].ur} />
      </h1>
      {note && (
        <div className="mb-5">
          <Notice kind={step === "consent" ? "error" : "info"}>
            <TwoLines text={note} />
          </Notice>
        </div>
      )}

      {step === "tell" && busy && (
        <div className="space-y-6 py-8 text-center">
          <div role="status">
            <Ur className="block text-2xl">ہم آپ کی بات پڑھ رہے ہیں</Ur>
            <p className="mt-2">Reading what you told us. This can take up to a minute.</p>
          </div>
          <Button kind="plain" onClick={() => openForm(null)}>
            Do not wait, open the form
          </Button>
        </div>
      )}

      {step === "tell" && !busy && (
        <div className="space-y-6">
          <p>
            <Both en="Use any one of these." ur="ان میں سے کوئی ایک کافی ہے" />
          </p>
          <Recorder
            recorded={audio}
            onRecorded={setAudio}
            onRecordingChange={setRecording}
            onBlocked={() => openForm("The microphone is not available. No problem, please fill in the form. · مائیکروفون نہیں چل رہا۔ کوئی بات نہیں، فارم بھر دیں۔")}
          />
          <div>
            <label className={`${buttonClass("plain")} w-full cursor-pointer justify-between has-focus-visible:outline-3 has-focus-visible:outline-action`}>
              {photo ? "Change the photo" : "Add a photo of the estimate"}
              <Ur>پرچی کی تصویر</Ur>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void choosePhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {photo && (
              <div className="mt-3 flex items-center gap-4">
                <Photo base64={photo.base64} className="h-24" />
                <Button kind="plain" onClick={() => setPhoto(null)}>
                  Remove
                </Button>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="story" className="mb-1.5 block font-semibold">
              <Both en="Or type here" ur="یا یہاں لکھیں" />
            </label>
            <textarea id="story" rows={4} dir="auto" maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
          </div>
          <Button className="w-full text-lg" onClick={read} disabled={recording || (!audio && !photo && !text.trim())}>
            Continue <Ur>آگے بڑھیں</Ur>
          </Button>
          <Button kind="plain" className="w-full" onClick={() => openForm(null)} disabled={recording}>
            Fill in the form myself <Ur>خود فارم بھریں</Ur>
          </Button>
        </div>
      )}

      {step === "check" && (
        <div className="space-y-6">
          {drafted && (
            <p>
              <TwoLines text="AI wrote this draft from what you told us. Please check every line and correct anything that is wrong. · یہ فارم آپ کی بات سن کر کمپیوٹر نے بھرا ہے۔ ہر لائن دیکھیں اور غلطی ہو تو ٹھیک کریں۔" />
            </p>
          )}
          {questions.length > 0 && (
            <Notice>
              <p className="font-semibold">
                <Both en="Please add, if you can" ur="اگر ہو سکے تو یہ بھی بتائیں" />
              </p>
              <ul lang="ur" dir="rtl" className="list-disc pr-5">
                {questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </Notice>
          )}
          {photo && <Photo base64={photo.base64} className="max-h-72" />}
          <CaseFields form={form} errors={errors} onChange={setForm} cnicHint="We store only a scrambled code, never the number" />
          <Button className="w-full text-lg" onClick={check}>
            This is correct <Ur>یہ درست ہے</Ur>
          </Button>
          <Button kind="plain" className="w-full" onClick={() => setStep("tell")}>
            Go back
          </Button>
        </div>
      )}

      {step === "consent" && (
        <div className="space-y-6">
          <Consent value={consent} onChange={setConsent} />
          <Button className="w-full text-lg" onClick={send} disabled={busy}>
            {busy ? "Sending…" : "Send"} <Ur>بھیجیں</Ur>
          </Button>
          <Button kind="plain" className="w-full" onClick={() => setStep("check")} disabled={busy}>
            Go back
          </Button>
        </div>
      )}
    </div>
  );
}

function Photo({ base64, className }: { base64: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimise
  return <img src={`data:image/jpeg;base64,${base64}`} alt="Your photo" className={`rounded-lg ${className}`} />;
}
