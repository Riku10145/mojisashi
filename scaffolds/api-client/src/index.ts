import { type GreetingRequest, GreetingResponse, InputError, greetPath } from "@product/contracts";
import * as v from "valibot";

export type GreetError =
  | InputError
  | { _tag: "NetworkError"; cause: unknown }
  | { _tag: "TimeoutError" }
  | { _tag: "UnexpectedResponse"; status: number };

export type GreetResult = { ok: true; data: GreetingResponse } | { ok: false; error: GreetError };

interface GreetOptions {
  baseUrl: string;
  input: GreetingRequest;
  timeoutMs?: number;
}

const responses: Partial<Record<number, v.GenericSchema<string, GreetResult>>> = {
  200: v.pipe(
    v.string(),
    v.parseJson(),
    GreetingResponse,
    v.transform((data) => ({ ok: true, data }) as const),
  ),
  400: v.pipe(
    v.string(),
    v.parseJson(),
    InputError,
    v.transform((error) => ({ ok: false, error }) as const),
  ),
};

export async function greet({
  baseUrl,
  input,
  timeoutMs = 5000,
}: GreetOptions): Promise<GreetResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  let status: number;
  let text: string;
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}${greetPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
    status = response.status;
    text = await response.text();
  } catch (cause) {
    return {
      ok: false,
      error: signal.aborted ? { _tag: "TimeoutError" } : { _tag: "NetworkError", cause },
    };
  }

  const schema = responses[status];
  const result = schema && v.safeParse(schema, text);
  return result?.success
    ? result.output
    : { ok: false, error: { _tag: "UnexpectedResponse", status } };
}
