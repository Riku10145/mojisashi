import {
  GreetingRequest,
  type GreetingResponse,
  type InputError,
  greetPath,
} from "@product/contracts";
import { Hono } from "hono";
import { cors } from "hono/cors";
import * as v from "valibot";

const RequestBody = v.pipe(v.string(), v.parseJson(), GreetingRequest);

export const app = new Hono();

app.use(greetPath, cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"] }));
app.post(greetPath, async (c) => {
  const result = v.safeParse(RequestBody, await c.req.text());
  if (result.success) {
    return c.json({
      greeting: `こんにちは、${result.output.name}さん。`,
    } satisfies GreetingResponse);
  }
  return c.json(
    { _tag: "InputError", field: "name", message: "名前を入力してください。" } satisfies InputError,
    400,
  );
});
