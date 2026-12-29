import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

const SDK_VERSION = "^0.1.0";

export async function initProject(dirArg: string | undefined, force: boolean): Promise<void> {
  const dir = resolve(dirArg ?? ".");
  const name = basename(dir).toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-extension";

  if (!force && existsSync(join(dir, "package.json"))) {
    throw new Error(`${dir} already has a package.json (pass --force to overwrite)`);
  }

  const files: Record<string, string> = {
    "package.json": JSON.stringify({
      name,
      version: "0.1.0",
      publisher: "your-name",
      displayName: name,
      main: "dist/extension.js",
      private: true,
      type: "module",
      scripts: {
        typecheck: "tsc -p tsconfig.json --noEmit && tsc -p panels/tsconfig.json --noEmit",
        dev: "roxum-dev --project .",
      },
      roxum: {
        contributes: {
          sidebarPanels: [
            { id: `your-name.${name}.panel`, title: name, html: "panels/index.html" },
          ],
        },
      },
      devDependencies: {
        "@roxum/extension-sdk": SDK_VERSION,
        typescript: "^5.6.0",
      },
    }, null, 2) + "\n",

    "tsconfig.json": JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        lib: ["ES2022"],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: [],
      },
      include: [
        "src",
        "node_modules/@roxum/extension-sdk/dist/ambient.d.ts",
        "node_modules/@roxum/extension-sdk/dist/txiki.d.ts",
      ],
      exclude: ["panels", "dist", "node_modules"],
    }, null, 2) + "\n",

    // Webview code runs in the browser, so it needs DOM types, not txiki.
    "panels/tsconfig.json": JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022", "DOM"],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: [],
      },
      include: ["."],
    }, null, 2) + "\n",

    "src/extension.ts": `import * as roxum from "roxum";

export function activate(context: { subscriptions: { dispose(): void }[] }) {
  context.subscriptions.push(
    roxum.commands.registerCommand("${name}.hello", () => "hello"),
  );
  roxum.window.showInformationMessage("${name} activated", false);
}

export function deactivate() {}
`,

    "panels/index.html": `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <h2>${name}</h2>
  <script src="main.js"></script>
</body>
</html>
`,
    "panels/styles.css": `body { font: 13px system-ui, sans-serif; color: #ddd; background: transparent; }\n`,
    "panels/main.js": `window.onRoxumMessage = (raw) => {\n  console.log(raw);\n};\n`,

    ".gitignore": "node_modules\ndist\n",
  };

  for (const [rel, content] of Object.entries(files)) {
    const target = join(dir, rel);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  console.log(`created ${dir}`);
  console.log("next: npm install, then run: npx roxum-dev --project .");
}