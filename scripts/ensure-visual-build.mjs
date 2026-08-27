import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export const VISUAL_BUILD_MARKER = ".next/.opc-visual-build-provenance.json";
export const VISUAL_BUILD_PROVENANCE_VERSION = 1;

const SOURCE_ROOTS = ["app", "components", "lib", "public", "src"];
const CONFIG_NAMES = new Set([
  "package.json",
  "package-lock.json",
  "jsconfig.json",
  "tsconfig.json",
]);
const CONFIG_PATTERNS = [/^next\.config\./, /^postcss\.config\./, /^middleware\./];
const IGNORED_NAMES = new Set([".DS_Store", "node_modules", ".next"]);

// These are the only NEXT_PUBLIC values referenced by the current product build.
// Explicit empty values override developer-local .env files and reproduce the
// repository's backend-disabled canonical build without storing credentials.
export const CANONICAL_VISUAL_BUILD_ENV = Object.freeze({
  DASHSCOPE_API_KEY: "",
  DEEPSEEK_API_KEY: "visual-fixture-key",
  DEEPSEEK_BASE_URL: "https://api.deepseek.com",
  DEEPSEEK_MODEL: "deepseek-chat",
  FEISHU_APP_ID: "visual-fixture-app",
  FEISHU_APP_SECRET: "visual-fixture-secret",
  NEXT_PUBLIC_ICP_NUMBER: "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
  NEXT_PUBLIC_SUPABASE_URL: "",
  OPC_DATA_BACKEND: "",
  OPC_OPENAI_COMPATIBLE_API_KEY: "",
  OPC_RUNNER_ENDPOINT: "",
  OPC_RUNNER_TOKEN: "",
  OPENAI_API_KEY: "",
  QWEN_API_KEY: "",
  SALES_ASSISTANT_SIGNING_SECRET: "",
  SALES_ASSISTANT_URL: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
});

function hashParts(parts) {
  const hash = createHash("sha256");
  for (const part of parts) {
    const value = Buffer.isBuffer(part) ? part : Buffer.from(String(part));
    hash.update(String(value.length));
    hash.update(":");
    hash.update(value);
    hash.update("\n");
  }
  return hash.digest("hex");
}

async function pathExists(target) {
  try {
    await stat(target);
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

async function collectFiles(rootDir, relativeDir, output) {
  const absoluteDir = path.join(rootDir, relativeDir);
  if (!(await pathExists(absoluteDir))) return;

  const entries = await readdir(absoluteDir, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name, "en"));

  for (const entry of entries) {
    if (IGNORED_NAMES.has(entry.name)) continue;
    const relativePath = path.posix.join(relativeDir.split(path.sep).join(path.posix.sep), entry.name);
    if (entry.isDirectory()) {
      await collectFiles(rootDir, relativePath, output);
    } else if (entry.isFile()) {
      output.push(relativePath);
    }
  }
}

export async function collectVisualBuildInputs(rootDir = process.cwd()) {
  const inputs = [];
  const topLevel = await readdir(rootDir, { withFileTypes: true });

  for (const entry of topLevel) {
    if (!entry.isFile()) continue;
    if (CONFIG_NAMES.has(entry.name) || CONFIG_PATTERNS.some((pattern) => pattern.test(entry.name))) {
      inputs.push(entry.name);
    }
  }

  for (const sourceRoot of SOURCE_ROOTS) {
    await collectFiles(rootDir, sourceRoot, inputs);
  }

  return [...new Set(inputs)].sort((left, right) => left.localeCompare(right, "en"));
}

export async function computeVisualBuildProvenance({
  rootDir = process.cwd(),
  buildEnv = CANONICAL_VISUAL_BUILD_ENV,
} = {}) {
  const inputs = await collectVisualBuildInputs(rootDir);
  const sourceParts = [`schema:${VISUAL_BUILD_PROVENANCE_VERSION}`];

  for (const relativePath of inputs) {
    sourceParts.push(relativePath, await readFile(path.join(rootDir, relativePath)));
  }

  const sourceFingerprint = hashParts(sourceParts);
  const buildEnvEntries = Object.entries(buildEnv).sort(([left], [right]) => left.localeCompare(right, "en"));
  const buildEnvFingerprint = hashParts(buildEnvEntries.flatMap(([key, value]) => [key, value]));
  const fingerprint = hashParts([
    `schema:${VISUAL_BUILD_PROVENANCE_VERSION}`,
    sourceFingerprint,
    buildEnvFingerprint,
  ]);

  return {
    version: VISUAL_BUILD_PROVENANCE_VERSION,
    fingerprint,
    sourceFingerprint,
    buildEnvFingerprint,
    inputCount: inputs.length,
  };
}

export async function readVisualBuildMarker(rootDir = process.cwd()) {
  const markerPath = path.join(rootDir, VISUAL_BUILD_MARKER);
  try {
    const marker = JSON.parse(await readFile(markerPath, "utf8"));
    if (!marker || typeof marker !== "object" || typeof marker.fingerprint !== "string") {
      return { marker: null, reason: "corrupt-marker" };
    }
    return { marker, reason: null };
  } catch (error) {
    if (error?.code === "ENOENT") return { marker: null, reason: "missing-marker" };
    if (error instanceof SyntaxError) return { marker: null, reason: "corrupt-marker" };
    throw error;
  }
}

export function visualBuildMarkerMatches(marker, provenance) {
  return Boolean(
    marker &&
      marker.version === provenance.version &&
      marker.fingerprint === provenance.fingerprint &&
      marker.sourceFingerprint === provenance.sourceFingerprint &&
      marker.buildEnvFingerprint === provenance.buildEnvFingerprint,
  );
}

function canonicalBuildProcessEnv(buildEnv) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (
      key.startsWith("NEXT_PUBLIC_") ||
      key.endsWith("_API_KEY") ||
      key.endsWith("_APP_SECRET") ||
      key.endsWith("_SIGNING_SECRET")
    ) {
      delete env[key];
    }
  }
  return { ...env, ...buildEnv };
}

