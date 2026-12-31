import { expect, it } from "vite-plus/test";
import { app } from "./app.ts";

function post(body: string) {
  return app.request("/greet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

it("名前の前後の空白を除いて挨拶を返す", async () => {
  const response = await post('{"name":"  空  "}');
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ greeting: "こんにちは、空さん。" });
});

it.each(["{}", '{"name":"  "}', '{"name":42}', "{"])("入力エラーを返す: %s", async (body) => {
  const response = await post(body);
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    _tag: "InputError",
    field: "name",
    message: "名前を入力してください。",
  });
});

it.each([
  ["http://localhost:5173", "http://localhost:5173"],
  ["http://127.0.0.1:5173", "http://127.0.0.1:5173"],
  ["http://localhost:5174", null],
])("開発用のWeb版からの接続だけを許可する: %s", async (origin, allowed) => {
  const response = await app.request("/greet", {
    method: "OPTIONS",
    headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
  });
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(allowed);
});
