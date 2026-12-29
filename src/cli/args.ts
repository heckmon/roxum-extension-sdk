import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const pkg = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { version: string };

export const CLI_VERSION = `^${pkg.version}`;

export interface CliOptions {
  port: number;
  host: string;
  token: string | undefined;
  project: string;
  watch: boolean;
  force: boolean;
  help: boolean;
  version: boolean;
  positionals: string[];
}

export const HELP = `Usage:
  roxum-dev [options]            serve and push the project in --project
  roxum-dev init [dir] [options] create an extension project
  roxum-dev build [options]      write the dist/ bundle for the project in --project

Options:
  -p, --port <number>    WebSocket port (default: 7878, or ROXUM_DEV_PORT)
      --host <address>   Bind address (default: 0.0.0.0)
      --token <value>    Pairing token, at least 8 characters (default: random)
      --project <dir>    Extension project folder (default: .)
      --no-watch         Push on connect only, do not rebuild on save
      --force            With init: overwrite existing files
  -h, --help             Show this help
  -v, --version          Show the version
`;

export function parseCliArgs(argv: string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    strict: true,
    allowPositionals: true,
    options: {
      port: { type: "string", short: "p" },
      host: { type: "string" },
      token: { type: "string" },
      project: { type: "string" },
      "no-watch": { type: "boolean" },
      force: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });

  const rawPort = values.port ?? process.env.ROXUM_DEV_PORT ?? "7878";
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`invalid port "${rawPort}"`);
  }

  if (values.token !== undefined && values.token.length < 8) {
    throw new Error("token must be at least 8 characters");
  }

  return {
    port,
    host: values.host ?? "0.0.0.0",
    token: values.token,
    project: values.project ?? ".",
    watch: !values["no-watch"],
    force: values.force ?? false,
    help: values.help ?? false,
    version: values.version ?? false,
    positionals,
  };
}