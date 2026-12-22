#!/usr/bin/env node
"use strict";

/*
 * InstaSecure v3.0
 * Offline-only wordlist tools and a local login simulator.
 * This application does not connect to Instagram or any remote login service.
 */

const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const crypto = require("node:crypto");

const C = {
  reset: "\x1b[0m", red: "\x1b[31m", green: "\x1b[32m",
  cyan: "\x1b[36m", yellow: "\x1b[33m", bold: "\x1b[1m",
  gray: "\x1b[90m"
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(resolve => rl.question(q, resolve));

function banner() {
  console.clear();
  console.log(C.cyan + C.bold);
  console.log("  ██╗███╗   ██╗███████╗████████╗ █████╗ ");
  console.log("  ██║████╗  ██║╔════██║╚══██╔══╝██╔══██╗");
  console.log("  ██║██╔██╗ ██║███████║   ██║   ███████║");
  console.log("  ██║██║╚██╗██║╚════██║   ██║   ██╔══██║");
  console.log("  ██║██║ ╚████║███████║   ██║   ██║  ██║");
  console.log("  ╚═╝╚═╝  ╚═══╝╚══════╝   ╚═╝   ╚═╝  ╚═╝");
  console.log(C.reset);
  console.log(C.green + "                 InstaSecure v3.0" + C.reset);
  console.log("          OFFLINE WORDLIST & SECURITY LAB");
  console.log(C.gray + "      No Instagram connection or remote login attempts" + C.reset);
  console.log("------------------------------------------------------");
}

function readWordlist(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) throw new Error(`File not found: ${resolved}`);
  if (!fs.statSync(resolved).isFile()) throw new Error("The supplied path is not a file.");

  const raw = fs.readFileSync(resolved, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/);
  const entries = lines.map(s => s.trim()).filter(Boolean);
  const unique = [...new Set(entries)];
  return {
    path: resolved,
    entries,
    unique,
    totalLines: lines.length,
    blankLines: lines.length - entries.length,
    duplicates: entries.length - unique.length
  };
}

function printStats(list) {
  console.log("\\n" + C.bold + "WORDLIST SUMMARY" + C.reset);
  console.log(`File:           ${list.path}`);
  console.log(`Non-empty rows: ${list.entries.length.toLocaleString()}`);
  console.log(`Unique entries: ${list.unique.length.toLocaleString()}`);
  console.log(`Duplicates:     ${list.duplicates.toLocaleString()}`);
  console.log(`Blank rows:     ${list.blankLines.toLocaleString()}`);
}