async function runProtectedCommand(command) {
  if (!command.length) return;
  await new Promise((resolve, reject) => {
    const child = spawn(command[0], command.slice(1), {
      env: canonicalBuildProcessEnv(CANONICAL_VISUAL_BUILD_ENV),
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`Protected test command failed (${signal || code})`));
    });
  });
}

export async function runCanonicalVisualBuild({ rootDir, buildEnv }) {
  await new Promise((resolve, reject) => {
    const child = spawn("npm", ["run", "build"], {
      cwd: rootDir,
      env: canonicalBuildProcessEnv(buildEnv),
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`Canonical visual build failed (${signal || code})`));
    });
  });
}

export async function ensureVisualBuild({
  rootDir = process.cwd(),
  buildEnv = CANONICAL_VISUAL_BUILD_ENV,
  buildRunner = runCanonicalVisualBuild,
  now = () => new Date(),
} = {}) {
  const provenance = await computeVisualBuildProvenance({ rootDir, buildEnv });
  const markerResult = await readVisualBuildMarker(rootDir);
  const nextDirExists = await pathExists(path.join(rootDir, ".next"));

  if (nextDirExists && visualBuildMarkerMatches(markerResult.marker, provenance)) {
    return { action: "reuse", reason: "matching-marker", provenance };
  }

  const reason = !nextDirExists
    ? "missing-build"
    : markerResult.reason || "fingerprint-mismatch";

  await buildRunner({ rootDir, buildEnv });
  await mkdir(path.join(rootDir, ".next"), { recursive: true });
  const marker = {
    ...provenance,
    createdAt: now().toISOString(),
    nodeVersion: process.version,
  };
  await writeFile(
    path.join(rootDir, VISUAL_BUILD_MARKER),
    `${JSON.stringify(marker, null, 2)}\n`,
    "utf8",
  );

  return { action: "build", reason, provenance };
}

async function main() {
  const result = await ensureVisualBuild();
  const verb = result.action === "reuse" ? "reusing" : "created";
  console.log(
    `[visual-build] ${verb} canonical build; ${result.reason}; fingerprint=${result.provenance.fingerprint}`,
  );
  const separator = process.argv.indexOf("--");
  if (separator !== -1) await runProtectedCommand(process.argv.slice(separator + 1));
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`[visual-build] ${error?.stack || error}`);
    process.exitCode = 1;
  });
}
