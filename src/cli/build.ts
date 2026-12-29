import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, posix } from "node:path";
import * as esbuild from "esbuild";
import type { InstallFile } from "../protocol";

export interface BuildResult {
  id: string;
  files: InstallFile[];
}

interface Manifest {
  name: string;
  publisher?: string;
  main: string;
  roxum?: { contributes?: unknown };
}

const ENTRY_CANDIDATES = ["src/extension.ts", "src/extension.js", "extension.ts", "extension.js"];
const TEXT_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".json", ".html", ".htm", ".css", ".svg", ".txt", ".md"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist"]);

export async function buildExtension(projectDir: string): Promise<BuildResult> {
  const manifestText = await readFile(join(projectDir, "package.json"), "utf8");
  const manifest = JSON.parse(manifestText) as Manifest;

  if (!manifest.name || !manifest.main) {
    throw new Error('package.json needs "name" and "main"');
  }
  if (!isSafeRelative(manifest.main)) {
    throw new Error(`"main" must be a relative path inside the project: ${manifest.main}`);
  }

  const id = `${manifest.publisher ?? "unknown"}.${manifest.name}`;
  const entry = ENTRY_CANDIDATES
    .map((candidate) => join(projectDir, candidate))
    .find((candidate) => existsSync(candidate));
  if (!entry) {
    throw new Error(`no entry file found (looked for ${ENTRY_CANDIDATES.join(", ")})`);
  }

  const bundled = await bundle(entry);

  const files: InstallFile[] = [
    { path: "package.json", content: manifestText },
    { path: manifest.main, content: bundled },
  ];

  const seen = new Set(["package.json", posix.normalize(manifest.main)]);
  for (const rel of await collectAssets(projectDir, manifest)) {
    if (seen.has(rel)) continue;
    seen.add(rel);
    files.push(await readAsset(projectDir, rel));
  }

  return { id, files };
}

export async function writeBundle(projectDir: string): Promise<string> {
  const result = await buildExtension(projectDir);

  const manifest = JSON.parse(
    await readFile(join(projectDir, "package.json"), "utf8"),
  ) as Manifest;
  const mainPath = posix.normalize(manifest.main);

  const bundle = result.files.find((file) => file.path === mainPath);
  if (!bundle) throw new Error(`bundle for "${mainPath}" was not produced`);

  const target = join(projectDir, mainPath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bundle.content, "utf8");
  return target;
}

async function bundle(entry: string): Promise<string> {
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2020",
    external: ["roxum", "tjs:*"],
    write: false,
    logLevel: "silent",
  });

  const output = result.outputFiles?.[0];
  if (!output) throw new Error("esbuild produced no output");
  return output.text;
}

async function collectAssets(projectDir: string, manifest: Manifest): Promise<string[]> {
  const refs = new Set<string>();
  findAssetRefs(manifest.roxum?.contributes, refs);

  const out = new Set<string>();
  for (const ref of refs) {
    if (!isSafeRelative(ref)) throw new Error(`asset path escapes the project: ${ref}`);
    if (!existsSync(join(projectDir, ref))) throw new Error(`missing asset referenced in package.json: ${ref}`);

    const dir = posix.dirname(ref);
    if (dir === ".") {
      out.add(ref);
      continue;
    }
    for (const file of await listFiles(projectDir, dir)) out.add(file);
  }
  return [...out];
}

function findAssetRefs(node: unknown, refs: Set<string>): void {
  if (Array.isArray(node)) {
    for (const item of node) findAssetRefs(item, refs);
    return;
  }
  if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if ((key === "html" || key === "icon") && typeof value === "string") {
        refs.add(posix.normalize(value));
      } else {
        findAssetRefs(value, refs);
      }
    }
  }
}

async function listFiles(projectDir: string, relDir: string): Promise<string[]> {
  const entries = await readdir(join(projectDir, relDir), { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const rel = posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(projectDir, rel)));
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
  return files;
}

async function readAsset(projectDir: string, rel: string): Promise<InstallFile> {
  const bytes = await readFile(join(projectDir, rel));
  if (TEXT_EXTENSIONS.has(extname(rel).toLowerCase())) {
    return { path: rel, content: bytes.toString("utf8") };
  }
  return { path: rel, content: bytes.toString("base64"), encoding: "base64" };
}

function isSafeRelative(p: string): boolean {
  const normalized = posix.normalize(p);
  return !posix.isAbsolute(normalized) && normalized !== ".." && !normalized.startsWith("../");
}