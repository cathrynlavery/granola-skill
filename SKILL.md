---
name: granola-meeting-notes
description: Use when the user asks about meeting notes, transcripts, action items, project lists from meetings, meeting prep, weekly digests, or mentions Granola. Also use when asked "what did we discuss", "who was in the meeting", "what did I commit to", or wants to search/export meeting history.
---

# Granola Meeting Notes

Access Granola meeting notes, transcripts, and summaries from Claude Code. Uses the local cache for metadata and the Granola API for full transcripts.

## Prerequisites

- Granola desktop app installed and logged in on macOS
- Node.js 18+

## ESM Fix

If you get ESM/import errors, copy the CLI first:

```bash
cp $HOME/.agents/granola-skill/bin/granola.js /tmp/granola.cjs
```

Then use `node /tmp/granola.cjs <command>` for all commands below.

## CLI Reference

**Location:** `$HOME/.agents/granola-skill/bin/granola.js`

| Command | Description |
|---------|-------------|
| `list [--days N]` | List meetings from last N days (default: 7) |
| `show <id> [--transcript]` | Show meeting details; `--transcript` fetches full transcript from API |
| `search <query>` | Search by title, notes, or attendee name |
| `export <id> [--output DIR] [--transcript]` | Export meeting to markdown file |
| `dump [--days N] [--output FILE]` | Bulk export all meetings + transcripts to JSON |

Partial IDs work (first 8 characters).

### Examples

```bash
node /tmp/granola.cjs list --days 7
node /tmp/granola.cjs show abc12345 --transcript
node /tmp/granola.cjs search "Sarah"
node /tmp/granola.cjs dump --days 14 --output /tmp/meetings.json
```

## Prompt Recipes

Step-by-step patterns for common requests.

### "What did we discuss yesterday?"

1. `list --days 2` to find the meeting
2. `show <id> --transcript` to get full transcript
3. Summarize: key topics, decisions made, action items

### "Give me my action items from this week"

1. `dump --days 7` to get all meetings with transcripts
2. Read the JSON file
3. Scan all transcripts for commitments — look for: "I'll do", "can you", "let's", "by Friday", "action item", "follow up", "need to"
4. Group by owner and present as a checklist with meeting source

### "Prep me for my meeting with [person]"

1. `search "[person name]"` to find past meetings
2. `show <id> --transcript` for the most recent 2-3 meetings with that person
3. Summarize: last meeting date, what was discussed, open action items, unresolved topics

### "Weekly digest"

1. `dump --days 7` to get all meetings
2. Read the JSON and compile: meetings by day, key decisions, action items by person, recurring themes

### "Compile a project list from my meetings"

1. `dump --days N` (user specifies timeframe, default 14)
2. Read the JSON — use an Agent subagent if data is large
3. Produce structured markdown:
   - Individual meeting summaries (title, date, attendees, key points, decisions, action items)
   - Master project list (project name, description, status, key people, open items, related meetings)
   - Open action items grouped by person
4. Save to user's specified location (default: `~/Desktop/project-list.md`)

### "What decisions did we make about [topic]?"

1. `search "[topic]"` to find relevant meetings
2. `show <id> --transcript` for each match
3. Extract decision segments — look for: "let's go with", "we decided", "agreed", "the plan is"
4. Present chronologically with meeting date and context

### "Who said what about [topic]?"

1. `search "[topic]"` or `dump --days N` if topic is broad
2. Read transcripts and filter for segments mentioning the topic
3. Attribute by speaker: `source: "microphone"` = the user, `source: "system"` = other speakers
4. Present as attributed quotes with timestamps

### "Compare meeting A vs meeting B"

1. `show <id-A> --transcript` and `show <id-B> --transcript`
2. Summarize each independently
3. Highlight: what changed, new decisions, shifted priorities, contradictions

### "Export meetings for [person/project]"

1. `search "[query]"` to find relevant meetings
2. `export <id> --output ~/Desktop/meeting-exports --transcript` for each
3. Report which files were exported and where

## Architecture

| Component | Source |
|-----------|--------|
| Metadata (titles, attendees, dates) | Local cache: `~/Library/Application Support/Granola/cache-v*.json` (auto-detected) |
| Transcripts | API: `POST https://api.granola.ai/v1/get-document-transcript` with `{ document_id }` |
| Auth | WorkOS token: `~/Library/Application Support/Granola/supabase.json` |

Transcript segments have `text`, `source` ("microphone" = user, "system" = others), `start_timestamp`, `end_timestamp`. Transcripts are speech-to-text — names and technical terms may be misspelled.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| ESM/import errors | `cp` CLI to `/tmp/granola.cjs` and run from there |
| API returns 401 | Auth token expired — re-open Granola desktop app to refresh |
| Empty transcript array | Meeting wasn't recorded or was too short |
| Missing attendees | Attendee data comes from Google Calendar — check calendar event |
