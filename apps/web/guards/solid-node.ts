// Solid's JSX types name lib.dom's Node, and src/app/ is compiled without lib.dom (ADR 0007).
// An unknown name would make every element there `any`, so this gives it a type nobody can make.
declare global {
  interface Node {
    readonly madeBySolid: never;
  }
}

export {};
