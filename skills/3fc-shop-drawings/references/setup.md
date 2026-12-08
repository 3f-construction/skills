# Setting up CADCraft for Claude

One-time setup per computer. Three things have to be in place: the CADCraft command-line tool, an MCP server entry named `cadcraft` that points at it, and the 3FC template.

What Claude can do here depends on where it runs:

- **Claude Code in a terminal on the computer:** it can run every command below itself.
- **A chat in the Claude app:** it has no shell on the computer and cannot open the folder that holds Claude's own config file. Give the person one step at a time and work from what they paste back.

Do not guess paths or versions. If a check fails, stop and say which one.

## Contents

1. Already set up?
2. macOS
3. Windows
4. Add the MCP server
5. Verify
6. Template
7. Troubleshooting

## 1. Already set up?

If the CADCraft tools are in this session (`open`, `execute`, `render`, `inspect_drawing`, `query_entities`), skip to section 5. Where a device-info tool is available, it lists the local MCP servers and their state; `cadcraft` should be there.

## 2. macOS

This is the setup the skill was built and tested on.

**Download** from the official page only: https://getartcraft.com/apps/cadcraft (source and releases: https://github.com/storytold/cadcraft/releases/latest). Two files from the latest release:

- `cadcraft-<version>-macos-universal.dmg`: the app. Open it and drag CADCraft to Applications. People use it to open and edit the DWGs.
- `cadcraft-cli-<version>-macos-universal.zip`: the command-line tool. This is what Claude talks to; the app does not need to be running.

**Install the command-line tool** to `/usr/local/bin`:

```bash
cd ~/Downloads
unzip -o cadcraft-cli-*-macos-universal.zip -d cadcraft-cli-unzipped
sudo mkdir -p /usr/local/bin
sudo install -m 755 "$(find cadcraft-cli-unzipped -type f -name cadcraft-cli | head -1)" /usr/local/bin/cadcraft-cli
which cadcraft-cli && cadcraft-cli --version
```

`which` must print `/usr/local/bin/cadcraft-cli`. If macOS refuses to run it because the developer cannot be verified, allow it under System Settings, Privacy & Security, then run the last line again.

## 3. Windows

Not tested by 3FC yet; treat the details as unconfirmed. The official page offers an installer, `cadcraft-<version>-windows-x64.msi`, and a portable build, `cadcraft-<version>-windows-x64-portable.zip`. CADCraft's own guide says `cadcraft-cli.exe` ships inside the portable ZIP and is not a separate download. Extract the ZIP to a permanent folder (for example `C:\Tools\CADCraft`), run `.\cadcraft-cli.exe --version` there in PowerShell, and use that file's full path as the command in section 4. If `cadcraft-cli.exe` is not in the ZIP, stop and report it; do not substitute another program.

## 4. Add the MCP server

Name `cadcraft`, transport stdio, command = the full path to the command-line tool, args = `["mcp"]`, nothing else. Use the full path because the Claude app does not start servers with the shell's PATH.

**Claude Code:**

```bash
claude mcp add cadcraft --transport stdio --scope user -- /usr/local/bin/cadcraft-cli mcp
```

**Claude desktop app:** the entry goes under `mcpServers` in `claude_desktop_config.json`, next to any servers already there:

```json
"cadcraft": { "command": "/usr/local/bin/cadcraft-cli", "args": ["mcp"] }
```

On macOS this Terminal command makes the edit, keeps the existing servers and backs the file up first:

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

The last line it prints should list `cadcraft` with the servers that were already there. On Windows the file is `%APPDATA%\Claude\claude_desktop_config.json`; the app's developer settings have an Edit Config button that opens it.

**Restart.** Quit the Claude app completely (Cmd+Q on a Mac) and reopen it; the config is read only at launch. Then start a new chat: tools from a server added during a chat do not appear in that chat.

## 5. Verify

1. Confirm the `cadcraft` server is connected and list its tools. Expect at least `open`, `execute`, `render`, `inspect_drawing`, `query_entities`, `command_line`.
2. Smoke test: `new_drawing`, then `execute {command: "rectang", params: {p1: [0,0], p2: [4,2]}}`, then `render`. Show the person the image.

## 6. Template

Put `3FC-Shop-Drawing-Template.dwg` (this skill's `assets/` folder, and the 3FC skills repo) in a folder named `3FC Standards` in the person's Documents. It is the start file for hand drafting and for sketches drawn without a script; scripted sets carry their own title block and do not need it.

Open it in CADCraft and render it: the 3FC title block should show with placeholder text (`PROJECT NAME`, `DRAWING TITLE`) and the layout `SD-1` should be listed.

## 7. Troubleshooting

- **Server missing after restart.** Check the config file is valid JSON (a missing comma is the usual cause), that the command path exists, and that the app was fully quit, not just closed.
- **Server listed but failed.** Run `/usr/local/bin/cadcraft-cli --version` in a terminal. If that fails, the tool is not installed or is blocked by macOS.
- **Local MCP servers turned off.** On a company account an administrator can disable local servers. The account owner has to allow them.
- **Claude cannot find a drawing.** CADCraft opens files by their full path on the computer. In a chat, the folder also has to be connected to the chat before Claude can copy files in or out of it.
- **Text looks like a stroke font.** Arial is missing or the text style points at a font file name. The standard styles use the font names `Arial` and `Arial Bold`.
