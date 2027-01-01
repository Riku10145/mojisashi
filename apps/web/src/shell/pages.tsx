import type { Component } from "solid-js";
import { CountPage } from "../app/count/components/CountPage";
import { GeneratePage } from "../app/generate/components/GeneratePage";

// Each page by the path it is served at, as scripts/pages.ts lists them (ADR 0020).
const pages: ReadonlyMap<string, Component> = new Map([
  ["/", CountPage],
  ["/dummy-text/", GeneratePage],
]);

export function pageAt(path: string): Component {
  const Page = pages.get(path);
  if (Page === undefined) {
    throw new Error(`${path} のページはありません`);
  }
  return Page;
}
