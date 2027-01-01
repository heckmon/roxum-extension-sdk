export const TEMPLATE_NAMES = ["default", "skeleton", "lsp", "webview", "llmprovider"] as const;
export type TemplateName = (typeof TEMPLATE_NAMES)[number];

export interface TemplateContext {
  name: string;
}

export interface Template {
  description: string;
  files(ctx: TemplateContext): Record<string, string>;
  notes?: string;
}

const tsconfig = JSON.stringify({
  compilerOptions: {
    target: "ES2022",
    module: "ESNext",
    moduleResolution: "Bundler",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
    paths: {
      roxum: ["./node_modules/@roxum/extension-sdk/dist/roxum.d.ts"],
    },
  },
  include: ["src"],
  exclude: ["panels", "webview", "dist", "node_modules"],
}, null, 2) + "\n";

const panelsTsconfig = JSON.stringify({
  compilerOptions: {
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    allowJs: true,
    checkJs: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
  },
  include: ["*.js"],
}, null, 2) + "\n";

const gitignore = "node_modules\ndist\n";

function devPackage(name: string, extra: Record<string, unknown> = {}, scripts: Record<string, string> = {}) {
  return JSON.stringify({
    name,
    version: "0.1.0",
    publisher: "your-name",
    displayName: name,
    main: "dist/extension.js",
    private: true,
    type: "module",
    scripts: {
      typecheck: "tsc -p tsconfig.json --noEmit",
      dev: "roxum-dev --project .",
      ...scripts,
    },
    ...extra,
    devDependencies: {
      "@roxum/extension-sdk": "^0.1.0",
      typescript: "^5.9.3",
    },
  }, null, 2) + "\n";
}

export const TEMPLATES: Record<TemplateName, Template> = {
  default: {
    description: "Extension entry point with an information message.",
    files: ({ name }) => ({
      "package.json": devPackage(name, {
        roxum: {
          contributes: {
            sidebarPanels: [],
          },
        },
      }),
      "tsconfig.json": tsconfig,
      "src/extension.ts": `import * as roxum from "roxum";

export function activate(context: roxum.ExtensionContext) {
  context.subscriptions.push(
    roxum.commands.registerCommand("${name}.hello", () => "hello"),
  );
  roxum.window.showInformationMessage("${name} activated", false);
}

export function deactivate() {}
`,
      ".gitignore": gitignore,
    }),
  },

  skeleton: {
    description: "package.json only. Add your own files.",
    files: ({ name }) => ({
      "package.json": JSON.stringify({
        name,
        version: "0.1.0",
        publisher: "your-name",
        displayName: name,
        main: "dist/extension.js",
      }, null, 2) + "\n",
    }),
  },

  lsp: {
    description: "Language server registration for C and C++ files.",
    files: ({ name }) => ({
      "package.json": devPackage(name, {
        roxum: {
          contributes: {},
        },
      }),
      "tsconfig.json": tsconfig,
      "src/extension.ts": `import * as roxum from "roxum";

export function activate(context: roxum.ExtensionContext) {
  // install must be idempotent: check for the binary before installing it.
  const server = roxum.lsp.register({
    fileExtensions: ["c", "cpp", "h"],
    command: "ccls",
    args: [],
    install: "command -v ccls >/dev/null 2>&1 || apk add --no-cache ccls",
    uninstall: "apk del ccls",
  });
  context.subscriptions.push(server);
}

export function deactivate() {}
`,
      ".gitignore": gitignore,
    }),
    notes: "The language server installs the first time the extension loads. Check the debugger log if it does not appear.",
  },

  webview: {
    description: "Sidebar panel and file viewer webviews.",
    files: ({ name }) => ({
      "package.json": devPackage(name, {
        roxum: {
          contributes: {
            fileContextMenu: [
              {
                command: `${name}.preview`,
                title: "Preview",
                when: { extensions: [".csv"] },
              },
            ],
            viewers: [
              { viewType: `${name}.viewer`, html: "webview/index.html" },
            ],
            sidebarPanels: [
              { id: `your-name.${name}.panel`, title: name, html: "panels/index.html" },
            ],
          },
        },
      }),
      "tsconfig.json": tsconfig,
      "src/extension.ts": `import * as roxum from "roxum";

const VIEWER = "${name}.viewer";
const PANEL = "your-name.${name}.panel";

export function activate(context: roxum.ExtensionContext) {
  context.subscriptions.push(
    roxum.commands.registerCommand("${name}.preview", (file: { path: string; name: string }) =>
      roxum.window.openWebview(VIEWER, file.path, file.name),
    ),

    roxum.window.onDidReceiveWebviewMessage(VIEWER, async (filePath, raw) => {
      try {
        const msg = JSON.parse(raw);
        if (msg.type !== "ready") return;
        const text = await roxum.workspace.readTextFile(filePath);
        await roxum.window.postWebviewMessage(
          VIEWER,
          filePath,
          JSON.stringify({ type: "file", name: filePath.split("/").pop(), text }),
        );
      } catch (e) {
        console.log("viewer failed:", String(e));
      }
    }),

    roxum.window.onDidReceiveWebviewMessage(PANEL, async (_instanceId, raw) => {
      try {
        const msg = JSON.parse(raw);
        if (msg.type === "ready") {
          await roxum.window.postWebviewMessage(
            PANEL,
            "",
            JSON.stringify({ type: "state", count: 0 }),
          );
        }
      } catch (e) {
        console.log("panel failed:", String(e));
      }
    }),
  );
}

export function deactivate() {}
`,
      ".gitignore": gitignore,
      "panels/tsconfig.json": panelsTsconfig,
      "panels/index.html": `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <h2>${name}</h2>
  <div id="status">Waiting for extension…</div>
  <script src="main.js"></script>
</body>
</html>
`,
      "panels/styles.css": `:root { color-scheme: dark; }
html, body { margin: 0; background: transparent; color: #ddd; font: 13px system-ui, sans-serif; }
body { padding: 12px; box-sizing: border-box; }
`,
      "panels/main.js": `window.onRoxumMessage = (raw) => {
  const msg = JSON.parse(raw);
  if (msg.type === "state") {
    document.getElementById("status").textContent = "Count: " + msg.count;
  }
};
`,
      "webview/index.html": `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div id="status">Loading…</div>
  <pre id="content"></pre>
  <script src="main.js"></script>
</body>
</html>
`,
      "webview/styles.css": `:root { color-scheme: dark; }
html, body { margin: 0; background: transparent; color: #ddd; font: 13px ui-monospace, monospace; }
pre { margin: 0; padding: 12px; white-space: pre-wrap; }
`,
      "webview/main.js": `window.onRoxumMessage = (raw) => {
  const msg = JSON.parse(raw);
  if (msg.type === "file") {
    document.getElementById("status").textContent = msg.name;
    document.getElementById("content").textContent = msg.text;
  }
};
`,
    }),
  },

  llmprovider: {
    description: "LLM provider manifest. No TypeScript; add index.js yourself.",
    files: ({ name }) => ({
      "package.json": JSON.stringify({
        name,
        displayName: "ACME Chat",
        version: "1.0.0",
        publisher: "acme",
        main: "index.js",
        roxum: {
          contributes: {
            llmProviders: [
              {
                id: "acme",
                displayName: "ACME Chat",
                type: "scripted",
                baseUrl: "https://api.acme.example/v2",
                defaultModel: "acme-chat-1",
                requiresApiKey: true,
              },
            ],
          },
        },
      }, null, 2) + "\n",
    }),
    notes: "llmProviders is not supported by the app yet. This manifest is a draft for the upcoming provider API.",
  },
};