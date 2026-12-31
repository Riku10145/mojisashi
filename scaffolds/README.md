# プロダクトの開発手順

`.node-version` のNode.jsと `package.json` の `packageManager` が指定するpnpmを使います。初めてアプリ雛形を追加するときは事前の `pnpm install` は不要です。

## アプリを追加する

必要なものを1つずつ、リポジトリのルートで追加します。

| コマンド                   | 追加先                                                  |
| -------------------------- | ------------------------------------------------------- |
| `pnpm run scaffold web`    | `apps/web`                                              |
| `pnpm run scaffold mobile` | `apps/mobile`                                           |
| `pnpm run scaffold api`    | `apps/api`、`packages/contracts`、`packages/api-client` |

`scaffold` は手元の `scaffolds/` からファイルをコピーし、依存関係とロックファイルを更新して `pnpm run check` を実行します。追加先が1つでもあれば何も変更しません。初回だけ検査と依存関係の更新対象が `apps/` と `packages/` に切り替わります。

モバイル版を追加したら、`apps/mobile/app.json` の `name` と `slug` をプロダクトに合わせて変えます。`name` はExpo Goに表示されるアプリ名、`slug` はExpoがアプリを区別する名前で、英小文字とハイフンで書きます。

## 起動する

追加済みのプロダクトを新しくクローンした場合は `pnpm install --frozen-lockfile` を実行します。`pnpm run dev` で追加済みアプリをまとめて起動できます。1つだけ起動するときは次のコマンドを使います。

- `pnpm run dev web` で表示されたURLを開き、`Hello, Web.` を確認します。
- `pnpm run dev mobile` で表示されたQRコードを対応するExpo Goで読み取り、`Hello, Mobile.` を確認します。
- `pnpm run dev api` で `http://localhost:3000` にAPIを起動します。`pnpm run check` が正常入力と入力エラーの応答をテストします。

## 画面からAPIを呼ぶ

APIを追加しても画面は変わりません。接続するアプリだけに共通APIクライアントを追加します。モバイル版では `@product/web` を `@product/mobile` に置き換えます。

```sh
pnpm --filter @product/web add '@product/api-client@workspace:*'
```

APIを起動し、画面のイベントハンドラーなどから呼び出します。実機では `localhost` の代わりに端末から接続できる開発機のアドレスを使います。ブラウザーではWeb版の開発元として `http://localhost:5173` と `http://127.0.0.1:5173` を許可しています。

```ts
import { greet } from "@product/api-client";

const result = await greet({ baseUrl: "http://localhost:3000", input: { name: "空" } });
if (result.ok) {
  console.info(result.data.greeting);
} else {
  console.error(result.error._tag);
}
```

`greet` は失敗しても例外を投げず、`ok: false` の結果を返します。`error._tag` は入力エラーなら `InputError`、通信失敗なら `NetworkError`、時間切れなら `TimeoutError`、応答形式の不一致なら `UnexpectedResponse` です。

待ち時間は `timeoutMs` にミリ秒で指定します。省略すると5秒です。0から2147483647までの整数を渡してください。`Infinity` や小数、負の数など範囲外の値では、`greet` が例外を投げるか、すぐに時間切れになることがあります。

## 途中で失敗したら

- インストールの失敗後は原因を解消し、`pnpm install`、`pnpm run check` の順に実行します。
- 検査で止まったら表示された問題を修正し、`pnpm run check` を再実行します。どちらの場合も `scaffold` の再実行は不要です。
- コピーが途中で止まったら、表示された追加先と `scaffolds/` を比較し、既存のファイルを残して不足分を補います。初回の `pnpm-workspace.yaml` に `- scaffolds/*` が残っていたら `- apps/*` と `- packages/*` の2行に置き換えます。`pnpm install`、`pnpm run check` の順に実行します。

`pnpm run build` でWeb版とAPIの本番ビルド、モバイル版のiOS・Android向けバンドル生成を確認できます。
