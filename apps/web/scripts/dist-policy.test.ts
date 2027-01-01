import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import {
  assetNameProblems,
  canonicalProblems,
  cssProblems,
  htmlProblems,
  llmsProblems,
  previewProblems,
  provenanceProblems,
  referenceBuild,
  reproductionProblems,
} from "./dist-policy.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const probes = `${root}guard-probes/build/`;

async function provenanceOf(input: string): Promise<string[]> {
  return provenanceProblems(root, [input], await referenceBuild(root, input));
}

async function builtPageOf(input: string): Promise<{ provenance: string[]; html: string[] }> {
  const files = await referenceBuild(root, input);
  const decoder = new TextDecoder();
  const pages = files.filter((file) => file.name.endsWith(".html"));
  expect(pages).toHaveLength(1);
  return {
    provenance: provenanceProblems(root, [input], files),
    html: pages.flatMap((file) =>
      htmlProblems(typeof file.content === "string" ? file.content : decoder.decode(file.content)),
    ),
  };
}

describe("guard-probes/build/blocked のファイルを入口にしたビルドは、出どころで止まる", async () => {
  for (const name of await readdir(`${probes}blocked/`)) {
    it(name, async () => {
      expect(await provenanceOf(`${probes}blocked/${name}`)).not.toEqual([]);
    });
  }
});

describe("guard-probes/build/allowed のファイルを入口にしたビルドは通る", async () => {
  for (const name of await readdir(`${probes}allowed/`)) {
    it(name, async () => {
      expect(await provenanceOf(`${probes}allowed/${name}`)).toEqual([]);
    });
  }
});

describe("guard-probes/build/head/blocked のページは、書き出した head で止まる", async () => {
  for (const name of await readdir(`${probes}head/blocked/`)) {
    it(name, async () => {
      expect((await builtPageOf(`${probes}head/blocked/${name}`)).html).not.toEqual([]);
    });
  }
});

describe("guard-probes/build/head/allowed のページは通る", async () => {
  for (const name of await readdir(`${probes}head/allowed/`)) {
    it(name, async () => {
      expect(await builtPageOf(`${probes}head/allowed/${name}`)).toEqual({
        provenance: [],
        html: [],
      });
    });
  }
});

