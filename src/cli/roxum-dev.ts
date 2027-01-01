#!/usr/bin/env node
import { CLI_VERSION, HELP, parseCliArgs } from "./args";
import { resolve } from "node:path";
import { writeBundle } from "./build";
import { initProject } from "./init";
import { run } from "./run";

async function main(): Promise<void> {
  let options;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`roxum-dev: ${message}`);
    console.error("Run 'roxum-dev --help' for usage.");
    process.exit(2);
  }

  if (options.help) {
    console.log(HELP);
    return;
  }
  if (options.version) {
    console.log(CLI_VERSION);
    return;
  }

  const [command, target, ...extra] = options.positionals;

  if (command === "build") {
    if (target !== undefined || extra.length > 0) {
      console.error("roxum-dev: build takes no positional arguments; use --project <dir>");
      process.exit(2);
    }
    const output = await writeBundle(resolve(options.project));
    console.log(`[roxum-dev] built ${output}`);
    return;
  }

  if (command === "init") {
    if (extra.length > 0) {
      console.error("roxum-dev: init takes at most one directory");
      process.exit(2);
    }
    await initProject(target, { force: options.force, template: options.template });
    return;
  }

  if (command !== undefined) {
    console.error(`roxum-dev: unknown command "${command}"`);
    console.error("Run 'roxum-dev --help' for usage.");
    process.exit(2);
  }

  await run(options);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});