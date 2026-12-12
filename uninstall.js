// Removes what this server leaves on the computer. It does not edit other apps' config files.
import { existsSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const FOLDERS = join(tmpdir(), "hull-mcp-folders.json"); // Panopto folder list cache

export function uninstall({ confirm = false, dir = dirname(fileURLToPath(import.meta.url)) } = {}) {
  const usual = join(homedir(), ".hull-mcp-profile");
  const profile = process.env.HULL_PROFILE || usual;
  const root = dirname(dirname(dir)); // npx layout: <_npx>/<hash>/node_modules/<package>
  const npx = basename(dirname(dir)) === "node_modules" && basename(dirname(root)) === "_npx";
  const targets = [
    profile + ".cookies.json",
    // a custom HULL_PROFILE could point anywhere (even a real browser profile), so only the default is deleted
    profile === usual && profile,
    FOLDERS,
    npx && root,
  ].filter((p) => p && existsSync(p));

  const failed = [];
  if (confirm)
    for (const p of targets) {
      try { rmSync(p, { recursive: true, force: true, maxRetries: 3 }); }
      catch (e) { failed.push(`${p} (${e.code || e.message})`); }
    }

  return [
    confirm ? "Removed:" : "Nothing deleted yet. Call again with confirm=true to remove:",
    ...(targets.filter((p) => !failed.some((f) => f.startsWith(p))).map((p) => `- ${p}`)),
    failed.length && `Could not remove (close the app and any sign-in window, then delete by hand):\n- ${failed.join("\n- ")}`,
    profile !== usual && `Your own HULL_PROFILE folder is left alone: ${profile}`,
    !npx && `The program folder is left alone, delete it yourself if you want: ${dir}`,
    `Downloaded coursework in ${join(homedir(), "Downloads", "Hull")} is kept.`,
    `${confirm ? "Last step" : "Afterwards"}: remove the "hull" server from your app, or it will install again on the next start. Claude Code: claude mcp remove hull. Claude Desktop: Settings > Developer > Edit Config. Codex: delete [mcp_servers.hull] from ~/.codex/config.toml.`,
  ].filter(Boolean).join("\n");
}