describe("書き出した index.html", () => {
  const page = (head: string, body = '<div id="root"><main class="p-4">文章</main></div>') =>
    `<!doctype html>\n<html lang="ja">\n  <head>\n${head}\n  </head>\n  <body>\n    ${body}\n  </body>\n</html>\n`;
  const head = [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta\n  name="description"\n  content="文章の文字数を数える道具です。"\n/>',
    "<title>文字数カウント | mojisashi</title>",
    '<link rel="canonical" href="https://mojisashi.app/" />',
    '<script type="module" crossorigin src="/assets/index-h4HX25Dr.js"></script>',
    '<link rel="stylesheet" crossorigin href="/assets/index-Yy-386kU.css">',
  ].join("\n");

  const top = "https://mojisashi.app/";

  it("ビルドが書き出す形は通る", () => {
    expect(htmlProblems(page(head))).toEqual([]);
    expect(canonicalProblems(page(head), top)).toEqual([]);
  });

  it("canonical がないページと、2つあるページは止まる", () => {
    const canonical = '<link rel="canonical" href="https://mojisashi.app/" />';
    expect(canonicalProblems(page(head.replace(canonical, "")), top)).not.toEqual([]);
    expect(canonicalProblems(page(`${head}\n${canonical}`), top)).not.toEqual([]);
  });

  it("ほかのページの URL を canonical や og:url に書いたページは止まる", () => {
    const other = "https://mojisashi.app/dummy-text/";
    const ogUrl = `<meta property="og:url" content="${other}" />`;
    expect(htmlProblems(page(head.replace(top, other)))).toEqual([]);
    expect(canonicalProblems(page(head.replace(top, other)), top)).toHaveLength(1);
    expect(canonicalProblems(page(`${head}\n${ogUrl}`), top)).toHaveLength(1);
    expect(canonicalProblems(page(`${head.replace(top, other)}\n${ogUrl}`), other)).toEqual([]);
  });

  it("検索とリンクのプレビューのためのタグは通る", () => {
    const seo = [
      '<link rel="canonical" href="https://mojisashi.app/" />',
      '<meta property="og:title" content="文字数カウント | mojisashi" />',
      '<meta property="og:description" content="文章の文字数を数える道具です。" />',
      '<meta property="og:type" content="website" />',
      '<meta property="og:url" content="https://mojisashi.app/" />',
      '<meta property="og:site_name" content="mojisashi" />',
      '<meta property="og:locale" content="ja_JP" />',
      '<meta property="og:image" content="https://mojisashi.app/og.png" />',
      '<meta property="og:image:alt" content="mojisashi" />',
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      '<meta name="twitter:title" content="文字数カウント | mojisashi" />',
      '<meta name="twitter:description" content="文章の文字数を数える道具です。" />',
      '<meta name="twitter:image" content="https://mojisashi.app/og.png" />',
      '<meta name="twitter:image:alt" content="mojisashi" />',
      '<script type="application/ld+json">\n  {"@context":"https://schema.org","@type":"WebApplication"}\n</script>',
    ].join("\n");
    expect(htmlProblems(page(`${head}\n${seo}`))).toEqual([]);
  });

  it("スペルチェックと autocomplete を止めた入力欄は通る", () => {
    const body =
      '<div id="root"><textarea id="t" rows="8" spellcheck="false" autocomplete="off"></textarea></div>';
    expect(htmlProblems(page(head, body))).toEqual([]);
  });

  it.each([
    ["インラインのスクリプト", "<script>localStorage.draft = 1</script>"],
    ["インラインのスタイル", "<style>p { color: red }</style>"],
    ["ページを移動する meta", '<meta http-equiv="refresh" content="0;url=https://example.com/">'],
    ["<base>", '<base href="https://example.com/">'],
    ["先読み", '<link rel="preconnect" href="https://example.com">'],
    ["ほかのスクリプト", '<script type="module" src="https://example.com/x.js"></script>'],
    ["別の URL の canonical", '<link rel="canonical" href="https://example.com/" />'],
    ["dev の URL の canonical", '<link rel="canonical" href="https://dev.mojisashi.app/" />'],
    ["決めていないページの canonical", '<link rel="canonical" href="https://mojisashi.app/a/" />'],
    [
      "末尾の / がない canonical",
      '<link rel="canonical" href="https://mojisashi.app/dummy-text" />',
    ],
    ["別の URL の og:url", '<meta property="og:url" content="https://example.com/" />'],
    ["別の画像の og:image", '<meta property="og:image" content="https://example.com/a.png" />'],
    ["別の画像の twitter:image", '<meta name="twitter:image" content="/og.png" />'],
    ["数でない画像の幅", '<meta property="og:image:width" content="100%" />'],
    ["決めていない og:*", '<meta property="og:video" content="https://example.com/a.mp4" />'],
    ["決めていない twitter:*", '<meta name="twitter:site" content="@mojisashi" />'],
    ["src 付きの JSON-LD", '<script type="application/ld+json" src="/a.json">{}</script>'],
    ["空白を足した JSON-LD", '<script  type="application/ld+json" >{}</script>'],
    ["JSON でない JSON-LD", '<script type="application/ld+json">fetch("/log")</script>'],
    ["オブジェクトでない JSON-LD", '<script type="application/ld+json">"mojisashi"</script>'],
    ["配列の JSON-LD", '<script type="application/ld+json">[{}]</script>'],
    ["< を含む JSON-LD", '<script type="application/ld+json">{"a":"<b>"}</script>'],
    [
      "スクリプトのタグの中の JSON-LD",
      '<script type="module" <script type="application/ld+json">{}</script>crossorigin src="/assets/a.js"></script>',
    ],
    [
      "スタイルシートの URL の中の JSON-LD",
      '<link rel="stylesheet" crossorigin href="/assets/a<script type="application/ld+json">{}</script>.css">',
    ],
    [
      "meta の content の中の JSON-LD",
      '<meta property="og:title" content="a<script type="application/ld+json">{}</script>b" />',
    ],
    ["title の中の JSON-LD", '<title>a<script type="application/ld+json">{}</script>b</title>'],
    [
      "属性を足した JSON-LD",
      '<script type="application/ld+json" id="ld">{"@type":"WebApplication"}</script>',
    ],
  ])("head の %s を止める", (_, tag) => {
    expect(htmlProblems(page(`${head}\n${tag}`))).not.toEqual([]);
  });

  it.each([
    ["スクリプト", '<div id="root"><script>fetch("/log")</script></div>'],
    ["on で始まる属性", '<div id="root" onclick="fetch(1)"></div>'],
    ["style 属性", '<div id="root" style="color: red"></div>'],
    ["引用符のない on で始まる属性", '<div id="root"><p _hk=0 onclick=run></p></div>'],
    ["画像", '<div id="root"><img src="/pixel?t=x"></div>'],
    ["スペルチェックが動く入力欄", '<div id="root"><textarea id="t"></textarea></div>'],
  ])("body の %s を止める", (_, body) => {
    expect(htmlProblems(page(head, body))).not.toEqual([]);
  });

  it("autocomplete を止めていない入力欄を止める", () => {
    const body = '<div id="root"><textarea id="t" spellcheck="false"></textarea></div>';
    expect(htmlProblems(page(head, body))).not.toEqual([]);
  });
});

