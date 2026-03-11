#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const GRANOLA_DIR = path.join(os.homedir(), 'Library', 'Application Support', 'Granola');
const SUPA_PATH = path.join(GRANOLA_DIR, 'supabase.json');
const API_BASE = 'https://api.granola.ai/v1';

// ── Data Loading ─────────────────────────────────────────────────────────────

function findCachePath() {
  // Auto-detect cache file — Granola changes versions (v4, v6, etc.)
  try {
    const files = fs.readdirSync(GRANOLA_DIR)
      .filter(f => /^cache-v\d+\.json$/.test(f))
      .sort((a, b) => {
        const vA = parseInt(a.match(/v(\d+)/)[1], 10);
        const vB = parseInt(b.match(/v(\d+)/)[1], 10);
        return vB - vA; // highest version first
      });
    if (files.length) return path.join(GRANOLA_DIR, files[0]);
  } catch {}
  // Fallback: try common versions
  for (const v of [6, 5, 4, 3]) {
    const p = path.join(GRANOLA_DIR, `cache-v${v}.json`);
    if (fs.existsSync(p)) return p;
  }
  console.error('Error: No Granola cache file found. Is the Granola app installed?');
  console.error(`Looked in: ${GRANOLA_DIR}`);
  process.exit(1);
}

function loadDocs() {
  const cachePath = findCachePath();
  const raw = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  const inner = typeof raw.cache === 'string' ? JSON.parse(raw.cache) : raw.cache;
  return inner.state.documents;
}

function getAccessToken() {
  const supa = JSON.parse(fs.readFileSync(SUPA_PATH, 'utf8'));
  const tokens = supa.workos_tokens;
  return (typeof tokens === 'string' ? JSON.parse(tokens) : tokens).access_token;
}

function getAttendeeNames(people) {
  if (!people || typeof people !== 'object') return [];
  const attendees = people.attendees;
  if (!Array.isArray(attendees)) return [];
  return attendees
    .map(a => {
      const fullName = a?.details?.person?.name?.fullName;
      return fullName || a?.email || null;
    })
    .filter(Boolean);
}

function getCalendarTimes(doc) {
  const evt = doc.google_calendar_event;
  if (!evt || typeof evt !== 'object') return { start: null, end: null };
  return {
    start: evt?.start?.dateTime || evt?.start?.date || null,
    end: evt?.end?.dateTime || evt?.end?.date || null,
  };
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
}

function toFilename(title, createdAt) {
  const date = createdAt ? createdAt.slice(0, 10) : 'unknown';
  const safe = (title || 'Untitled')
    .replace(/[/\\:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return `${date} - ${safe}.md`;
}

// ── API ──────────────────────────────────────────────────────────────────────

async function fetchTranscript(docId) {
  try {
    const res = await fetch(`${API_BASE}/get-document-transcript`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getAccessToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ document_id: docId })
    });
    if (res.ok) return await res.json();
    return null;
  } catch {
    return null;
  }
}

function transcriptToText(segments) {
  if (!segments || !segments.length) return '*(No transcript available)*';
  return segments.map(seg => {
    const time = seg.start_timestamp
      ? new Date(seg.start_timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '';
    const source = seg.source === 'microphone' ? 'You' : 'Speaker';
    return `[${time}] (${source}): ${seg.text}`;
  }).join('\n');
}

// ── Markdown Generation ─────────────────────────────────────────────────────

function docToMarkdown(doc, transcriptText) {
  const { start, end } = getCalendarTimes(doc);
  const attendees = getAttendeeNames(doc.people);
  const title = doc.title || 'Untitled';

  const frontmatter = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `date: ${doc.created_at || ''}`,
    `id: ${doc.id}`,
    `valid_meeting: ${doc.valid_meeting ?? true}`,
    start ? `start_time: ${start}` : null,
    end   ? `end_time: ${end}`     : null,
    attendees.length ? `attendees: [${attendees.map(a => JSON.stringify(a)).join(', ')}]` : null,
    '---',
  ].filter(l => l !== null).join('\n');

  const body = doc.notes_markdown
    ? doc.notes_markdown.trim()
    : `# ${title}\n\n**Date:** ${formatDate(doc.created_at)}\n\n*(No notes recorded)*`;

  let result = `${frontmatter}\n\n${body}\n`;
  if (transcriptText) {
    result += `\n---\n## Transcript\n${transcriptText}\n`;
  }
  return result;
}

// ── Commands ─────────────────────────────────────────────────────────────────

function listDocs(days) {
  const docs = loadDocs();
  const since = new Date(Date.now() - days * 86400000);
  const results = Object.values(docs)
    .filter(d => !d.deleted_at && d.title && new Date(d.created_at) >= since)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (!results.length) {
    console.log(`No meetings in the last ${days} days.`);
    return;
  }
  results.forEach(d => {
    const date = d.created_at ? d.created_at.slice(0, 10) : 'unknown';
    const attendees = getAttendeeNames(d.people);
    const who = attendees.length ? ` — ${attendees.slice(0, 3).join(', ')}` : '';
    console.log(`- ${date} **${d.title}** (${d.id})${who}`);
  });
}

