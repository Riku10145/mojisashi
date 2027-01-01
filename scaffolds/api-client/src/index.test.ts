import { once } from "node:events";
import { createServer, type RequestListener } from "node:http";
import { json } from "node:stream/consumers";
import { expect, it, onTestFinished, vi } from "vite-plus/test";
import { greet } from "./index.ts";

async function listen(handler?: RequestListener) {
  const server = createServer(handler).listen(0, "127.0.0.1");
  await once(server, "listening");
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP address");
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function failure(handler: RequestListener, timeoutMs?: number) {
  const { baseUrl } = await listen(handler);
  return failureFrom(baseUrl, timeoutMs);
}

async function failureFrom(baseUrl: string, timeoutMs?: number) {
  const result = await greet({ baseUrl, input: { name: "" }, timeoutMs });
  if (result.ok) throw new Error("Expected a failure");
  return result.error;
}

it("指定したURLに名前を送り、検証した挨拶を返す", async () => {
  let received: unknown;
  const { baseUrl } = await listen(async (req, res) => {
    received = { method: req.method, path: req.url, body: await json(req) };
    res.end('{"greeting":"こんにちは、空さん。"}');
  });
  const result = await greet({ baseUrl: `${baseUrl}/`, input: { name: "空" } });
  expect(received).toEqual({ method: "POST", path: "/greet", body: { name: "空" } });
  expect(result).toEqual({ ok: true, data: { greeting: "こんにちは、空さん。" } });
});

it("入力エラーの項目と説明を画面に渡す", async () => {
  const error = { _tag: "InputError", field: "name", message: "名前を入力してください。" };
  expect(await failure((_, res) => res.writeHead(400).end(JSON.stringify(error)))).toEqual(error);
});

it("接続が切れた場合は通信失敗を返す", async () => {
  expect((await failure((req) => req.destroy()))._tag).toBe("NetworkError");
});

it("本文の途中で接続が切れた場合も通信失敗を返す", async () => {
  const error = await failure((_, res) => {
    res.writeHead(200, { "Content-Length": "64" });
    res.write('{"greeting":', () => res.socket?.destroy());
  });
  expect(error._tag).toBe("NetworkError");
});

it("接続を拒否された場合は通信失敗を返す", async () => {
  const { server, baseUrl } = await listen();
  server.close();
  await once(server, "close");
  expect((await failureFrom(baseUrl))._tag).toBe("NetworkError");
});

it("timeoutMsを省略すると5秒でタイムアウトする", async () => {
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  onTestFinished(() => timeout.mockRestore());
  const error = await failure((_, res) => {
    res.flushHeaders();
    controller.abort();
  });
  expect(timeout).toHaveBeenCalledExactlyOnceWith(5000);
  expect(error._tag).toBe("TimeoutError");
});

it("本文を待っている間もタイムアウトする", async () => {
  expect((await failure((_, res) => res.flushHeaders(), 100))._tag).toBe("TimeoutError");
});

it.each([
  [200, "{"],
  [200, '{"greeting":42}'],
  [200, '{"_tag":"InputError","field":"name","message":"invalid"}'],
  [400, '{"message":"missing field"}'],
  [500, '{"greeting":"unexpected"}'],
])("応答の形式が異なる場合は入力エラーと区別する: %i %s", async (status, body) => {
  const error = await failure((_, res) => res.writeHead(status).end(body));
  expect(error).toMatchObject({ _tag: "UnexpectedResponse", status });
});
