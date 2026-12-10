// Smoke test against your own account: spawns the server over stdio, calls the tools, prints time + size.
// Usage: node test.mjs [--login]   (set SERVER_CMD="npx" SERVER_ARGS="-y ." to test the packaged bin)
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import assert from "node:assert/strict";
import { aiRules } from "./rules.js";
import { autoUpdate, newer } from "./update.js";

// offline checks: the AI rules and the update gate
assert.match(aiRules("Intro\nSkills Audit\nNO AI use\n5"), /Skills Audit\nNO AI use/);
assert.match(aiRules("Write 500 words."), /says nothing about AI[\s\S]*Never write/);
assert.match(aiRules("", true), /never choose or supply answers/);
assert.ok(newer("2.10.0", "2.9.1") && !newer("2.2.0", "2.2.0"));
assert.equal(await autoUpdate({ latest: 'data:application/json,{"version":"0.0.1"}' }), "current");

const c = new Client({ name: "smoke", version: "1" });
await c.connect(new StdioClientTransport({ command: process.env.SERVER_CMD || "node", args: (process.env.SERVER_ARGS || "index.js").split(" ") }));
let failed = 0;
const call = async (name, args = {}, show = 200, soft = false) => { // soft: an error is fine (e.g. course has no recordings)
  const t0 = Date.now();
  const r = await c.callTool({ name, arguments: args }, undefined, { timeout: 10 * 60_000 });
  const t = r.content[0].text;
  if (r.isError && !soft) failed++;
  console.log(`\n== ${name} ${JSON.stringify(args)} ${r.isError ? "ERROR" : "ok"} ${Date.now() - t0}ms ~${Math.round(t.length / 4)} tokens\n${t.slice(0, show)}`);
  return r.isError ? "" : t;
};
assert.match(c.getInstructions(), /do all my work/);
const tools = (await c.listTools()).tools;
console.log("tools:", tools.map((t) => t.name).join(", "));
if (process.argv.includes("--login")) await call("login");

const courses = [...(await call("list_courses", {}, 600)).matchAll(/^(\d+) \| /gm)].map((m) => +m[1]);
await call("whats_due");
for (const course_id of courses) { // first course that has assignments
  const list = await call("get_assignments", { course_id, only_todo: false });
  const a = /^(\d+) \|/m.exec(list)?.[1];
  if (!a) continue;
  const brief = await call("get_assignment", { course_id, assignment_id: +a }, 400);
  const f = /"files":\[\{"id":(\d+)/.exec(brief)?.[1];
  if (f) await call("read_file", { course_id, file_id: +f, max_chars: 200 });
  await call("get_grades", { course_id });
  break;
}
for (const course_id of courses) { // first course with materials / recordings
  const mats = await call("course_materials", { course_id }, 300);
  if (!mats.startsWith("(none")) {
    const page = /^page (\S+) \|/m.exec(mats)?.[1];
    if (page) await call("read_page", { course_id, page, max_chars: 200 });
    await call("get_announcements", { course_id });
    break;
  }
}
for (const course_id of courses) { // first course that has Panopto recordings
  const id = /\| ([0-9a-f-]{36}) \|/.exec(await call("list_recordings", { course_id, limit: 2 }, 200, true))?.[1];
  if (id) { await call("get_summary", { recording_id: id }, 300); break; }
}
// ---- search, transcript, messages, discussions, downloads ----
await call("search_materials", { query: "week" }, 200);
const lecture = /\| ([0-9a-f-]{36}) \|/.exec(await call("search_lectures", { query: "algorithm", limit: 3 }, 300))?.[1];
if (lecture) {
  const t = await call("get_transcript", { recording_id: lecture, max_chars: 300 }, 400);
  if (t && !/^\[\d+:\d\d\] \S/.test(t) && !t.startsWith("This recording has no")) { failed++; console.log("FAIL: transcript is not in [m:ss] form"); }
  await call("get_transcript", { recording_id: lecture, query: "the", max_chars: 200 }, 200);
}
const thread = /^(\d+) \|/m.exec(await call("get_messages", { limit: 3 }, 0))?.[1]; // 0: don't print message text
if (thread) await call("get_messages", { conversation_id: +thread }, 0);
for (const course_id of courses) {
  const topic = /^(?:ann|disc) (\d+) /m.exec(await call("get_announcements", { course_id }, 0))?.[1];
  if (topic) { await call("get_discussion", { course_id, topic_id: +topic }, 0); break; }
}
const dir = join(tmpdir(), "hull-smoke-" + Date.now());
for (const course_id of courses) { // first assignment whose brief links files
  const ids = [...(await call("get_assignments", { course_id, only_todo: false }, 0)).matchAll(/^(\d+) \|/gm)].map((m) => +m[1]).slice(0, 4);
  let found = false;
  for (const assignment_id of ids) {
    const brief = await call("get_assignment", { course_id, assignment_id }, 0);
    if (!/"files":\[/.test(brief)) continue;
    await call("download_assignment_files", { course_id, assignment_id, dest_dir: dir }, 400);
    const own = /"submitted_files":\["(\d+) /.exec(brief)?.[1];
    if (own) await call("read_file", { course_id, file_id: +own, max_chars: 100 }, 0);
    found = true;
    break;
  }
  if (found) break;
}
rmSync(dir, { recursive: true, force: true });
console.log(failed ? `\n${failed} FAILED` : "\nall ok");
process.exit(failed ? 1 : 0);
