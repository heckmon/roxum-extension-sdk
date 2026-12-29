#!/usr/bin/env node
import { CLI_VERSION, HELP, parseCliArgs } from "./args";
import { run } from "./run";

function main(): void {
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

  run(options).catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}

main();