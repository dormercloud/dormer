# dormer-cli

**Let agents work. Keep control.**

A persistent cloud desktop for your AI agents. Dormer gives an agent a Linux desktop of its own (browser, terminal, disk) behind one MCP address. You watch it live and take over when a step needs a person.

```sh
npx dormer-cli
```

Run it with no arguments to pick a client from a list. Dormer shows which clients are installed and which are already connected.

## Commands

| Command                                | What it does                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npx dormer-cli`                     | Pick a client with the arrow keys and connect it                                                             |
| `npx dormer-cli connect <client>`    | Adds Dormer to that client (runs its own `mcp add`, or writes its config file). Add `--dry-run` to preview |
| `npx dormer-cli disconnect <client>` | Removes it again                                                                                             |
| `npx dormer-cli doctor`              | Checks the service and shows every client: installed, connected, or not found                                |
| `npx dormer-cli config <client>`     | Prints the config only and changes nothing                                                                   |
| `npx dormer-cli url`                 | Prints the MCP address                                                                                       |
| `npx dormer-cli status`              | Checks that the service answers                                                                              |
| `npx dormer-cli open`                | Opens your desktop in the browser                                                                            |
| `npx dormer-cli clients`             | Lists supported clients                                                                                      |

Clients: `claude-code`, `codex`, `gemini`, `grok`, `cursor`, `copilot`, `windsurf`, `claude-desktop`, `chatgpt`.

Sign-in is OAuth in your client. No API key goes in a file. When a JSON config already exists, the old file is kept as `.bak`.

MCP address: `https://dormer.cloud/mcp`. Set `DORMER_URL` to point at another deployment.

- Site: https://dormer.cloud
- GitHub: https://github.com/dormercloud/dormer
- X: https://x.com/dormerxyz
