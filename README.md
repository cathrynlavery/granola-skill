# Granola Meeting Notes — Claude Code Skill

Turn your [Granola](https://www.granola.ai?via=cathryn-lavery) meeting recordings into actionable project lists, action items, and meeting prep — all from your terminal via [Claude Code](https://docs.anthropic.com/en/docs/claude-code).

## What it does

Ask Claude Code things like:

- *"What did we discuss yesterday?"*
- *"Give me my action items from this week"*
- *"Prep me for my meeting with Sarah"*
- *"Compile a project list from the last 2 weeks of meetings"*
- *"What decisions did we make about the redesign?"*
- *"Who said what about the budget?"*
- *"Weekly digest"*

Claude Code uses Granola's official MCP server to access your meeting data — titles, attendees, transcripts, and notes — then gives you structured, actionable summaries.

## Install

### Option A: MCP Server (Recommended)

Granola now has an official MCP server. One command:

```bash
claude mcp add granola --transport http https://mcp.granola.ai/mcp
```

You'll be prompted to authenticate via Granola on first use. That's it — no CLI or local files needed.

### Option B: Full Install (MCP + CLI Fallback)

If you also want the CLI as a fallback (e.g., for bulk exports or offline use):

**1. Add the MCP server**

```bash
claude mcp add granola --transport http https://mcp.granola.ai/mcp
```

**2. Copy the skill + CLI**

```bash
curl -sL https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/install.sh | bash
```

Or manually:

```bash
mkdir -p ~/.claude/skills/granola/bin
curl -o ~/.claude/skills/granola/SKILL.md \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/SKILL.md
curl -o ~/.claude/skills/granola/bin/granola.js \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/bin/granola.js
```

## Requirements

- [Granola](https://www.granola.ai?via=cathryn-lavery) account with meetings recorded
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) CLI
- **For MCP only:** Nothing else — works on any OS
- **For CLI fallback:** macOS, Granola desktop app installed and logged in, Node.js 18+

## How it works

### MCP (Primary)

Claude Code calls Granola's MCP tools directly:

| Tool | What it does |
|------|-------------|
| `list_meetings` | List recent meetings with title, date, attendees |
| `get_meetings` | Search meetings by content |
| `get_meeting_transcript` | Fetch full raw transcript |
| `query_granola_meetings` | Natural language search across all meetings |

### CLI (Fallback)

If the MCP server is disconnected, the skill falls back to a local Node.js CLI:

```bash
# List recent meetings
node ./bin/granola.js list --days 7

# Show a meeting with full transcript
node ./bin/granola.js show <meeting-id> --transcript

# Search meetings by title, notes, or person
node ./bin/granola.js search "quarterly review"

# Export a meeting to markdown
node ./bin/granola.js export <meeting-id> --output ./meetings --transcript

# Bulk dump all meetings + transcripts to JSON
node ./bin/granola.js dump --days 14 --output meetings.json
```

The CLI reads meeting metadata from Granola's local cache and fetches transcripts from the Granola API using your existing auth token.

## Example: Weekly Project List

```
You: compile a project list from my last 2 weeks of meetings

Claude Code:
1. Calls list_meetings(days=14) → gets all meetings
2. Fetches transcripts for each meeting
3. Produces a structured markdown file with:
   - Individual meeting summaries
   - Master project list (grouped across meetings)
   - Open action items by person
```

## Prompt Ideas

| Prompt | What you get |
|--------|-------------|
| "What did we discuss yesterday?" | Meeting summary with key points and action items |
| "Give me my action items from this week" | Checklist of commitments from all meetings |
| "Prep me for my call with [name]" | Context from past meetings: what was discussed, open items |
| "Weekly digest" | All meetings summarized, decisions made, action items |
| "What decisions did we make about [topic]?" | Decision timeline across meetings |
| "Project list from last 2 weeks" | Full project tracker with status, owners, and next steps |
| "Compare Monday's standup to today's" | What changed, new decisions, shifted priorities |
| "Who said what about [topic]?" | Attributed quotes with timestamps |

## Troubleshooting

| Problem | Fix |
|---------|-----|
| MCP tools not showing | Run `claude mcp list` — re-add if not connected |
| MCP auth expired | `claude mcp remove granola && claude mcp add granola --transport http https://mcp.granola.ai/mcp` |
| ESM/import errors (CLI) | `cp ./bin/granola.js /tmp/granola.cjs` and use that path |
| API returns 401 | Re-open Granola desktop app to refresh the auth token |
| Empty transcripts | Meeting wasn't recorded, or was too short for transcription |

## License

MIT
