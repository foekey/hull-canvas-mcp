// Self-update in the background; the new version is used from the next launch.
// This runs whatever is on the repo's main branch. Set HULL_NO_UPDATE=1 to turn it off.
// shortcut: no lock, so two apps starting at once could both install; add a lock file if installs ever break.
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const REPO = "foekey/hull-canvas-mcp";
const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));

export const newer = (a, b) => a.localeCompare(b, "en", { numeric: true }) > 0;

// npm without a shell: Windows ships npm-cli.js next to node, elsewhere npm is on PATH.
const npm = (args, cwd) => {
  const cli = join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  const opts = { cwd, timeout: 5 * 60_000 };
  return existsSync(cli) ? run(process.execPath, [cli, ...args], opts) : run("npm", args, opts);
};

export async function autoUpdate({
  dir = HERE,
  latest = `https://raw.githubusercontent.com/${REPO}/main/package.json`,
  tarball = `https://codeload.github.com/${REPO}/tar.gz/refs/heads/main`,
  log = (m) => console.error(`hull update: ${m}`), // stdout belongs to MCP
} = {}) {
  if (process.env.HULL_NO_UPDATE) return "off";
  try {
    const have = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
    const res = await fetch(latest, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return "unreachable";
    const { version } = await res.json();
    if (!newer(version, have)) return "current";

    if (existsSync(join(dir, ".git"))) {
      const git = async (...a) => (await run("git", a, { cwd: dir, timeout: 60_000 })).stdout.trim();
      // never touch a checkout someone is working in
      if ((await git("status", "--porcelain")) || (await git("branch", "--show-current")) !== "main") return "skipped";
      await git("pull", "--ff-only");
      await npm(["install", "--omit=dev", "--no-audit", "--no-fund"], dir);
    } else {
      const root = dirname(dirname(dir)); // <root>/node_modules/<package>
      if (basename(dirname(dir)) !== "node_modules" || basename(dirname(root)) !== "_npx") return "manual";
      await npm(["install", tarball, "--prefix", root, "--prefer-online", "--no-audit", "--no-fund"], root);
    }
    log(`${have} -> ${version}, restart the app to use it`);
    return "updated";
  } catch (e) {
    log(`failed: ${e.message}`);
    return "failed";
  }
}
