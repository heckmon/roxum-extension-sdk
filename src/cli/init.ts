import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { TEMPLATES, TEMPLATE_NAMES, type TemplateName } from "./template";

export async function initProject(
  dirArg: string | undefined,
  options: { force: boolean; template: string },
): Promise<void> {
  if (!isTemplateName(options.template)) {
    throw new Error(
      `unknown template "${options.template}". Available: ${TEMPLATE_NAMES.join(", ")}`,
    );
  }
  const template = TEMPLATES[options.template];

  const dir = resolve(dirArg ?? ".");
  const name = basename(dir).toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-extension";

  if (!options.force && existsSync(join(dir, "package.json"))) {
    throw new Error(`${dir} already has a package.json (pass --force to overwrite)`);
  }

  const files = template.files({ name });

  for (const rel of Object.keys(files)) {
    const target = join(dir, rel);
    if (!options.force && existsSync(target)) {
      throw new Error(`${rel} already exists (pass --force to overwrite)`);
    }
  }

  for (const [rel, content] of Object.entries(files)) {
    const target = join(dir, rel);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  console.log(`created ${dir} (template: ${options.template})`);
  if (template.notes) console.log(`note: ${template.notes}`);

  const needsInstall = "tsconfig.json" in files;
  if (needsInstall) {
    console.log("next: npm install, then run: npx roxum-dev --project .");
  } else {
    console.log("next: add your files, then run: npx roxum-dev --project .");
  }
}

function isTemplateName(value: string): value is TemplateName {
  return (TEMPLATE_NAMES as readonly string[]).includes(value);
}