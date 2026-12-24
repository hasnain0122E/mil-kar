"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const POLL_MS = 2000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Calls our API. Throws ApiError with a message that is safe to show. */
export async function api<T>(path: string, init: { method?: string; body?: object | FormData; signal?: AbortSignal } = {}): Promise<T> {
  const { method = init.body ? "POST" : "GET", body, signal } = init;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      ...(body instanceof FormData
        ? { body }
        : body && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new ApiError(0, "No connection. Please check the internet and try again");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? "Something went wrong. Please try again");
  return data as T;
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again";

/** Loads a path now and every 2 seconds. Old data stays on screen if one request fails. */
export function useLive<T>(path: string) {
  const [state, setState] = useState<{ data: T | null; error: ApiError | null }>({ data: null, error: null });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const data = await api<T>(path);
      // A slow old answer must not replace a newer one.
      if (turn === latest.current) setState({ data, error: null });
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError(0, messageOf(e));
      if (turn === latest.current) setState((old) => ({ data: old.data, error }));
    }
  }, [path]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      await reload();
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [reload]);

  return { ...state, reload };
}
