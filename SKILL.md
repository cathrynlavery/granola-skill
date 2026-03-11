---
name: Granola Meeting Notes
description: This skill should be used when the user asks about "meeting notes", "what did we discuss", "find meeting", "show meeting", "recent meetings", "meeting transcript", "export meeting", "search meetings", "who was in the meeting", "yesterday's meeting", "last week's calls", "project list from meetings", "action items", "what did I commit to", "meeting prep", "weekly digest", "summarize meetings", or mentions Granola, meeting summaries, or wants to access meeting history. Provides access to Granola meeting notes, transcripts, and summaries via local cache + API.
version: 0.3.0
---

# Granola Meeting Notes Skill

Access Granola meeting notes, transcripts, and summaries from Claude Code. Uses the local cache for metadata and the Granola API for full transcripts.

## Prerequisites

- Granola desktop app installed on macOS
- At least one meeting recorded in Granola

## ESM Fix

The CLI uses CommonJS. If you get ESM errors, copy first:

```bash
cp $HOME/.agents/granola-skill/bin/granola.js /tmp/granola.cjs
# Then use: node /tmp/granola.cjs <command>
```

## CLI Reference

**Location:** `$HOME/.agents/granola-skill/bin/granola.js`

| Command | Description |
|---------|-------------|
| `list [--days N]` | List meetings from last N days (default: 7) |
| `show <id> [--transcript]` | Show meeting details; `--transcript` fetches full transcript from API |
| `search <query>` | Search by title, notes, or attendee name |
| `export <id> [--output DIR] [--transcript]` | Export meeting to markdown file |
| `dump [--days N] [--output FILE]` | Bulk export all meetings + transcripts to JSON |

### Quick Examples

```bash
# What meetings happened this week?
node granola.js list --days 7

# Show yesterday's standup with full transcript
node granola.js show abc12345 --transcript

# Find all meetings with a specific person
node granola.js search "Sarah"

# Dump everything from last 2 weeks for analysis
node granola.js dump --days 14 --output /tmp/meetings.json
```

## Prompt Recipes

These are the patterns Claude Code should follow when the user asks meeting-related questions. Each recipe lists the steps to take.

---

### "What did we discuss in yesterday's meeting?"

1. `list --days 2` to find the meeting
2. `show <id> --transcript` to get full transcript
3. Summarize: key topics, decisions made, action items

---

### "Give me my action items from this week"

1. `dump --days 7` to get all meetings with transcripts
2. Read the JSON file
3. Scan all transcripts for commitments, assignments, and follow-ups — look for phrases like "I'll do", "can you", "let's", "by Friday", "action item", "follow up", "need to", "TODO"
4. Group by owner and present as a checklist with meeting source

---

### "Prep me for my meeting with [person]"

1. `search "[person name]"` to find past meetings
2. `show <id> --transcript` for the most recent 2-3 meetings with that person
3. Summarize:
   - Last time you met (date)
   - What was discussed
   - Open action items from last meeting
   - Unresolved topics to follow up on

---

### "Weekly digest" / "What happened this week?"

1. `dump --days 7` to get all meetings
2. Read the JSON and compile:
   - Total meetings count
   - List of meetings by day with attendees
   - Key decisions made across all meetings
   - All open action items grouped by person
   - Topics that came up in multiple meetings (recurring themes)

---

### "Compile a project list from my meetings"

1. `dump --days N` (user specifies timeframe, default 14)
2. Read the JSON — use an Agent subagent if the data is large
3. Produce a structured document:

```markdown
## Individual Meeting Summaries
For each: title, date, attendees, key points, decisions, action items

## Master Project List
For each project/initiative mentioned:
- **Project name**
- **Description** — what it is
- **Status** — current progress
- **Key people** — who's involved
- **Open action items** — what's next
- **Related meetings** — which meetings referenced it

## Open Action Items (by person)
All action items grouped by owner
```

4. Save to user's specified location (default: `~/Desktop/project-list.md`)

---

### "What decisions did we make about [topic]?"

1. `search "[topic]"` to find relevant meetings
2. `show <id> --transcript` for each match
3. Extract only the decision-related segments — look for: "let's go with", "we decided", "agreed", "the plan is", "we're going to"
4. Present chronologically with meeting date and context

---

### "Who said what about [topic]?"

1. `search "[topic]"` or `dump --days N` if topic is broad
2. Read transcripts and filter for segments mentioning the topic
3. Attribute quotes by speaker (`source: "microphone"` = the user, `source: "system"` = other speakers)
4. Present as attributed quotes with timestamps and meeting context

---

### "Compare what was said in meeting A vs meeting B"

1. `show <id-A> --transcript` and `show <id-B> --transcript`
2. Summarize each meeting independently
3. Highlight: what changed between meetings, new decisions, shifted priorities, contradictions

---

### "Export my meetings for [person/project] to share"

1. `search "[query]"` to find relevant meetings
2. `export <id> --output ~/Desktop/meeting-exports --transcript` for each
3. Report which files were exported and where

---

## Architecture

- **Metadata** (titles, attendees, dates): Local Granola cache at `~/Library/Application Support/Granola/cache-v6.json`
- **Transcripts**: Granola API at `https://api.granola.ai/v1/get-document-transcript` (POST with `{ document_id }`)
- **Auth**: WorkOS access token from `~/Library/Application Support/Granola/supabase.json`
- **Transcript format**: Array of segments, each with `text`, `source` ("microphone" = user, "system" = other speakers), `start_timestamp`, `end_timestamp`
- Transcripts are speech-to-text — names and technical terms may be misspelled

## Troubleshooting

| Problem | Fix |
|---------|-----|
| ESM/import errors | Copy CLI to `/tmp/granola.cjs` and run from there |
| "Transcript not available" | Ensure Granola app is running; re-open to refresh auth token |
| API returns 401 | Auth token expired — re-open Granola desktop app to refresh |
| Empty transcript array | Meeting may not have been recorded, or recording was too short |
| Missing attendees | Attendee data comes from Google Calendar — check calendar event |
