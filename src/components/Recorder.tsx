"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Ur } from "./ui";

const MAX_SECONDS = 60;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

interface Props {
  recorded: Blob | null;
  onRecorded: (audio: Blob | null) => void;
  /** The microphone is refused, missing or broken. */
  onBlocked: () => void;
  onRecordingChange: (recording: boolean) => void;
}

export function Recorder({ recorded, onRecorded, onBlocked, onRecordingChange }: Props) {
  const [seconds, setSeconds] = useState<number | null>(null); // null: not recording
  const [starting, setStarting] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const recording = seconds !== null;
  useEffect(() => {
    if (!recording) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(Math.min(passed, MAX_SECONDS));
      if (passed >= MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  async function start() {
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) return stream.getTracks().forEach((t) => t.stop());
      const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size > 0 && parts.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        setSeconds(null);
        onRecordingChange(false);
        const audio = new Blob(parts, { type: rec.mimeType || mimeType || "audio/webm" });
        if (audio.size === 0) return onBlocked();
        setUrl(URL.createObjectURL(audio));
        onRecorded(audio);
      };
      rec.start();
      recorder.current = rec;
      setSeconds(0);
      onRecordingChange(true);
    } catch {
      if (alive.current) onBlocked();
    } finally {
      if (alive.current) setStarting(false);
    }
  }

  if (recording) {
    return (
      <Button kind="danger" className="min-h-20 w-full flex-col text-lg" onClick={() => recorder.current?.stop()}>
        <span className="tabular-nums">Stop · 0:{String(seconds).padStart(2, "0")} of 1:00</span>
        <Ur>ریکارڈنگ روکیں</Ur>
      </Button>
    );
  }
  if (recorded) {
    return (
      <div className="space-y-3">
        <p className="font-semibold">Your voice note is ready</p>
        {url && <audio controls src={url} className="w-full" />}
        <Button kind="plain" onClick={() => onRecorded(null)}>
          Delete and record again
        </Button>
      </div>
    );
  }
  return (
    <Button className="min-h-24 w-full flex-col text-lg" onClick={start} disabled={starting}>
      <Ur className="text-2xl">اپنی بات ریکارڈ کریں</Ur>
      <span>{starting ? "Opening the microphone…" : "Record your voice, up to 1 minute"}</span>
    </Button>
  );
}