describe("リンクのプレビューと構造化データ", () => {
  // As Solid writes it: comments mark the parts of a text that change, and 。 may be a number.
  const body =
    '<div id="root"><p _hk=0>mojisashi</p><p>1 &lt; 2</p><p>文章を「貼る」と&quot;数えます&quot;&#12290;</p><p>あと<!--$-->2<!--/-->文字</p><h2>テスト用の文章を作る</h2></div>';
  const page = (head: string) =>
    `<!doctype html>\n<html lang="ja">\n  <head>\n<title>数える &amp; 作る</title>\n<meta\n  name="description"\n  content="文字数を数えます。"\n/>\n${head}\n  </head>\n  <body>\n    ${body}\n  </body>\n</html>\n`;
  const jsonLdOf = (value: object) =>
    `<script type="application/ld+json">${JSON.stringify(value)}</script>`;

  it("title と description に合うプレビューと、本文にある JSON-LD は通る", () => {
    const head = [
      '<meta property="og:title" content="数える & 作る" />',
      '<meta name="twitter:title" content="数える &amp; 作る" />',
      '<meta\n  property="og:description"\n  content="文字数を数えます。"\n/>',
      '<meta name="twitter:description" content="文字数を数えます。" />',
      jsonLdOf({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": "https://mojisashi.app/#website", name: "mojisashi" },
          {
            "@type": "WebApplication",
            url: "https://mojisashi.app/",
            inLanguage: "ja",
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Web ブラウザ",
            description: '文章を「貼る」と"数えます"。',
            featureList: ["テスト用の文章を作る", "あと2文字"],
          },
        ],
      }),
      jsonLdOf({ featureList: "テスト用の文章を作る, あと2文字" }),
      // "<" may not appear in JSON-LD, so the test writes it escaped.
      '<script type="application/ld+json">{"featureList":["1 \\u003c 2"]}</script>',
    ].join("\n");
    expect(previewProblems(page(head))).toEqual([]);
  });

  it("プレビューのタグも JSON-LD もないページは通る", () => {
    expect(previewProblems(page(""))).toEqual([]);
  });

  it.each([
    ["title と違う og:title", '<meta property="og:title" content="ほかの名前" />', "og:title"],
    [
      "2つ目が title と違う og:title",
      '<meta property="og:title" content="数える &amp; 作る" />\n<meta property="og:title" content="無料の神ツール" />',
      "og:title",
    ],
    ["title と違う twitter:title", '<meta name="twitter:title" content="ほか" />', "twitter:title"],
    [
      "description と違う og:description",
      '<meta property="og:description" content="ほか" />',
      "og:description",
    ],
    [
      "description と違う twitter:description",
      '<meta name="twitter:description" content="無料で使えます。" />',
      "twitter:description",
    ],
    [
      "本文にない description",
      jsonLdOf({ description: "無料で使えます。" }),
      "「無料で使えます。」",
    ],
    [
      "本文にない featureList",
      jsonLdOf({ "@graph": [{ featureList: ["原稿用紙の枚数"] }] }),
      "「原稿用紙の枚数」",
    ],
    [
      "@value で書いた、本文にない description",
      jsonLdOf({ description: { "@value": "無料で使えます。", "@language": "ja" } }),
      "「無料で使えます。」",
    ],
    ["本文にない name", jsonLdOf({ name: "無料ツール" }), "「無料ツール」"],
    [
      "本文にないよくある質問の答え",
      jsonLdOf({
        "@type": "FAQPage",
        mainEntity: [{ acceptedAnswer: { "@type": "Answer", text: "永久に無料です。" } }],
      }),
      "「永久に無料です。」",
    ],
    [
      "要素をまたいでつながる文",
      jsonLdOf({ description: '"数えます"。あと2文字' }),
      '「"数えます"。あと2文字」',
    ],
  ])("%s を止める", (_, head, named) => {
    const problems = previewProblems(page(head));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(named);
  });
});

