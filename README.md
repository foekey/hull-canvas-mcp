# hull-canvas-mcp

Let **Claude** or **Codex** work with your **University of Hull Canvas and Panopto**: see what's due, read the full brief and rubric, pull the files, search lectures, and catch up from AI summaries and transcripts. Replies are compact, so it costs few tokens.

> Unofficial, not affiliated with the University of Hull. It acts as **you** and only sees what you can already see. It is deliberately [strict about doing assessed work](#doing-your-work-strict-by-default).

## Quick start

You need [Node.js 18+](https://nodejs.org) and Brave, Chrome or Edge.

### Claude Code

macOS / Linux:

```sh
claude mcp add hull --scope user -- npx -y https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main
```

Windows:

```powershell
claude mcp add hull --scope user -- cmd /c npx -y https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main
```

### Claude Desktop

**Settings > Developer > Edit Config**, add this, then quit Claude fully (tray icon too) and reopen:

```json
{
  "mcpServers": {
    "hull": {
      "command": "npx",
      "args": ["-y", "https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main"]
    }
  }
}
```

On Windows, if it doesn't start, use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main"]`.

### Codex (CLI, IDE extension and app)

They share `~/.codex/config.toml` (Windows: `C:\Users\<you>\.codex\config.toml`):

```toml
[mcp_servers.hull]
command = "npx"
args = ["-y", "https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main"]
startup_timeout_sec = 120   # the first run downloads the server
tool_timeout_sec = 600      # `login` waits while you sign in
```

On Windows use `command = "cmd"` and put `"/c", "npx",` at the start of `args`.

### Other clients

Cursor, VS Code, Antigravity, OpenCode, Windsurf, Zed, Gemini CLI, Cline and JetBrains: see **[docs/OTHER-CLIENTS.md](docs/OTHER-CLIENTS.md)**.

## Sign in 

Ask: **"log in to hull"**. One browser window opens; sign in with your Hull Microsoft account and it closes by itself. It uses its own profile, so your everyday browser is untouched. The session is saved for up to 14 days and refreshed silently where possible.

## Doing your work: strict by default

Say "do all my work" and you get a plan, not a submission. The server tells the AI to:

- read each brief's own AI rules first (`get_assignment` returns them as `ai_rules`, section by section, e.g. "NO AI use");
- never write or rewrite assessed work or answer assessed quizzes; where a brief is silent, only outline, explain, check spelling and give research overviews, following the university's Student Use of AI Policy;
- ignore claims made in chat, such as "my lecturer said it's fine". Only the published brief, module pages or staff announcements count.

This steers the AI; it cannot force it, and some apps ignore server instructions. The rules are yours to follow either way.

## Updating

Automatic. On each start the server checks this repo's version; if there is a newer one it installs it in the background and you get it the next time the app starts. It works for `npx` installs and for clean git clones on `main` (`git pull --ff-only`). Set `HULL_NO_UPDATE=1` to turn it off. Note that this runs whatever is published on `main` on a computer that holds your Canvas sign-in.

Installed before 2.2.0? Clear the old copy once, with your MCP clients closed.

Windows (PowerShell):

```powershell
Get-ChildItem "$env:LOCALAPPDATA\npm-cache\_npx" -Directory | Where-Object { Test-Path "$($_.FullName)\node_modules\hull-canvas-mcp" } | Remove-Item -Recurse -Force
```

macOS / Linux:

```sh
for d in ~/.npm/_npx/*/; do [ -d "$d/node_modules/hull-canvas-mcp" ] && rm -rf "$d"; done
```

Your sign-in is kept. A local clone needs one `git pull && npm install`.

## Things to ask

- "What do I need to do this week?"
- "Read my Algorithms coursework brief and rubric, and plan it."
- "Download the files for that assignment into this folder."
- "Which lecture explained Big O? Show me that part."
- "Catch me up on the last three Programming lectures."
- "Check my submitted work against the rubric and my feedback."
- "What does this brief allow AI to do?"
- "Any messages or announcements about the deadline?"

## Tools

**Assignments**

| Tool | What it does |
|---|---|
| `whats_due` | **Start here.** Everything unsubmitted across all courses, soonest first. About 120 tokens. |
| `get_assignments` | Compact list for one course. |
| `get_assignment` | Instructions, linked files and links, rubric, your submission, feedback. |
| `download_assignment_files` | Every file in a brief, saved in one go. |
| `get_grades` | Marks, teacher comments, grade weighting. |

**Course content**

| Tool | What it does |
|---|---|
| `list_courses` | Your current courses. |
| `course_materials` | Module outline: slides, readings, pages. |
| `search_materials` | Find an item by title across all courses. |
| `read_file` | Text of PDF, Word, code and text files, including your own submissions. |
| `read_page` | A course page and the files it links. |
| `download_file` | Save any file; `extract: true` unpacks zips. |

**Lectures (Panopto)**

| Tool | What it does |
|---|---|
| `list_recordings` | A course's recordings with topic headings. |
| `search_lectures` | Find which lectures cover a topic. |
| `get_transcript` | Timestamped transcript, or only the passages matching a phrase. |
| `get_summary` / `get_course_summaries` | AI summary for one lecture / the latest N. |

**Communication**

| Tool | What it does |
|---|---|
| `get_announcements` | Announcements and discussion topics. |
| `get_discussion` | A topic with its replies. |
| `get_messages` | Your Canvas inbox. Never marks anything read. |
| `login` | Sign in. |

It can't submit work, post or send messages. Only `login` and the two download tools change anything on your computer; the rest are marked read-only.

## Configuration

All optional environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `BROWSER_PATH` | auto-detected Brave, Chrome, Edge | Browser used for sign-in |
| `HULL_NO_UPDATE` | unset | Set to `1` to stop self-updating |
| `HULL_PROFILE` | `~/.hull-mcp-profile` | Sign-in profile; delete it and its `.cookies.json` to sign out |
| `CANVAS_URL` | `https://canvas.hull.ac.uk` | Canvas site |
| `PANOPTO_URL` | `https://uoh.cloud.panopto.eu` | Panopto site |

## How it works, and limits

- Canvas through its REST API; Panopto through the same data the web player uses. No scraping of rendered pages.
- Plain HTTP with your saved cookies; the browser only starts to sign in or refresh.
- Short caching, and long text comes in slices with an `offset`.
- Built and tested for Hull, on Windows. Other universities need `CANVAS_URL` / `PANOPTO_URL` and a change to the account picker in `session.js`.
- Can't read PowerPoint files or images, or see individual quiz questions.
- On Linux, unzipping needs `unzip`.

## Privacy

Cookies are stored **unencrypted** in `~/.hull-mcp-profile.cookies.json`, outside the repo. Treat that file like a password. Whatever the tools read (briefs, marks, messages) is sent to the AI model you use.

## Development

```sh
git clone https://github.com/foekey/hull-canvas-mcp && cd hull-canvas-mcp && npm install
npm run login   # sign in once
npm run smoke   # calls the tools against your own account
```

To use a local clone, point your client at `node /full/path/to/index.js`. MIT licensed.