async function loadList(current) {
  const p = (await ask("Path to your .txt wordlist: ")).trim().replace(/^["']|["']$/g, "");
  if (!p) {
    console.log(C.yellow + "No path entered." + C.reset);
    return current;
  }
  try {
    const list = readWordlist(p);
    printStats(list);
    console.log(C.green + "\\nWordlist loaded successfully." + C.reset);
    return list;
  } catch (e) {
    console.log(C.red + e.message + C.reset);
    return current;
  }
}

async function searchKnownPassword(list) {
  if (!list) {
    console.log(C.yellow + "Load a wordlist first." + C.reset);
    return;
  }
  const value = await ask("Enter the password you already know (input will be visible): ");
  const exactIndex = list.entries.indexOf(value);
  if (exactIndex >= 0) {
    console.log(C.green + `FOUND: exact match on line ${exactIndex + 1}.` + C.reset);
  } else {
    console.log(C.yellow + "No exact match found in this wordlist." + C.reset);
  }
  console.log(C.gray + "The entered value is used only for this local comparison and is not saved." + C.reset);
}

async function saveUnique(list) {
  if (!list) {
    console.log(C.yellow + "Load a wordlist first." + C.reset);
    return;
  }
  const output = (await ask("Output file [wordlist-unique.txt]: ")).trim() || "wordlist-unique.txt";
  const target = path.resolve(output);
  if (target === list.path) {
    console.log(C.red + "Choose a different output path; the source will not be overwritten." + C.reset);
    return;
  }
  fs.writeFileSync(target, list.unique.join("\\n") + "\\n", { encoding: "utf8", flag: "wx" });
  console.log(C.green + `Saved ${list.unique.length} unique entries to ${target}` + C.reset);
}

async function localLab(list) {
  if (!list) {
    console.log(C.yellow + "Load a wordlist first." + C.reset);
    return;
  }
  console.log("\\n" + C.bold + "LOCAL LOGIN SIMULATOR" + C.reset);
  console.log("This creates a temporary demo account in memory. It does not contact Instagram.");
  const demoPassword = await ask("Set a temporary demo password: ");
  if (!demoPassword) {
    console.log(C.yellow + "A non-empty demo password is required." + C.reset);
    return;
  }

  // Compare candidates only to the in-memory password created above.
  // No network requests, external targets, or real account credentials.
  const candidates = list.unique;
  const start = Date.now();
  let foundAt = -1;
  let checked = 0;
  for (const candidate of candidates) {
    checked++;
    if (candidate === demoPassword) {
      foundAt = checked;
      break;
    }
    if (checked % 10000 === 0) {
      const pct = ((checked / candidates.length) * 100).toFixed(1);
      process.stdout.write(`\\rChecked ${checked.toLocaleString()} / ${candidates.length.toLocaleString()} (${pct}%)`);
    }
  }
  const elapsed = Math.max(1, Date.now() - start);
  process.stdout.write("\\r" + " ".repeat(78) + "\\r");
  console.log(`Candidates checked: ${checked.toLocaleString()}`);
  console.log(`Elapsed: ${(elapsed / 1000).toFixed(3)} seconds`);
  console.log(`Rate: ${Math.round(checked / (elapsed / 1000)).toLocaleString()} candidates/second`);
  if (foundAt !== -1) {
    console.log(C.green + `MATCH in local simulator at unique candidate #${foundAt}.` + C.reset);
  } else {
    console.log(C.yellow + "No match in the loaded wordlist." + C.reset);
  }
}

function passwordAudit() {
  return ask("Password to audit (input visible): ").then(password => {
    const checks = [
      [password.length >= 12, "At least 12 characters"],
      [/[a-z]/.test(password), "Lowercase letter"],
      [/[A-Z]/.test(password), "Uppercase letter"],
      [/[0-9]/.test(password), "Number"],
      [/[^A-Za-z0-9]/.test(password), "Special character"],
      [!/(.)\\1{3,}/.test(password), "No four repeated characters"],
      [!/(12345|qwerty|abcdef|password)/i.test(password), "No common pattern"]
    ];
    console.log("\\nPASSWORD AUDIT");
    for (const [ok, label] of checks) {
      console.log((ok ? C.green + "[PASS] " : C.red + "[FAIL] ") + label + C.reset);
    }
    console.log(C.gray + "This is a simple heuristic, not a guarantee of password security." + C.reset);
  });
}

function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
  const bytes = crypto.randomBytes(24);
  let result = "";
  for (const b of bytes) result += alphabet[b % alphabet.length];
  console.log("\\nGenerated password (save it in a password manager):");
  console.log(C.green + result + C.reset);
}

function securityChecklist() {
  const items = [
    "Enable two-factor authentication.",
    "Use a unique password for each service.",
    "Review active sessions and sign out unknown devices.",
    "Remove unfamiliar connected apps.",
    "Verify recovery email and phone details.",
    "Never share one-time verification codes.",
    "Use the platform's official security notifications."
  ];
  console.log("\\nACCOUNT SECURITY CHECKLIST");
  items.forEach((item, i) => console.log(`${i + 1}. ${item}`));
}

async function main() {
  let list = null;
  while (true) {
    banner();
    console.log(" [1] Load / change .txt wordlist");
    console.log(" [2] Show wordlist statistics");
    console.log(" [3] Search for a password you already know");
    console.log(" [4] Remove duplicates and save a clean copy");
    console.log(" [5] Run local login simulation");
    console.log(" [6] Password strength audit");
    console.log(" [7] Generate secure random password");
    console.log(" [8] Account security checklist");
    console.log(" [9] Exit");
    if (list) console.log(C.gray + `\\nLoaded: ${list.unique.length.toLocaleString()} unique entries` + C.reset);

    const choice = (await ask("\\nSelect option: ")).trim();
    if (choice === "1") list = await loadList(list);
    else if (choice === "2") list ? printStats(list) : console.log("Load a wordlist first.");
    else if (choice === "3") await searchKnownPassword(list);
    else if (choice === "4") await saveUnique(list);
    else if (choice === "5") await localLab(list);
    else if (choice === "6") await passwordAudit();
    else if (choice === "7") generatePassword();
    else if (choice === "8") securityChecklist();
    else if (choice === "9") break;
    else console.log(C.red + "Invalid selection." + C.reset);

    if (choice !== "9") await ask("\\nPress Enter to return to menu...");
  }
  rl.close();
  console.log("InstaSecure closed.");
}

main().catch(err => {
  console.error(C.red + "Error: " + err.message + C.reset);
  rl.close();
  process.exitCode = 1;
});