describe("llms.txt", () => {
  // As Solid writes it: comments mark the parts of a text that change, and 。 may be a number.
  const html =
    '<!doctype html>\n<html lang="ja">\n  <head>\n<title>文字数カウント</title>\n  </head>\n  <body>\n    <div id="root"><p>mojisashi（もじさし）は、文字数を数えます。</p><h2>数え方</h2><ul><li><strong>空白を除く。</strong>空白を数えません。</li></ul><p>文章を&quot;貼る&quot;と、あと<!-- -->2<!-- -->文字です。</p></div>\n  </body>\n</html>\n';
  const make =
    '<!doctype html>\n<html lang="ja">\n  <head>\n<title>作る</title>\n  </head>\n  <body>\n    <div id="root"><h1>テスト用の文章を作る</h1><p>決めた文字数の文章を作ります。</p></div>\n  </body>\n</html>\n';
  const bodies = new Map([
    ["https://mojisashi.app/", html],
    ["https://mojisashi.app/dummy-text/", make],
  ]);
  const llmsOf = (...lines: string[]) => `${lines.join("\n")}\n`;

  it("本文にある文と、本番の URL へのリンクだけの llms.txt は通る", () => {
    const llms = llmsOf(
      "# mojisashi（もじさし）",
      "",
      "> mojisashi（もじさし）は、文字数を数えます。",
      "",
      "## 数え方",
      "",
      "- 空白を数えません。",
      '- 文章を"貼る"と、あと2文字です。',
      "",
      "## 空白を除く",
      "",
      "- [数え方](https://mojisashi.app/)",
      "- [mojisashi](https://mojisashi.app/): 空白を数えません。",
      "",
      "## テスト用の文章を作る",
      "",
      "- [テスト用の文章を作る](https://mojisashi.app/dummy-text/): 決めた文字数の文章を作ります。",
    );
    expect(llmsProblems(llms, bodies)).toEqual([]);
  });

  it.each([
    ["本文にない文", llmsOf("# mojisashi", "> 無料で使えます。"), "無料で使えます。"],
    [
      "要素をまたいでつながる文",
      llmsOf("- 空白を除く。空白を数えません。"),
      "空白を除く。空白を数えません。",
    ],
    [
      "本文にないリンクの説明",
      llmsOf("- [数え方](https://mojisashi.app/): 無料です。"),
      "無料です。",
    ],
    ["ほかのサイトへのリンク", llmsOf("- [数え方](https://example.com/)"), "https://example.com/"],
    [
      "dev環境へのリンク",
      llmsOf("- [数え方](https://dev.mojisashi.app/): 空白を数えません。"),
      "https://dev.mojisashi.app/",
    ],
    ["### の見出し", llmsOf("# mojisashi", "### 数え方"), "### 数え方"],
    ["コードブロック", llmsOf("# mojisashi", "```"), "```"],
    ["本文にある文でも、- のない行", llmsOf("空白を数えません。"), "空白を数えません。"],
    ["本文にある文でも、番号の付いた行", llmsOf("1. 空白を数えません。"), "1. 空白を数えません。"],
    [
      "決めていないページへのリンク",
      llmsOf("- [作る](https://mojisashi.app/make/)"),
      "https://mojisashi.app/make/",
    ],
    [
      "リンク先のページにない説明",
      llmsOf("- [テスト用の文章を作る](https://mojisashi.app/dummy-text/): 空白を数えません。"),
      "空白を数えません。",
    ],
  ])("%s を止める", (_, llms, named) => {
    const problems = llmsProblems(llms, bodies);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(named);
  });
});

