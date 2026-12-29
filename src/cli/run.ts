import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import type { CliToApp, InstallMessage } from "../protocol";
import type { CliOptions } from "./args";
import { buildExtension, type BuildResult } from "./build";
import { startServer, type DevServer } from "./server";
import { debounce, watchProject } from "./watch";

const log = (line: string) => console.log(`[roxum-dev] ${line}`);
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

function installMessage(build: BuildResult): InstallMessage {
  return { type: "install", id: build.id, files: build.files };
}

export async function run(options: CliOptions): Promise<void> {
  const projectDir = resolve(options.project);
  const token = options.token ?? randomBytes(8).toString("hex");

  let latest: BuildResult | null = null;
  let stopping = false;

  // One task at a time: a build never overlaps the previous build or push.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (task: () => Promise<void>) => {
    queue = queue.then(task).catch((error) => log(`error: ${errorText(error)}`));
  };

  async function build(reason: string): Promise<BuildResult | null> {
    log(`building (${reason})`);
    try {
      latest = await buildExtension(projectDir);
      log(`built ${latest.id} (${latest.files.length} files)`);
      return latest;
    } catch (error) {
      log(`build failed: ${errorText(error)}`);
      return null;
    }
  }

  await build("startup");

  const server: DevServer = await startServer(
    { host: options.host, port: options.port, token },
    {
      log,
      onReady(sendTo: (message: CliToApp) => void) {
        enqueue(async () => {
          const result = latest ?? (await build("device connected"));
          if (result) {
            sendTo(installMessage(result));
            log(`sent ${result.id} to device`);
          }
        });
      },
      onStatus(status) {
        log(status.ok ? `✓ ${status.id} loaded on device` : `✗ ${status.id}: ${status.error ?? "failed"}`);
      },
    },
  );

  log(`listening on ws://${options.host}:${options.port}`);
  log(`token:   ${token}`);
  log(`session: ${server.session}`);
  log(`project: ${projectDir}`);

  function pushLatest(reason: string): void {
    enqueue(async () => {
      if (stopping) return;
      const result = await build(reason);
      if (!result) return;
      const sent = server.broadcast(installMessage(result));
      log(sent === 0
        ? "no device connected; build is ready for the next connection"
        : `pushed ${result.id} to ${sent} device(s)`);
    });
  }

  let stopWatching = () => {};
  if (options.watch) {
    const onSave = debounce((file: string) => pushLatest(`changed ${file}`), 300);
    stopWatching = watchProject(projectDir, onSave);
    log("watching for changes (Ctrl+C to stop)");
  }

  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    log("stopping");
    stopWatching();
    await queue;
    await server.close();
    process.exit(0);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}