const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");

const providersDir = path.join(__dirname, "..", "providers");
const outputDir = path.join(__dirname, "..", "dist");
const manifestPath = path.join(__dirname, "..", "manifest.json");

async function main() {
  const rawManifest = fs.readFileSync(manifestPath, "utf8");
  const manifest = JSON.parse(rawManifest);
  if (!Array.isArray(manifest) || manifest.length === 0) {
    throw new Error("manifest.json must be a non-empty array");
  }

  const providerDirs = fs
    .readdirSync(providersDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory());

  const validNames = new Set(providerDirs.map((d) => d.name));
  for (const entry of manifest) {
    if (!entry || !entry.value || !entry.version) {
      throw new Error(`Invalid manifest entry: ${JSON.stringify(entry)}`);
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(entry.value) || !/^[A-Za-z0-9_.+-]+$/.test(entry.version)) {
      throw new Error(`Invalid manifest id/version: ${entry.value}@${entry.version}`);
    }
    if (!validNames.has(entry.value)) {
      throw new Error(`Manifest provider missing directory: providers/${entry.value}`);
    }
  }

  // Clean stale dist/ outputs before rebuilding.
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });

  for (const providerDir of providerDirs) {
    const sourceDir = path.join(providersDir, providerDir.name);
    const files = fs
      .readdirSync(sourceDir)
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts") && !file.endsWith(".test.ts"));
    const manifestEntry = manifest.find((p) => p.value === providerDir.name);
    if (!manifestEntry) {
      throw new Error(`Missing manifest.json entry for providers/${providerDir.name}`);
    }
    const version = manifestEntry.version;
    const banner = `// @vega-provider ${providerDir.name}\n// @vega-version ${version}\n"use strict";`;

    for (const file of files) {
      await esbuild.build({
        entryPoints: [path.join(sourceDir, file)],
        outfile: path.join(outputDir, providerDir.name, file.replace(/\.ts$/, ".js")),
        bundle: true,
        // Vega runs provider modules in an isolated CommonJS Worker sandbox.
        format: "cjs",
        platform: "browser",
        target: "es2020",
        banner: {
          js: banner,
        },
      });
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
