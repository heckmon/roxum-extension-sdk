import { watch } from "node:fs";

const IGNORED = /(^|[\\/])(node_modules|\.git|dist)([\\/]|$)/;

export function watchProject(dir: string, onChange: (file: string) => void): () => void {
  const watcher = watch(dir, { recursive: true }, (_event, filename) => {
    if (!filename) return;
    const name = filename.toString();
    if (IGNORED.test(name)) return;
    onChange(name);
  });
  return () => watcher.close();
}

export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  ms: number,
): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}