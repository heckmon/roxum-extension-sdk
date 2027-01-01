import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, posix, relative } from "node:path";
import * as esbuild from "esbuild";
import type { InstallFile } from "../protocol";

export interface BuildResult {
  id: string;
  files: InstallFile[];
  bundlePath: string | null;
}

interface Manifest {
  name: string;
  publisher?: string;
  main?: string;
  roxum?: { contributes?: unknown };
}

const ENTRY_CANDIDATES = ["src/extension.ts", "src/extension.js", "extension.ts", "extension.js"];
const TEXT_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".json", ".html", ".htm", ".css", ".svg", ".txt", ".md"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist"]);

export async function buildExtension(projectDir: string): Promise<BuildResult> {
  const manifestPath = join(projectDir, "package.json");
  if (!existsSync(manifestPath)) {
    throw new Error(`no package.json in ${projectDir}`);
  }
  const manifestText = await readFile(manifestPath, "utf8");
  const manifest = parseManifest(manifestText);

  const id = `${manifest.publisher ?? "unknown"}.${manifest.name}`;
  const files: InstallFile[] = [{ path: "package.json", content: manifestText }];
  const claimed = new Set<string>(["package.json"]);
  let bundlePath: string | null = null;

  const code = await resolveCode(projectDir, manifest);
  if (code) {
    const bundled = await bundle(code.source);
    files.push({ path: code.outPath, content: bundled });
    claimed.add(code.outPath);
    bundlePath = code.outPath;
  }

  for (const rel of await collectAssets(projectDir, manifest)) {
    if (claimed.has(rel)) continue;
    claimed.add(rel);
    files.push(await readAsset(projectDir, rel));
  }

  return { id, files, bundlePath };
}

function parseManifest(text: string): Manifest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`package.json is not valid JSON: ${reason}`);
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("package.json must contain a JSON object");
  }

  const manifest = parsed as Partial<Manifest>;
  if (typeof manifest.name !== "string" || manifest.name.trim() === "") {
    throw new Error('package.json needs a "name"');
  }
  if (manifest.main !== undefined) {
    if (typeof manifest.main !== "string" || manifest.main.trim() === "") {
      throw new Error('"main" must be a non-empty string when set');
    }
    if (!isSafeRelative(manifest.main)) {
      throw new Error(`"main" must be a relative path inside the project: ${manifest.main}`);
    }
  }

  return manifest as Manifest;
}

async function resolveCode(
  projectDir: string,
  manifest: Manifest,
): Promise<{ source: string; outPath: string } | null> {
  const sourceEntry = ENTRY_CANDIDATES
    .map((candidate) => join(projectDir, candidate))
    .find((candidate) => existsSync(candidate));

  if (manifest.main === undefined) {
    if (sourceEntry) {
      throw new Error(
        `found ${relative(projectDir, sourceEntry)} but package.json has no "main". ` +
          `Add "main" (for example "dist/extension.js") so the build knows where to write the bundle.`,
      );
    }
    return null;
  }

  const outPath = posix.normalize(manifest.main);
  const declared = join(projectDir, outPath);
  const source = sourceEntry ?? (existsSync(declared) ? declared : undefined);

  if (!source) {
    throw new Error(
      `"main" is ${outPath}, but no source was found. ` +
        `Looked for ${ENTRY_CANDIDATES.join(", ")} and ${outPath}.`,
    );
  }

  return { source, outPath };
}

export async function writeBundle(projectDir: string): Promise<string> {
  const result = await buildExtension(projectDir);

  if (result.bundlePath === null) {
    throw new Error("this extension has no code to bundle (no \"main\" in package.json)");
  }

  const bundle = result.files.find((file) => file.path === result.bundlePath);
  if (!bundle) throw new Error(`bundle for "${result.bundlePath}" was not produced`);

  const target = join(projectDir, result.bundlePath);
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