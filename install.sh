#!/bin/bash
# Granola Meeting Notes — Claude Code Skill Installer
# Usage: curl -sL https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/install.sh | bash

set -e

echo "Installing Granola Meeting Notes skill for Claude Code..."

# Create directories
mkdir -p ~/.agents/granola-skill/bin
mkdir -p ~/.claude/skills/granola

# Download CLI
curl -sL -o ~/.agents/granola-skill/bin/granola.js \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/bin/granola.js

# Download Skill definition
curl -sL -o ~/.claude/skills/granola/SKILL.md \
  https://raw.githubusercontent.com/cathrynlavery/granola-skill/main/SKILL.md

echo ""
echo "Installed! You can now ask Claude Code:"
echo '  "What did we discuss yesterday?"'
echo '  "Give me my action items from this week"'
echo '  "Compile a project list from my last 2 weeks of meetings"'
echo ""
echo "Requires: Granola desktop app installed and logged in on macOS"
