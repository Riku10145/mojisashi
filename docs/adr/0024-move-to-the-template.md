# Template-Repository の構成に移し、画面を Solid で作る

mojisashi を、持ち主が個人開発に使う [Template-Repository](https://github.com/Riku10145/Template-Repository) の構成に移します。持ち主が、道具だけでなく、画面を作る Solid 2 まですべて合わせると決めました。

使う人に見えるものは変えません。React で作ったページと Solid で作ったページを、3つの幅と2つのページで、使う前と使ったあとのスクリーンショットで比べました。違いは、ラジオボタンの縁の1、2ピクセルだけです。

ページの JavaScript は、gzip で 96.9 KB から 25.4 KB に、CSS は 10.2 KB から 1.8 KB になります。

## 置き換えるもの

| 前 | 後 |
| --- | --- |
| Bun | Node.js、pnpm |
| Vite、Vitest、Oxfmt | Vite+（`vp`）が持つもの。Oxlint も加わる |
| React、Mantine | Solid 2、`apps/web/src/shell/index.css` の CSS |
| lefthook | Vite+ の git のフック（`.vite-hooks/`） |
| ルートに置いたアプリ | `apps/web/` |

ADR 0022 の Mantine はやめます。Mantine は React の部品なので、Solid では動きません。`src/platform/` の部品が `src/app/` に渡すものは、文字列、数、決めた値のままです。

これより前の ADR は、コマンドとパスを書いた当時のままにします。いまのコマンドは `AGENTS.md` にあります。

## CSP をゆるめずに Solid を使う

Solid は、要素をブラウザで新しく作るときに `innerHTML` を使います。CSP の `trusted-types 'none'` がこれを止めます。止まると、そのあとの画面の更新もすべて止まります。

書き出した HTML の要素を引き継ぐとき（`hydrate()`）は、`innerHTML` を使いません。そこで、次のように作ります。

- **要素を出し入れしません。** いつもページに置いて、`hidden` で隠します。`guards/zones.ts` は `Show` や `Dynamic` を読み込ませず、`local/jsx` は `&&` と `?:` で要素を選ぶ書き方を止めます。
- **`hydrate()` が要る入れ物を、バンドルの先頭に書きます。** Solid は、ふつうはこれをインラインの `<script>` で書きます。CSP がインラインを止めるので、`vite.config.ts` の `intro` で入れます。
- **`render()` は開発用のサーバーだけで動きます。** 開発用のサーバーには書き出した HTML がなく、CSP も付きません。

`setTrustedTypesPolicy()` は使いません。CSP の `trusted-types` に名前を足すことになり、どの `innerHTML` も通る道ができます。

`hydrate()` は、部品を作った順に付く番号で要素を探します。書き出すときと引き継ぐときで番号がずれると、要素が見つからず、`innerHTML` で作ろうとして止まります。`ref` の中で `onSettled` を呼ぶと、こうなりました。`onSettled` は一覧に入れません。

## JavaScript が届く前に入れたもの

ページは、JavaScript が届く前から文字を入れられます。React のページは、届いたときに、入れた文章を消していました。Solid は消しませんが、そのままでは「0文字」と間違った数を出します。入力の部品は、届いたときに欄の中身を読んで数えます。

## 守りの移し方

- **ESLint は残します。** ブラウザの仕組みの一覧（ADR 0007）は、型の情報を読む自作のルールです。Oxlint には移せません。typescript-eslint が TypeScript 7 で動かないので、`apps/web` だけ TypeScript 6 を使います。
- **公開から7日待つ決まりは、pnpm が確かめます。** `minimumReleaseAge` は、`--frozen-lockfile` のときも、入れる前にすべての版を調べます。自作の `check:release-age` は消します。
- **依存の版を1つに決めます。** `^` を付けると `guards/config-policy.ts` が止めます。更新は Dependabot が月に1度、PR で出します。
- **`src/app/` の型に、空の `Node` を足します。** Solid の型は、ブラウザの型の `Node` を使います。`src/app/` にはその型がなく、すべての要素が `any` になっていました。`guards/solid-node.ts` に、だれも作れない型として置きます。

## ゆるめる守り

ADR 0013 のとおり、要るものだけをゆるめます。

- **platform で使えるブラウザの仕組みに、`setTimeout`、`clearTimeout`、`Event.currentTarget`、`HTMLInputElement.checked` を足します。** 前の2つは、打った文字を先に出してから数えるためと、JavaScript より先に入れたものを読むためです。React では `useDeferredValue` がしていました。
- **platform で書ける要素に `span` と `a` を、属性に `href`、`ref`、`onInput`、`aria-hidden`、`aria-invalid`、`data-message-side` を足します。** Mantine が描いていた分です。`href` には文字列をそのまま書くことだけを許し、文章を URL に入れる道を作りません。
- **書き出した HTML の属性に `_hk` と `data-message-side` を足します。** かわりに、Mantine のために許していた `data-*` と `<svg>` を外します。
- **GitHub Actions は、決めた3つのアクションなら、どのコミットでも通します。** これまでは、コミットまで1つに決めていました。それでは、Dependabot が版を上げる PR がいつも止まります。タグでの指定は止めたままです。PR では、コミットがそのアクションのリリースのものかを見ます。

## 弱くなるところ

- **フックは、`pnpm install` をしていないフォルダでは、何も言わずに飛ばされます。** lefthook はコミットを止めていました。PR の CI が同じ `pnpm run check` を動かすので、`main` に入る前には止まります。
- **番号のずれと、中身の数が変わる `For` は、`pnpm run check` では見つかりません。** `verify-mojisashi` のスキルで、本番と同じ CSP の下で動かして確かめます。
- **Solid の書き出す HTML には、`&#12290;` のように番号で書いた文字が入ります。** ブラウザは同じ文字として読みます。`scripts/dist-policy.ts` も、文字に戻してから比べます。

## いまは足さないもの

- **モバイル版と API。** `scaffolds/` に控えを置くだけです。`guards/files.ts` は、守りの届かない `apps/` と `packages/` を止めます。足すときに、守りも一緒に広げます。
- **`@solidjs/router`。** テンプレートの Web版は使っています。mojisashi は静的な2つのページで（ADR 0005、0020）、ページの中での移動は `innerHTML` を使うので CSP に止められます。

## Considered Options

- **道具だけを移して、React と Mantine を残す。** 変わるところが少なく済みます。持ち主は、テンプレートとそろえるほうを選びました。
- **CSP に Trusted Types の名前を足す。** `Show` などをふつうに使えます。ただ、`guards/config-policy.ts` が CSP をゆるめることを止めていて、いまの2つのページは `hidden` で足ります。
