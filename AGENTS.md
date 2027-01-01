# mojisashi

## 先に読むもの

- `README.md` に、何を作るかと、使う人への約束を書いています。
- `GLOSSARY.md` は用語集です。コード、画面の文言、コミットでもここの言葉を使います。
- `docs/adr/` に、決めたことと理由を書いています。
- `docs/features/` に、機能ごとの使い方を書いています。

## 構成

[Template-Repository](https://github.com/Riku10145/Template-Repository) のテンプレートから作った構成です（ADR 0024）。

- `apps/web/` が、公開しているページです。下の「守ること」の `src/`、`guards/`、`scripts/`、`public/` などは、断りがなければ `apps/web/` の中のものです。画面は Solid 2 で書きます。
- ルートの `package.json`、`vite.config.ts`、`scripts/` が、アプリに共通の開発の道具です。
- `scaffolds/` は、テンプレートが持つアプリ雛形の控えです。モバイル版や API を足すときに使います。mojisashi のために直しません。

## コマンド

Node.js は `.node-version` の版を、pnpm は `package.json` の `packageManager` の版を使います。どれもルートで動かします。

- `pnpm install` で依存を入れます。コミットの前に動く git のフックも入ります。フックは、`pnpm install` をしていないフォルダでは何も言わずに飛ばされます。`git worktree add` で足したフォルダでも、先に `pnpm install` を動かします。
- `pnpm run dev web` で開発用のサーバーを動かします。
- `pnpm run format` で、整形と、直せる Oxlint の指摘を直します。import の順番もそろえます。Node.js の組み込み、パッケージ、自分のファイルの順です。
- `pnpm run check` で、ファイルの種類、整形と Oxlint、ルートの型とテストを確かめ、続けて `apps/web` の型、ESLint、テスト、ビルドを確かめます。コミットの前にはフックが、PR では CI が、これを動かします。
- `pnpm run build` で `apps/web/dist/` にページを書き出し、最後に `scripts/verify-dist.ts` で書き出したものを確かめます。
- `apps/web/` の中では、`pnpm run typecheck`、`pnpm run lint`、`pnpm run test` を1つずつ動かせます。
- `pnpm run deploy:dev` で、書き出した `dist/` を、ビルドし直さずに dev環境（`dev.mojisashi.app`）に公開します。`CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が要ります。手元で動かすときは、cf が使い方の情報を Cloudflare に送らないように、`DO_NOT_TRACK=1` を付けます。`main` に push すると、GitHub Actions がこれを動かします（ADR 0009）。

## 守ること

- 機能のコードは `src/app/` に書きます。ここでは DOM の型がないので、`document`、`fetch`、`localStorage` のようなブラウザの仕組みは型のエラーになります（ADR 0007）。文章の入出力、コピー、乱数は `src/platform/` の部品を使います。
- `src/app/` の中は、機能ごとのフォルダに分けます（ADR 0014）。コンポーネントは `src/app/<機能>/components/` に、純粋な関数は `src/app/<機能>/lib/` に置きます。テストは、確かめるファイルの隣に置きます。2つ以上の機能が使う純粋な関数は `src/app/lib/` に、コンポーネントは `src/app/components/` に置きます（ADR 0018）。
- 要素を条件で出し入れしません。いつも置いて、`hidden` で隠します。Solid があとから要素を作るときに使う `innerHTML` を、CSP が止めるためです。`Show`、`Switch`、`Dynamic`、`lazy` と、`&&` や `?:` で要素を選ぶ書き方は、ESLint が止めます。中身の数が変わる一覧を `For` に渡す書き方は、ESLint では見つけられないので、ブラウザで確かめます（ADR 0024）。
- ブラウザに触れるのは `src/platform/` と `src/shell/` だけです。使ってよい要素、属性、パッケージ、ブラウザの仕組みは `guards/zones.ts` に並べてあり、並べていないものは ESLint が止めます。
- `globalThis`、`eval`、`Function`、`Reflect`、`import()` と、型をごまかす書き方（`x is T`、オーバーロード、`declare global`、`namespace`）は、`src/` で使えません。
- `any`、`!` による決めつけ、`as` による型の書き換えを使いません。型の絞り込みで合わせます。`text!: string` や `let target!: number` の `!`、`declare`、`// @ts-expect-error`、`// @ts-ignore`、`// @ts-nocheck`、`/// <reference>` も止まります。
- JavaScript のファイルと `.d.ts` を書きません。型のチェックと ESLint の守りが届かないためです。リポジトリのいちばん上と `apps/web/` のいちばん上には、名前を決めたファイルだけを置きます。ESLint や Vitest は設定のファイルを名前で探し、守りの設定より先に読むことがあるためです。`apps/` と `packages/` に足したアプリも、守りがまだ届かないので止まります。足すときは、守りも一緒に広げます。`scripts/check-files.ts`（`guards/files.ts`）が、ほかのファイルを止めます。テストの中ではなく、`pnpm run check` の最初に動きます。
- `eslint-disable` のコメントは効きません。ルールに引っかかったら、コードを直します。
- チェックに止められたら、コードを直します。チェックを通すために、`guards/` や `eslint.config.ts` の一覧や決まりをゆるめません。`package.json` の `check` から手順を外すこともしません。機能に要ると決めたときだけゆるめます（ADR 0013）。`src/app/` で要素やブラウザの仕組みが足りないときは、`src/platform/` の部品を使います。
- 文章の入力欄のスペルチェックは切ったままにします。Chrome の強化スペルチェックは、入力した文字を Google に送ります（ADR 0007）。`autocomplete="off"` も外しません。外すと Chrome が、入力欄の文章をプロファイルの `Sessions/` に書き、戻ったときに入れ直します（ADR 0001）。
- `vite.config.ts` を変えたら、`scripts/dist-policy.ts` の `referenceBuild` も同じに変えます。`pnpm run build` の最後に `scripts/verify-dist.ts` が、2つのビルドの `dist/` が同じか、ページに入ったものの出どころ、書き出したページの HTML と CSS を確かめます。ページは `scripts/pages.ts` に並べます（ADR 0020）。
- ページの見出し、`<title>`、数え方を変えたら、リンクのプレビューの画像 `public/og.png` も `docs/og-image.md` の手順で作り直します。
- `public/_headers` の CSP をゆるめません。`guards/config-policy.ts` が止めます。きびしくするのは自由です。
- `pnpm-workspace.yaml` の `minimumReleaseAge`（分）を下げません。新しすぎて入らない版は、古い版を選びます。依存の版は、`^` を付けずに1つに決めて書きます。`pnpm-lock.yaml` は npm のレジストリから入る版だけにします。`package.json` のスクリプト、git のフック、CI で動かせるコマンドは `guards/config-policy.ts` に並べたものだけで、`pnpm dlx` や `npx` は止まります。
- 守りを試すコードは `guard-probes/` に置きます。止まるはずのものは `blocked/` に置き、1行目に `// stopped-by: TS2304` のように、止めるものを書きます。
- ADR をコードに合わせて書き換えません。決めたことを変えるときは、新しい ADR を足します。