async function showDoc(idPrefix, withTranscript) {
  const docs = loadDocs();
  const doc = Object.values(docs).find(d => d.id && d.id.startsWith(idPrefix));
  if (!doc) { console.error(`Meeting not found: ${idPrefix}`); process.exit(1); }

  let transcriptText = null;
  if (withTranscript) {
    process.stderr.write('Fetching transcript from API...\n');
    const segments = await fetchTranscript(doc.id);
    transcriptText = transcriptToText(segments);
  }
  console.log(docToMarkdown(doc, transcriptText));
}

function searchDocs(query) {
  const docs = loadDocs();
  const q = query.toLowerCase();
  const results = Object.values(docs)
    .filter(d => !d.deleted_at && (
      (d.title || '').toLowerCase().includes(q) ||
      (d.notes_markdown || '').toLowerCase().includes(q) ||
      (d.notes_plain || '').toLowerCase().includes(q) ||
      getAttendeeNames(d.people).some(n => n.toLowerCase().includes(q))
    ))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (!results.length) { console.log(`No results for: ${query}`); return; }
  results.forEach(d => {
    const date = d.created_at ? d.created_at.slice(0, 10) : 'unknown';
    console.log(`- ${date} **${d.title}** (${d.id})`);
  });
}

async function exportDoc(idPrefix, outputDir, withTranscript) {
  const docs = loadDocs();
  const doc = Object.values(docs).find(d => d.id && d.id.startsWith(idPrefix));
  if (!doc) { console.error(`Meeting not found: ${idPrefix}`); process.exit(1); }

  let transcriptText = null;
  if (withTranscript) {
    process.stderr.write('Fetching transcript from API...\n');
    const segments = await fetchTranscript(doc.id);
    transcriptText = transcriptToText(segments);
  }

  const dir = outputDir || process.cwd();
  fs.mkdirSync(dir, { recursive: true });
  const filename = toFilename(doc.title, doc.created_at);
  const filepath = path.join(dir, filename);
  fs.writeFileSync(filepath, docToMarkdown(doc, transcriptText));
  console.log(filepath);
}

async function dumpAll(days, outputPath) {
  const docs = loadDocs();
  const since = new Date(Date.now() - days * 86400000);
  const recent = Object.values(docs)
    .filter(d => d.title && !d.deleted_at && new Date(d.created_at) >= since)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (!recent.length) {
    console.log(`No meetings in the last ${days} days.`);
    return;
  }

  process.stderr.write(`Fetching transcripts for ${recent.length} meetings...\n`);

  const results = [];
  // Fetch in batches of 5 to avoid rate limits
  for (let i = 0; i < recent.length; i += 5) {
    const batch = recent.slice(i, i + 5);
    const batchResults = await Promise.all(batch.map(async (d) => {
      const transcript = await fetchTranscript(d.id);
      return {
        id: d.id,
        title: d.title,
        date: d.created_at,
        attendees: getAttendeeNames(d.people),
        calendarStart: d.google_calendar_event?.start?.dateTime,
        calendarEnd: d.google_calendar_event?.end?.dateTime,
        transcript: transcript || [],
      };
    }));
    results.push(...batchResults);
    process.stderr.write(`  Batch ${Math.floor(i / 5) + 1}/${Math.ceil(recent.length / 5)} complete\n`);
  }

  const outFile = outputPath || '/tmp/granola_meetings.json';
  fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
  console.log(`Saved ${results.length} meetings with transcripts to ${outFile}`);

  // Print summary
  results.forEach(r => {
    const segments = r.transcript.length;
    console.log(`  ${r.date?.slice(0, 10)} | ${r.title.slice(0, 50).padEnd(50)} | ${segments} segments`);
  });
}

// ── CLI Router ───────────────────────────────────────────────────────────────

const [,, cmd, ...args] = process.argv;

function getFlag(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : null;
}

switch (cmd) {
  case 'list': {
    const days = parseInt(getFlag('--days') || '7', 10);
    listDocs(days);
    break;
  }
  case 'show': {
    const idPrefix = args[0];
    if (!idPrefix) { console.error('Usage: granola show <id> [--transcript]'); process.exit(1); }
    showDoc(idPrefix, args.includes('--transcript')).catch(e => { console.error(e); process.exit(1); });
    break;
  }
  case 'search': {
    const query = args.filter(a => !a.startsWith('--')).join(' ');
    if (!query) { console.error('Usage: granola search <query>'); process.exit(1); }
    searchDocs(query);
    break;
  }
  case 'export': {
    const idPrefix = args[0];
    if (!idPrefix) { console.error('Usage: granola export <id> [--output DIR] [--transcript]'); process.exit(1); }
    const outputDir = getFlag('--output');
    exportDoc(idPrefix, outputDir, args.includes('--transcript')).catch(e => { console.error(e); process.exit(1); });
    break;
  }
  case 'dump': {
    const days = parseInt(getFlag('--days') || '14', 10);
    const output = getFlag('--output');
    dumpAll(days, output).catch(e => { console.error(e); process.exit(1); });
    break;
  }
  default:
    console.error('Commands:');
    console.error('  list [--days N]                       List meetings (default: 7 days)');
    console.error('  show <id> [--transcript]              Show meeting details + transcript');
    console.error('  search <query>                        Search by title/notes/attendee');
    console.error('  export <id> [--output DIR] [--transcript]  Export to markdown file');
    console.error('  dump [--days N] [--output FILE]       Dump all meetings with transcripts to JSON');
    process.exit(1);
}
