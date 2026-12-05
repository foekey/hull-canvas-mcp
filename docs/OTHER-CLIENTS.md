# Other IDEs and clients

For Claude and Codex see the [main README](../README.md). The server is a standard stdio MCP server, so any MCP client can run it. Needs Node.js 18+. After adding it, ask it to **log in to hull** once.

Below, `URL` stands for:

```
https://codeload.github.com/foekey/hull-canvas-mcp/tar.gz/refs/heads/main
```

Replace it with that address. On Windows, if a client can't launch `npx`, use command `cmd` with args `["/c", "npx", "-y", "URL"]`.

## Cursor, Windsurf, Cline, Gemini CLI, JetBrains AI Assistant

| Client | Where |
|---|---|
| Cursor | `~/.cursor/mcp.json` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |
| Cline | MCP Servers > Configure |
| Gemini CLI | `~/.gemini/settings.json` |
| JetBrains | Settings > Tools > AI Assistant > Model Context Protocol |

```json
{
  "mcpServers": {
    "hull": { "command": "npx", "args": ["-y", "URL"] }
  }
}
```

## VS Code (GitHub Copilot)

`.vscode/mcp.json`, or run **MCP: Add Server**:

```json
{
  "servers": {
    "hull": { "type": "stdio", "command": "npx", "args": ["-y", "URL"] }
  }
}
```

## Google Antigravity (IDE, CLI and 2.0)

`~/.gemini/config/mcp_config.json`, or `.agents/mcp_config.json` in a project. In the IDE: agent panel **...** > **MCP Servers** > **Manage MCP Servers** > **View raw config**.

```json
{
  "mcpServers": {
    "hull": { "command": "npx", "args": ["-y", "URL"], "timeoutSeconds": 600 }
  }
}
```

On Windows use `"command": "npx.cmd"`. Keep `timeoutSeconds`, or `login` can be cut off while you sign in.

## OpenCode

`opencode.json` in your project, or `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "hull": { "type": "local", "command": ["npx", "-y", "URL"], "enabled": true, "timeout": 60000 }
  }
}
```

Keep `timeout`: the 5 s default is shorter than a first-run download. Newer releases (V2 docs) nest servers under `mcp.servers` and use `disabled` instead of `enabled`.

## Zed

`settings.json`:

```json
{
  "context_servers": {
    "hull": { "command": { "path": "npx", "args": ["-y", "URL"] } }
  }
}
```
