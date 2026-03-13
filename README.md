# Granola Meeting Notes — Claude Code Skill

Turn your [Granola](https://www.granola.ai?via=cathryn-lavery) meeting recordings into actionable project lists, action items, and meeting prep — all from your terminal via [Claude Code](https://docs.anthropic.com/en/docs/claude-code).

## What it does

Ask Claude Code things like:

- *"What did we discuss yesterday?"*
- *"Give me my action items from this week"*
- *"Prep me for my meeting with Sarah"*
- *"Compile a project list from the last 2 weeks of meetings"*
- *"What decisions did we make about the redesign?"*

Claude Code reads your Granola meeting data (metadata from local cache, full transcripts from the API) and gives you structured, actionable summaries.

## Install

### 1. Copy the CLI

```bash
mkdir -p ~/.agents/granola-skill/bin
curl -o ~/.agents/granola-skill/bin/granola.js \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/bin/granola.js
```

### 2. Copy the Skill

```bash
mkdir -p ~/.claude/skills/granola
curl -o ~/.claude/skills/granola/SKILL.md \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/SKILL.md
```

### 3. That's it

No API keys needed — the skill uses your existing Granola desktop app's auth token automatically.

## Requirements

- macOS
- [Granola](https://www.granola.ai?via=cathryn-lavery) desktop app installed and logged in
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) CLI
- Node.js 18+

## CLI Commands

You can also use the CLI directly:

```bash
# List recent meetings
node ~/.agents/granola-skill/bin/granola.js list --days 7

# Show a meeting with full transcript
node ~/.agents/granola-skill/bin/granola.js show <meeting-id> --transcript

# Search meetings by title, notes, or person
node ~/.agents/granola-skill/bin/granola.js search "quarterly review"

# Export a meeting to markdown
node ~/.agents/granola-skill/bin/granola.js export <meeting-id> --output ./meetings --transcript

# Bulk dump all meetings + transcripts to JSON (for analysis)
node ~/.agents/granola-skill/bin/granola.js dump --days 14 --output meetings.json
```

## How it works

1. **Meeting metadata** (titles, dates, attendees) comes from Granola's local cache file
2. **Full transcripts** are fetched from the Granola API using your existing auth token
3. **Claude Code** reads the skill file to know how to use the CLI, then analyzes the meeting data to answer your questions

The key insight: Granola's local cache stores meeting metadata but not transcript content. This skill bridges that gap by calling the Granola API directly to fetch transcripts on demand.

## Example: Weekly Project List

```
You: compile a project list from my last 2 weeks of meetings

Claude Code:
1. Runs `dump --days 14` → fetches all meetings + transcripts
2. Reads and analyzes every transcript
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

## Troubleshooting

| Problem | Fix |
|---------|-----|
| ESM/import errors | `cp ~/.agents/granola-skill/bin/granola.js /tmp/granola.cjs` and use that path |
| API returns 401 | Re-open Granola desktop app to refresh the auth token |
| Empty transcripts | Meeting wasn't recorded, or was too short for transcription |

## License

MIT
