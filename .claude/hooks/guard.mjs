#!/usr/bin/env node
// PreToolUse hook for Bash: keeps history intact, checks switched on and .env unread.
import { readFileSync } from 'node:fs';

// Matches the git subcommand itself, not the same word inside a commit message.
const git = (rest) =>
  new RegExp(String.raw`\bgit(\s+-[cC]\s+\S+|\s+--[\w-]+(=\S+)?)*\s+${rest}`);
const rules = [
  { pattern: git(String.raw`push\b`),
    message: 'The maintainer pushes. Commit and say that the branch is ready.' },
  { pattern: /\bgh\s+(pr\s+(create|merge|close)|repo\s+(create|edit|delete)|api\b)/,
    message: 'Pull requests and repository settings are for the maintainer.' },
  { pattern: /\b(npm|node)\s[^;&|\n]*([\s"'=]deploy|\bdeploy\.mjs)\b/,
    message: 'The maintainer deploys.' },
  { pattern: /\b(ssh|scp|sftp|rsync)\b/,
    message: 'The server and its keys are for the maintainer.' },
  { pattern: git(String.raw`reset\b[^;&|]*--hard`),
    message: 'reset --hard is off: commit or ask first.' },
  { pattern: git(String.raw`(rebase|stash|filter-branch)\b`),
    message: 'Rebase, stash and history rewrites are off.' },
  { pattern: git(String.raw`commit\b([^;&|]*\s--no-verify|(\s+-\w+)*\s+-n)(\s|$)`),
    message: 'Fix the failing check instead of skipping it.' },
  { pattern: git(String.raw`add\b[^;&|]*\s(-A|--all|\.)(\s|$)`),
    message: 'Stage by path: git add -- <paths>.' },
  { pattern: /(^|[\s"'=/])\.env(?!\.example)(\b|$)/,
    message: '.env stays unread. See .env.example for the names.' },
];

let command;
try {
  command = JSON.parse(readFileSync(0, 'utf8')).tool_input.command;
} catch {
  console.error('guard: unreadable hook input, blocking to be safe');
  process.exit(2);
}
const hit = rules.find(({ pattern }) => pattern.test(command));
if (hit) {
  console.error(hit.message);
  process.exit(2); // exit code 2 blocks the command and shows the message to the agent
}