describe("書き出した CSS", () => {
  it("data: の url() は通る", () => {
    expect(cssProblems("a.css", "p{background:url(data:image/png;base64,AA)}")).toEqual([]);
  });

  it.each([
    ["url()", "input[value^=a]{background:url(/a)}"],
    ["引用符つきの url()", 'p{background:url("https://example.com/a")}'],
    ["@import", '@import "https://example.com/a.css";'],
    ["-webkit-image-set()", "p{background:-webkit-image-set(var(--u) 1x)}"],
    ["src()", "p{background-image:src(var(--u))}"],
    ["image()", "p{list-style-image:image('/a')}"],
  ])("%s を止める", (_, css) => {
    expect(cssProblems("a.css", css)).not.toEqual([]);
  });

  it("カスタムプロパティの文字列を読み込む image-set() を止める", () => {
    const css =
      ".\\[--u\\:\\'\\/l\\/0-1\\'\\]{--u:'/l/0-1'}.b{background-image:image-set(var(--u) 1x)}";
    expect(cssProblems("a.css", css)).not.toEqual([]);
  });
});

describe("dist/ と決めた設定のビルド", () => {
  const expected = new Map([["a.js", "console.log(1)"]]);
  const bytes = (text: string) => new TextEncoder().encode(text);

  it("同じなら通る", () => {
    expect(reproductionProblems(expected, new Map([["a.js", bytes("console.log(1)")]]))).toEqual(
      [],
    );
  });

  it.each([
    ["中身が違う", new Map([["a.js", bytes('console.log(1);localStorage.draft="x"')]])],
    [
      "ファイルが多い",
      new Map([
        ["a.js", bytes("console.log(1)")],
        ["b.js", bytes("")],
      ]),
    ],
    ["ファイルが足りない", new Map<string, Uint8Array>()],
  ])("%s と止める", (_, actual) => {
    expect(reproductionProblems(expected, actual)).not.toEqual([]);
  });
});

describe("dist/assets/ のファイルの名前", () => {
  it("ビルドが付けた、中身のハッシュの入った名前は通る", () => {
    expect(
      assetNameProblems(["index.html", "assets/index-DVA07QTa.js", "assets/index-DQgovtDq.css"]),
    ).toEqual([]);
  });

  it.each(["assets/index.js", "assets/app.css", "assets/index-1.js"])(
    "ハッシュのない %s を止める",
    (name) => {
      expect(assetNameProblems([name])).not.toEqual([]);
    },
  );
});
