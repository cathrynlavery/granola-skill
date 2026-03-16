#!/bin/bash
# Granola Meeting Notes — Claude Code Skill Installer
# Usage: curl -sL https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/install.sh | bash

set -e

SKILL_DIR="$HOME/.claude/skills/granola"
REPO_BASE="https://raw.githubusercontent.com/cathrynlavery/granola-skill/main"

echo "Installing Granola Meeting Notes skill for Claude Code..."

# Create skill directory with CLI subdirectory
mkdir -p "$SKILL_DIR/bin"

# Download Skill definition
curl -sL -o "$SKILL_DIR/SKILL.md" "$REPO_BASE/SKILL.md"

# Download CLI (fallback)
curl -sL -o "$SKILL_DIR/bin/granola.js" "$REPO_BASE/bin/granola.js"

# Add Granola MCP server (primary data source)
if command -v claude &> /dev/null; then
  echo "Adding Granola MCP server..."
  claude mcp add granola --transport http https://mcp.granola.ai/mcp 2>/dev/null || true
  echo "MCP server added. You'll authenticate on first use."
else
  echo "Note: Claude Code CLI not found. Add the MCP server manually:"
  echo '  claude mcp add granola --transport http https://mcp.granola.ai/mcp'
fi

# Test CLI fallback works
if command -v node &> /dev/null; then
  if node "$SKILL_DIR/bin/granola.js" list --days 1 > /dev/null 2>&1; then
    echo "Verified: CLI fallback working (Granola cache found)."
  else
    echo "Note: CLI fallback could not read Granola cache. This is fine if you're using MCP only."
  fi
fi

echo ""
echo "Installed! Open Claude Code and try:"
echo '  "What did we discuss yesterday?"'
echo '  "Give me my action items from this week"'
echo '  "Compile a project list from my last 2 weeks of meetings"'
