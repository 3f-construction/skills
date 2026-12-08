# 3FC CADCraft setup prompt

Paste everything below the line into Claude on the computer you want set up. It works best in Claude Code (Terminal), where Claude can run the commands itself. In the Claude app, Claude will walk you through the steps and you run the Terminal commands.

---

Set up CADCraft on this computer so Claude can draft 3F Construction shop drawings. Work through the steps in order, tell me what you find at each one, and stop if a step fails. Do not guess a path or a version number.

**1. Check what you can do here.** If you have a shell on my computer (Claude Code in Terminal), run the commands yourself. If this is a chat window, give me one step at a time and wait for what I paste back. A chat cannot edit Claude's own config file, so I will run that command.

**2. Check whether it is already done.** Look for CADCraft tools in this session: `open`, `execute`, `render`, `inspect_drawing`, `query_entities`. If they are there, skip to step 7.

**3. Download CADCraft.** Use only the official page, https://getartcraft.com/apps/cadcraft (releases: https://github.com/storytold/cadcraft/releases/latest). On a Mac I need two files from the latest release:

- `cadcraft-<version>-macos-universal.dmg`, the app. Open it and drag CADCraft to Applications.
- `cadcraft-cli-<version>-macos-universal.zip`, the command-line tool Claude talks to.

**4. Install the command-line tool.**

```bash
cd ~/Downloads
unzip -o cadcraft-cli-*-macos-universal.zip -d cadcraft-cli-unzipped
sudo mkdir -p /usr/local/bin
sudo install -m 755 "$(find cadcraft-cli-unzipped -type f -name cadcraft-cli | head -1)" /usr/local/bin/cadcraft-cli
which cadcraft-cli && cadcraft-cli --version
```

`which` must print `/usr/local/bin/cadcraft-cli`. If it prints nothing, stop and tell me. If macOS blocks the tool as unverified, tell me to allow it under System Settings, Privacy & Security, then run the last line again.

**5. Add the MCP server.** Name it exactly `cadcraft`. Transport stdio, command `/usr/local/bin/cadcraft-cli`, args `mcp`. No other flags.

- Claude Code:

  ```bash
  claude mcp add cadcraft --transport stdio --scope user -- /usr/local/bin/cadcraft-cli mcp
  ```

- Claude desktop app: add this under `mcpServers` in `claude_desktop_config.json`, keeping every server already there:

  ```json
  "cadcraft": { "command": "/usr/local/bin/cadcraft-cli", "args": ["mcp"] }
  ```

  On a Mac this Terminal command does it and backs the file up first:

  ```bash
  python3 - <<'EOF'
  import json, os, shutil
  p = os.path.expanduser("~/Library/Application Support/Claude/claude_desktop_config.json")
  cfg = {}
  if os.path.exists(p):
      shutil.copy(p, p + ".bak")
      cfg = json.load(open(p))
  cfg.setdefault("mcpServers", {})["cadcraft"] = {"command": "/usr/local/bin/cadcraft-cli", "args": ["mcp"]}
  json.dump(cfg, open(p, "w"), indent=2)
  print("mcpServers now:", ", ".join(cfg["mcpServers"]))
  EOF
  ```

  Check the line it prints: `cadcraft` should be listed along with any servers I already had.

**6. Restart.** Tell me to quit the Claude app completely (Cmd+Q) and reopen it, then start a new chat and paste this prompt again. Tools from a server added during a chat do not show up in that chat.

**7. Verify.** Confirm the `cadcraft` server is connected and list its tools. Then run a smoke test: make a new drawing, draw a 4 x 2 rectangle, render it, and show me the image.

**8. Add the skill.** Check whether the `3fc-shop-drawings` skill is in my skills. If it is not, install it from https://github.com/3f-construction/skills (folder `skills/3fc-shop-drawings`) with `npx skills add 3f-construction/skills --skill 3fc-shop-drawings`, or download `3fc-shop-drawings.skill` directly from https://skills.3fconstruction.net/downloads/3fc-shop-drawings.skill for Claude Desktop / Claude.ai.

**9. Put the template in place.** Save `3FC-Shop-Drawing-Template.dwg` (from the skill's `assets/` folder, or directly at https://skills.3fconstruction.net/raw/3fc-shop-drawings/assets/3FC-Shop-Drawing-Template.dwg) to a folder named `3FC Standards` in my Documents, creating the folder if needed. Open it in CADCraft and render it. The 3F Construction title block should show with placeholder text.

**10. Report.** Finish with one line per step saying done, skipped or failed, and list anything I still have to do.

**If this is a Windows computer:** the Windows path has not been tested at 3FC. From the same official page download `cadcraft-<version>-windows-x64-portable.zip`, extract it to a permanent folder such as `C:\Tools\CADCraft`, and run `.\cadcraft-cli.exe --version` there in PowerShell. If `cadcraft-cli.exe` is not in the ZIP, stop and tell me. Otherwise use its full path as the command in step 5; the desktop config file is `%APPDATA%\Claude\claude_desktop_config.json`.
