// stopped-by: @typescript-eslint/no-implied-eval
export function run(code: string): void {
  setTimeout(code, 0);
}
