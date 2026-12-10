"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Terminal as TerminalIcon,
  Shield,
  CheckCircle2,
  Copy,
  RotateCcw,
  Maximize2,
  Minimize2,
  BookOpen,
  Award,
  Flame,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Sparkles,
  Folder,
  FileText,
  Scale,
  Check,
  Cpu,
  Layers,
  Search,
  GraduationCap,
  Lightbulb,
  ArrowRight,
  UserCheck,
  FolderTree,
  FolderPlus,
  FileSearch,
  Hash,
  Database,
  HardDrive,
  ShieldCheck,
  Download,
  Trash2,
  Type
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  INITIAL_VFS,
  formatPromptPath,
  executePlaygroundCommand
} from "@/lib/virtualForensicFs";

import {
  DEFAULT_FORENSIC_CASES,
  fetchForensicCases,
  subscribeToForensicCases,
  parseCaseTerminalSpec
} from "@/lib/forensicCasesService";
import {
  saveForensicCaseSolve,
  recordWrongCaseAttempt,
  fetchStudentCaseSubmissions,
  subscribeToForensicCaseSubmissions
} from "@/lib/forensicCaseSubmissionsService";

// Exported for backward-compatibility with other modules
export const FORENSIC_CASES = DEFAULT_FORENSIC_CASES;

// Helper to render professional icon for guided levels
export const getCadetLevelIcon = (levelId, className = "h-3.5 w-3.5") => {
  switch (Number(levelId)) {
    case 1:
      return <UserCheck className={className} />;
    case 2:
      return <Search className={className} />;
    case 3:
      return <FolderTree className={className} />;
    case 4:
      return <FileText className={className} />;
    case 5:
      return <FolderPlus className={className} />;
    case 6:
      return <FileSearch className={className} />;
    case 7:
      return <Hash className={className} />;
    case 8:
      return <GraduationCap className={className} />;
    default:
      return <TerminalIcon className={className} />;
  }
};

// Helper to render icon for evidence files
export const getEvidenceFileIcon = (fileName = "", className = "h-3.5 w-3.5") => {
  if (fileName.endsWith(".txt") || fileName.endsWith(".md") || fileName.endsWith(".log") || fileName.endsWith(".conf")) {
    return <FileText className={`${className} text-rose-500`} />;
  }
  if (fileName.endsWith(".dd") || fileName.endsWith(".dat")) {
    return <HardDrive className={`${className} text-blue-500`} />;
  }
  if (fileName.endsWith(".raw")) {
    return <Cpu className={`${className} text-purple-500`} />;
  }
  if (fileName.endsWith(".pcap")) {
    return <Layers className={`${className} text-emerald-500`} />;
  }
  if (fileName.endsWith(".sql") || fileName.endsWith(".sqlite")) {
    return <Database className={`${className} text-amber-500`} />;
  }
  if (fileName.endsWith(".sha256")) {
    return <Hash className={`${className} text-[#002D62]`} />;
  }
  return <Folder className={`${className} text-slate-500`} />;
};

// Curated 5 Core Evidence Files (all verified present in INITIAL_VFS)
export const CORE_EVIDENCE_FILES = [
  {
    name: "ransom_note.txt",
    path: "/evidence/ransom_note.txt",
    size: "442 B",
    tag: "Extortion Note",
    tagColor: "bg-red-50 text-red-700 border-red-200",
    desc: "AES-256 ransomware note with Monero wallet address"
  },
  {
    name: "usb_image.dd",
    path: "/evidence/usb_image.dd",
    size: "4.2 GB",
    tag: "USB Storage",
    tagColor: "bg-blue-50 text-blue-700 border-blue-200",
    desc: "Raw bit-stream image of SanDisk Ultra flash drive"
  },
  {
    name: "memdump.raw",
    path: "/evidence/memdump.raw",
    size: "8.0 GB",
    tag: "RAM Dump",
    tagColor: "bg-purple-50 text-purple-700 border-purple-200",
    desc: "Physical memory dump containing volatile C2 sockets"
  },
  {
    name: "suspect_traffic.pcap",
    path: "/evidence/suspect_traffic.pcap",
    size: "16.0 MB",
    tag: "PCAP Capture",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    desc: "Intranet traffic sniffing log with cleartext HTTP credentials"
  },
  {
    name: "sensitive_pii_dump.sql",
    path: "/evidence/sensitive_pii_dump.sql",
    size: "24.8 MB",
    tag: "RA 10173 DB Dump",
    tagColor: "bg-amber-50 text-amber-700 border-amber-200",
    desc: "Exfiltrated database dump containing SSS, TIN, and medical records"
  }
];

// 8 Progressive Levels for Guided Linux Terminal Academy
export const LINUX_STUDENT_LEVELS = [
  {
    id: 1,
    levelNumber: 1,
    title: "Who Am I & Where Am I?",
    badgeName: "Identity Verified",
    badgeIcon: "🛡️",
    xpReward: 40,
    command: "whoami",
    acceptableCommands: ["whoami", "pwd", "id"],
    primaryCommand: "whoami",
    secondaryCommand: "pwd",
    concept: "System Identity & Location",
    description:
      "Welcome to the FSUU Forensic Linux terminal! In any cybercrime investigation, examiners first verify which user account is active and where in the filesystem they are working before touching evidence.",
    whyCriminology:
      "Under ISO/IEC 27037 and court admissibility rules, contemporaneous lab notes must document the examiner's active user identity and working directory.",
    instructions: "Run 'whoami' to verify your investigator identity, or 'pwd' (Print Working Directory) to check your current path.",
    hint: "Try typing: whoami",
    sampleOutputSummary: "investigator / /home/investigator",
    keyLearning: "Linux is multi-user. 'whoami' prints your active username. 'pwd' prints your absolute folder path."
  },
  {
    id: 2,
    levelNumber: 2,
    title: "Looking Around & Finding Hidden Artifacts",
    badgeName: "Artifact Scout",
    badgeIcon: "🔍",
    xpReward: 45,
    command: "ls -la",
    acceptableCommands: ["ls", "ls -la", "ls -l", "ls -a", "dir"],
    primaryCommand: "ls -la",
    secondaryCommand: "ls /evidence",
    concept: "Directory Listing & Hidden Files",
    description:
      "When examining a suspect's folder or an evidence drive, you need to see every file inside. Regular 'ls' shows normal files, while 'ls -la' reveals hidden dotfiles, permissions, owners, and sizes.",
    whyCriminology:
      "Attackers frequently hide backdoors, scripts, and stolen files by starting filenames with a dot (e.g., .backdoor.sh).",
    instructions: "Run 'ls -la' to reveal all files and permissions, then inspect the vault with 'ls /evidence'.",
    hint: "Try typing: ls -la",
    sampleOutputSummary: "Lists permissions (drwxr-xr-x), file size, date, and names.",
    keyLearning: "-l = Long format with file details; -a = All files including hidden dotfiles."
  },
  {
    id: 3,
    levelNumber: 3,
    title: "Navigating to the Evidence Vault",
    badgeName: "Evidence Navigator",
    badgeIcon: "📂",
    xpReward: 45,
    command: "cd /evidence",
    acceptableCommands: ["cd /evidence", "cd /evidence/", "cd evidence"],
    primaryCommand: "cd /evidence",
    secondaryCommand: "ls -la",
    concept: "Filesystem Navigation (cd)",
    description:
      "Seized hard drives, USB images, and memory dumps are mounted inside the '/evidence' folder. Use 'cd' (Change Directory) to move into the vault.",
    whyCriminology:
      "Forensic workstations mount seized physical media as read-only directories (like /evidence) to protect evidentiary Chain of Custody.",
    instructions: "Type 'cd /evidence' to enter the evidence vault. Notice how the terminal prompt updates to show your new folder.",
    hint: "Try typing: cd /evidence",
    sampleOutputSummary: "Prompt updates to investigator㉿fsuu-forensics)-[/evidence]",
    keyLearning: "'cd <path>' changes folder. 'cd ..' moves up one level. 'cd ~' returns to your home directory."
  },
  {
    id: 4,
    levelNumber: 4,
    title: "Reading Evidence Safely Without Modifying Metadata",
    badgeName: "Evidence Reader",
    badgeIcon: "📜",
    xpReward: 50,
    command: "cat /evidence/ransom_note.txt",
    acceptableCommands: [
      "cat ransom_note.txt",
      "cat /evidence/ransom_note.txt",
      "head ransom_note.txt",
      "head /evidence/ransom_note.txt",
      "tail ransom_note.txt",
      "tail /evidence/ransom_note.txt"
    ],
    primaryCommand: "cat /evidence/ransom_note.txt",
    secondaryCommand: "head /evidence/chain_of_custody_receipt.txt",
    concept: "Safe File Inspection (cat, head, tail)",
    description:
      "A ransomware extortion note was recovered from a victim hospital workstation. Never open digital evidence in Word or Notepad, which can silently alter file metadata or timestamps.",
    whyCriminology:
      "Running 'cat' or 'head' displays the file's text directly to the terminal screen without writing changes back to the exhibit.",
    instructions: "Run 'cat /evidence/ransom_note.txt' (or 'cat ransom_note.txt') to safely inspect the extortion demand.",
    hint: "Try typing: cat /evidence/ransom_note.txt",
    sampleOutputSummary: "Displays the full extortion note demanding 2.5 XMR (Monero).",
    keyLearning: "'cat' prints the full file. 'head' shows the first 10 lines. 'tail' shows the last 10 lines."
  },
  {
    id: 5,
    levelNumber: 5,
    title: "Creating Investigative Case Dockets",
    badgeName: "Docket Creator",
    badgeIcon: "✍️",
    xpReward: 50,
    command: "mkdir notes",
    acceptableCommands: [
      "mkdir notes",
      "mkdir cases",
      "touch notes/case_log.txt",
      "touch case_log.txt",
      "touch notes.txt",
      "mkdir logs"
    ],
    primaryCommand: "mkdir notes",
    secondaryCommand: "touch notes/case_log.txt",
    concept: "Folders & Logs (mkdir & touch)",
    description:
      "Investigators must keep contemporaneous activity logs during an examination. Use 'mkdir' to create a case folder and 'touch' to create a fresh log file.",
    whyCriminology:
      "PNP Anti-Cybercrime Group (PNP-ACG) SOPs require examiners to maintain contemporaneous case notes for every exhibit analyzed.",
    instructions: "Run 'mkdir notes' to create a case folder, then optionally run 'touch notes/case_log.txt' to initialize your log.",
    hint: "Try typing: mkdir notes",
    sampleOutputSummary: "Created folder 'notes'.",
    keyLearning: "'mkdir <dir>' creates a new folder. 'touch <file>' creates an empty file."
  },
  {
    id: 6,
    levelNumber: 6,
    title: "Filtering Keywords with Grep",
    badgeName: "Keyword Detective",
    badgeIcon: "🎯",
    xpReward: 55,
    command: 'grep -i "monero" /evidence/ransom_note.txt',
    acceptableCommands: [
      'grep -i "monero" /evidence/ransom_note.txt',
      'grep -i "monero" ransom_note.txt',
      "grep -i monero ransom_note.txt",
      "grep -i monero /evidence/ransom_note.txt",
      "grep Monero ransom_note.txt",
      "grep Monero /evidence/ransom_note.txt",
      'grep -i "encrypted" /evidence/ransom_note.txt',
      'grep -i "onion" /evidence/ransom_note.txt',
      "grep RANSOM ransom_note.txt",
      'grep "RANSOM" ransom_note.txt',
      "grep -i ransom ransom_note.txt",
      'grep "RANSOM" /evidence/ransom_note.txt'
    ],
    primaryCommand: 'grep -i "monero" /evidence/ransom_note.txt',
    secondaryCommand: 'grep -i "onion" /evidence/ransom_note.txt',
    concept: "Pattern Search (grep)",
    description:
      "Seized server logs can span millions of lines. 'grep' (Global Regular Expression Print) instantly extracts only the lines matching a specific keyword, wallet address, or IP.",
    whyCriminology:
      "Instead of manually skimming thousands of pages, examiners use 'grep -i' to isolate suspect emails, darknet links, or crypto wallets in seconds.",
    instructions: 'Run \'grep -i "monero" /evidence/ransom_note.txt\' to pull out the cryptocurrency extortion line.',
    hint: 'Try typing: grep -i "monero" /evidence/ransom_note.txt',
    sampleOutputSummary: "Filters and returns the exact line requesting 2.5 XMR (Monero).",
    keyLearning: "'grep <word> <file>' finds matching lines. Adding '-i' ignores uppercase/lowercase differences."
  },
  {
    id: 7,
    levelNumber: 7,
    title: "Cryptographic Hashing & Chain of Custody",
    badgeName: "Chain of Custody Verifier",
    badgeIcon: "🔐",
    xpReward: 60,
    command: "sha256sum /evidence/ransom_note.txt",
    acceptableCommands: [
      "sha256sum ransom_note.txt",
      "sha256sum /evidence/ransom_note.txt",
      "sha256sum usb_image.dd",
      "sha256sum /evidence/usb_image.dd",
      "sha256sum memdump.raw",
      "sha256sum /evidence/memdump.raw",
      "sha256sum drone_telemetry.log"
    ],
    primaryCommand: "sha256sum /evidence/ransom_note.txt",
    secondaryCommand: "sha256sum /evidence/usb_image.dd",
    concept: "Cryptographic Integrity (sha256sum)",
    description:
      "Under the Philippine Rules on Electronic Evidence (A.M. No. 01-7-01-SC), digital evidence is admissible only if you can mathematically prove it was not tampered with after seizure.",
    whyCriminology:
      "A SHA-256 hash produces a unique 64-character digital fingerprint. Changing even 1 single bit completely changes the entire hash.",
    instructions: "Run 'sha256sum /evidence/ransom_note.txt' to calculate the exhibit's court-admissible SHA-256 fingerprint.",
    hint: "Try typing: sha256sum /evidence/ransom_note.txt",
    sampleOutputSummary: "<64-character-hash>  /evidence/ransom_note.txt [VERIFIED COURT HASH]",
    keyLearning: "'sha256sum' proves integrity. Record the hash at seizure and verify it again before presenting in court."
  },
  {
    id: 8,
    levelNumber: 8,
    title: "Workstation Triage & Expert Environment",
    badgeName: "Certified Linux Investigator",
    badgeIcon: "🎓",
    xpReward: 75,
    command: "neofetch",
    acceptableCommands: ["neofetch", "uname -a", "uname", "uptime", "free", "df -h", "df"],
    primaryCommand: "neofetch",
    secondaryCommand: "uname -a",
    concept: "System Profiling & Live Triage",
    description:
      "When testifying as an expert witness in Cybercrime Court, you must document the exact forensic operating system, kernel version, and tools used during your examination.",
    whyCriminology:
      "Opposing counsel can question the reliability of your forensic workstation; recording kernel and OS specs in your affidavit establishes methodology.",
    instructions: "Run 'neofetch' (or 'uname -a') to generate your forensic workstation environment profile.",
    hint: "Try typing: neofetch",
    sampleOutputSummary: "Displays forensic workstation OS specs, Linux kernel, and memory status.",
    keyLearning: "'neofetch' summarizes workstation specs; 'uname -a' prints the exact Linux kernel version."
  }
];

export const LINUX_CADET_LEVELS = LINUX_STUDENT_LEVELS;

// Autocomplete command dictionary for DFIR terminal
export const DFIR_AUTOCOMPLETE_COMMANDS = [
  "whoami",
  "pwd",
  "ls",
  "ls -la",
  "ls -la /evidence",
  "ls /evidence",
  "ls /tools",
  "ls /logs",
  "clear",
  "help",
  "neofetch",
  "uname -a",
  "history",
  "mkdir notes",
  "touch notes/case_log.txt",
  "cat /evidence/ransom_note.txt",
  "cat /evidence/chain_of_custody_receipt.txt",
  "cat /evidence/evidence_hashes.sha256",
  "cat /evidence/drone_telemetry.log",
  "cat /evidence/sensitive_pii_dump.sql",
  "cat /home/investigator/notes.txt",
  "cat /home/investigator/case_checklist.md",
  "cat /home/investigator/statute_quickref.txt",
  'grep -i "monero" /evidence/ransom_note.txt',
  "sha256sum /evidence/ransom_note.txt",
  "sha256sum /evidence/usb_image.dd",
  "sha256sum /evidence/memdump.raw",
  "sha256sum /evidence/suspect_traffic.pcap",
  "sha256sum /evidence/sensitive_pii_dump.sql",
  "volatility -f /evidence/memdump.raw windows.pslist",
  "volatility -f /evidence/memdump.raw windows.netscan",
  "volatility -f /evidence/memdump.raw windows.malfind",
  "volatility -f /evidence/memdump.raw windows.pstree",
  "pcap-info /evidence/suspect_traffic.pcap",
  "tshark -r /evidence/suspect_traffic.pcap -Y \"http.request.method == POST\"",
  "reg-query HKLM\\SYSTEM\\CurrentControlSet\\Enum\\USBSTOR",
  "prefetch-dump C:\\Windows\\Prefetch\\WINRAR.EXE-A92B3C11.pf",
  "mft-compare dossier_archive.rar",
  "statute ra10175",
  "statute ra10173",
  "warrant-check WSCD",
  "npc-check /evidence/sensitive_pii_dump.sql",
  "chain-of-custody verify",
  "strings /evidence/memdump.raw | grep -i BitLocker",
  "strings /evidence/usb_image.dd",
  "cd /evidence",
  "cd /tools",
  "cd /logs",
  "cd /home/investigator",
  "cd ..",
  "file /evidence/usb_image.dd",
  "file /evidence/memdump.raw",
  "stat /evidence/ransom_note.txt"
];

function createWelcomeHistory(modeLabel, tipLine) {
  return [
    {
      type: "system",
      text: `FSUU CCJE FORENSIC LINUX WORKSTATION v2.4 — [${modeLabel}]`
    },
    {
      type: "info",
      text: tipLine
    }
  ];
}

function createRealTtyBootHistory(tty = "pts/0") {
  const now = new Date();
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${days[now.getDay()]} ${months[now.getMonth()]} ${String(now.getDate()).padStart(2, " ")} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${now.getFullYear()}`;
  return [
    {
      type: "boot",
      text: "Linux fsuu-forensics 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC x86_64"
    },
    {
      type: "boot",
      text: `Last login: ${stamp} on ${tty}`
    }
  ];
}

// Standard Kali Linux & DFIR binary names for real bash/zsh Tab completion in Case Missions (never leaks case hints)
const CASE_SHELL_BINARIES = [
  "arp", "autopsy", "awk", "b2sum", "base64", "basename", "binwalk", "blkid", "cal", "capinfos",
  "cat", "cd", "chain-of-custody", "clear", "cp", "curl", "cut", "date", "df", "dig", "dir",
  "dirname", "dmesg", "du", "echo", "env", "evtx-dump", "exiftool", "exit", "fdisk", "file",
  "fls", "foremost", "free", "fsstat", "grep", "head", "help", "hexdump", "history", "host",
  "hostname", "hostnamectl", "htop", "icat", "id", "ifconfig", "ip", "ipconfig", "iptables",
  "journalctl", "kali", "last", "less", "ls", "lsb_release", "lsblk", "lscpu", "lspci", "lsusb",
  "macchanger", "man", "md5sum", "mft-compare", "mft-dump", "mmls", "more", "mount", "mv",
  "nano", "nc", "neofetch", "netcat", "netstat", "nmap", "npc-check", "nslookup",
  "parse-eml", "parse-gpx", "parse-sawdust", "pcap-info", "pico", "ping", "prefetch-dump",
  "ps", "pstree", "pwd", "realpath", "reg-query", "reset", "rm", "route", "scalpel", "seq",
  "service", "sha1sum", "sha256sum", "sort", "sqlite3", "ss", "stat", "statute", "statute-check",
  "strings", "su", "submit", "sudo", "systemctl", "tail", "tasks", "tcpdump", "top", "touch",
  "traceroute", "tracert", "tshark", "type", "ufw", "uname", "uniq", "uptime", "vi", "vim",
  "vol", "volatility", "w", "warrant-check", "wc", "wget", "whereis", "which", "who", "whoami",
  "whois", "xxd", "yara"
];

function longestCommonPrefixStr(list) {
  if (!list || list.length === 0) return "";
  let prefix = list[0];
  for (let i = 1; i < list.length; i++) {
    while (!list[i].startsWith(prefix) && prefix.length > 0) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

function formatCaseHexDump(text = "", maxBytes = 256) {
  let dump = "";
  const limit = Math.min(text.length, maxBytes);
  for (let i = 0; i < limit; i += 16) {
    const slice = text.slice(i, i + 16);
    const hexPairs = [];
    for (let j = 0; j < slice.length; j += 2) {
      const b1 = slice.charCodeAt(j).toString(16).padStart(2, "0");
      const b2 = j + 1 < slice.length ? slice.charCodeAt(j + 1).toString(16).padStart(2, "0") : "  ";
      hexPairs.push(b1 + b2);
    }
    const ascii = Array.from(slice).map((c) => (c >= " " && c <= "~" ? c : ".")).join("");
    dump += `${i.toString(16).padStart(8, "0")}: ${hexPairs.join(" ").padEnd(39, " ")}  ${ascii}\n`;
  }
  return dump.trim();
}

function applyCasePipeStage(stageStr, stdinText) {
  const tokens = stageStr.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  if (tokens.length === 0) return { type: "output", text: stdinText };
  const cleanTokens = tokens.map((t) => t.replace(/^["']|["']$/g, ""));
  const op = cleanTokens[0].toLowerCase();
  const args = cleanTokens.slice(1);
  const lines = stdinText === "" ? [] : stdinText.split("\n");

  const flags = new Set();
  const positional = [];
  args.forEach((a) => {
    if (a.startsWith("-") && a.length > 1 && !/^-\d+$/.test(a)) {
      for (let i = 1; i < a.length; i++) flags.add(a[i]);
    } else {
      positional.push(a);
    }
  });

  if (op === "grep") {
    const pattern = positional.join(" ");
    const matched = [];
    lines.forEach((line, idx) => {
      let hit = !pattern
        ? true
        : flags.has("i")
        ? line.toLowerCase().includes(pattern.toLowerCase())
        : line.includes(pattern);
      if (flags.has("v")) hit = !hit;
      if (hit) matched.push(flags.has("n") ? `${idx + 1}:${line}` : line);
    });
    if (flags.has("c")) return { type: "output", text: String(matched.length) };
    return matched.length > 0 ? { type: "output", text: matched.join("\n") } : null;
  }

  if (op === "head" || op === "tail") {
    let count = 10;
    const nIdx = args.indexOf("-n");
    if (nIdx !== -1 && args[nIdx + 1]) count = Math.max(0, parseInt(args[nIdx + 1], 10) || 10);
    else {
      const dashNum = args.find((a) => /^-\d+$/.test(a));
      if (dashNum) count = Math.max(0, parseInt(dashNum.slice(1), 10) || 10);
    }
    const sliced = op === "head" ? lines.slice(0, count) : lines.slice(Math.max(0, lines.length - count));
    return { type: "output", text: sliced.join("\n") };
  }

  if (op === "wc") {
    const l = lines.length;
    const w = stdinText.trim() ? stdinText.trim().split(/\s+/).length : 0;
    const c = stdinText.length;
    if (flags.has("l") && !flags.has("w") && !flags.has("c")) return { type: "output", text: String(l) };
    if (flags.has("w") && !flags.has("l") && !flags.has("c")) return { type: "output", text: String(w) };
    if (flags.has("c") && !flags.has("l") && !flags.has("w")) return { type: "output", text: String(c) };
    return { type: "output", text: `${String(l).padStart(7)} ${String(w).padStart(7)} ${String(c).padStart(7)}` };
  }

  if (op === "sort") {
    let out = [...lines].sort();
    if (flags.has("r")) out.reverse();
    if (flags.has("u")) out = Array.from(new Set(out));
    return { type: "output", text: out.join("\n") };
  }

  if (op === "uniq") {
    const out = [];
    let prev = null;
    let count = 0;
    const flush = () => {
      if (prev !== null) out.push(flags.has("c") ? `${String(count).padStart(7)} ${prev}` : prev);
    };
    for (const l of lines) {
      if (l === prev) count++;
      else {
        flush();
        prev = l;
        count = 1;
      }
    }
    flush();
    return { type: "output", text: out.join("\n") };
  }

  if (op === "strings") {
    return { type: "output", text: lines.filter((l) => /[ -~]{4,}/.test(l)).join("\n") };
  }

  if (op === "xxd" || op === "hexdump") {
    return { type: "output", text: formatCaseHexDump(stdinText, 512) };
  }

  if (op === "cut") {
    let delim = "\t";
    let fieldSpec = "1";
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-d" && args[i + 1] !== undefined) delim = args[++i];
      else if (args[i].startsWith("-d") && args[i].length > 2) delim = args[i].slice(2);
      else if (args[i] === "-f" && args[i + 1] !== undefined) fieldSpec = args[++i];
      else if (args[i].startsWith("-f") && args[i].length > 2) fieldSpec = args[i].slice(2);
    }
    const indices = fieldSpec.split(",").map((n) => parseInt(n, 10) - 1).filter((n) => n >= 0);
    return {
      type: "output",
      text: lines.map((line) => {
        const parts = line.split(delim);
        return indices.map((i) => parts[i] ?? "").join(delim);
      }).join("\n")
    };
  }

  if (op === "awk") {
    let delim = null;
    let program = "";
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-F" && args[i + 1] !== undefined) delim = args[++i];
      else if (args[i].startsWith("-F") && args[i].length > 2) delim = args[i].slice(2);
      else if (!program) program = args[i];
    }
    const fieldMatches = [...program.matchAll(/\$(\d+)/g)].map((m) => parseInt(m[1], 10));
    if (fieldMatches.length > 0) {
      return {
        type: "output",
        text: lines.map((line) => {
          const cols = delim ? line.split(delim) : line.trim().split(/\s+/);
          return fieldMatches.map((i) => (i === 0 ? line : cols[i - 1] ?? "")).join(" ");
        }).join("\n")
      };
    }
  }

  return { type: "output", text: stdinText };
}

function renderRawCaseHistoryLine(line, idx, fontClass = "text-xs sm:text-sm") {
  if (line.type === "boot") {
    return (
      <div key={idx} className={`font-mono ${fontClass} text-slate-500 leading-snug select-text`}>
        {line.text}
      </div>
    );
  }

  if (line.type === "prompt") {
    const p = line.path || "~";
    const u = line.user || "investigator";
    const h = line.host || "fsuu-forensics";
    const isRootLine = u === "root";
    const brCls = isRootLine ? "text-rose-500" : "text-[#00e5ff]";
    const uhCls = isRootLine ? "text-rose-400" : "text-[#56b6ff]";
    const sym = isRootLine ? "#" : "$";
    return (
      <div key={idx} className={`font-mono ${fontClass} leading-snug select-text pt-1.5`}>
        <div className={`${brCls} font-bold select-none`}>
          <span>┌──(</span>
          <span className={uhCls}>{u}㉿{h}</span>
          <span>)-[</span>
          <span className="text-white">{p}</span>
          <span>]</span>
        </div>
        <div className="flex items-start gap-2">
          <span className={`${brCls} font-bold select-none shrink-0`}>└─{sym}</span>
          <span className="text-[#f1f5f9] break-all whitespace-pre-wrap">
            {line.command}
            {line.interrupted && <span className="text-slate-500">^C</span>}
          </span>
        </div>
      </div>
    );
  }

  if (line.type === "completions") {
    return (
      <div
        key={idx}
        className={`font-mono ${fontClass} leading-relaxed py-0.5 flex flex-wrap gap-x-5 gap-y-0.5 select-text`}
      >
        {(line.items || []).map((item, i) => (
          <span
            key={i}
            className={item.endsWith("/") ? "text-sky-400 font-semibold" : "text-[#d6dde8]"}
          >
            {item}
          </span>
        ))}
      </div>
    );
  }

  if (line.type === "error") {
    if (!line.text) return null;
    return (
      <pre key={idx} className={`font-mono ${fontClass} text-rose-400 whitespace-pre-wrap leading-relaxed select-text`}>
        {line.text}
      </pre>
    );
  }

  if (line.isLs) {
    return (
      <div key={idx} className={`font-mono ${fontClass} text-[#d6dde8] leading-relaxed select-text`}>
        {(line.text || "").split("\n").map((row, rIdx) => {
          if (/^[d\-lcbps][rwxstST\-]{9}\s/.test(row)) {
            const isDir = row.startsWith("d");
            const isExec = !isDir && /^...x|^......x|^.........x/.test(row);
            const lastSpace = row.lastIndexOf(" ");
            if (lastSpace !== -1) {
              return (
                <div key={rIdx} className="whitespace-pre">
                  <span className="text-[#b8c2d1]">{row.slice(0, lastSpace + 1)}</span>
                  <span className={isDir ? "text-sky-400 font-semibold" : isExec ? "text-emerald-400 font-semibold" : "text-[#e5ebf5]"}>
                    {row.slice(lastSpace + 1)}
                  </span>
                </div>
              );
            }
          }
          return (
            <div key={rIdx} className="whitespace-pre-wrap">
              {row}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <pre key={idx} className={`font-mono ${fontClass} text-[#d6dde8] whitespace-pre-wrap leading-relaxed select-text`}>
      {line.text}
    </pre>
  );
}

function generateFreshSessionCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "DFIR-";
  for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  code += "-";
  for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return code;
}

// Helper to render authentic Linux prompt and output history lines
export const renderKaliHistoryLine = (line, idx, fontClass = "text-xs sm:text-sm") => {
  if (line.type === "prompt") {
    const p = line.path || "~";
    const u = line.user || "investigator";
    const h = line.host || "fsuu-forensics";
    if (line.command !== undefined) {
      const isRootLine = u === "root";
      const brCls = isRootLine ? "text-rose-500" : "text-[#00e5ff]";
      const uhCls = isRootLine ? "text-rose-400" : "text-[#56b6ff]";
      const sym = isRootLine ? "#" : "$";
      return (
        <div key={idx} className={`font-mono ${fontClass} leading-snug select-text pt-1`}>
          <div className={`${brCls} font-bold select-none`}>
            <span>┌──(</span>
            <span className={uhCls}>{u}㉿{h}</span>
            <span>)-[</span>
            <span className="text-white">{p}</span>
            <span>]</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`${brCls} font-bold select-none`}>└─{sym}</span>
            <span className="text-white font-medium break-all">{line.command}</span>
          </div>
        </div>
      );
    }
    return (
      <div key={idx} className={`font-mono ${fontClass} leading-tight text-[#56b6ff] font-bold select-text`}>
        {line.text}
      </div>
    );
  }

  // Flag discovery highlight box
  if (typeof line.text === "string" && line.text.includes("FLAG{")) {
    return (
      <div
        key={idx}
        className="my-2 p-3 rounded-xl bg-amber-950/40 border border-amber-500/50 shadow-md ring-1 ring-amber-400/30"
      >
        <div className="text-amber-400 text-xs uppercase tracking-widest font-bold flex items-center gap-1.5 mb-1">
          <Award className="w-4 h-4 text-amber-400" />
          <span>Forensic Evidence Flag Discovered</span>
          <span className="ml-auto px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30">
            VERIFIED
          </span>
        </div>
        <pre className={`text-amber-200 font-mono ${fontClass} font-bold whitespace-pre-wrap select-all tracking-wide`}>
          {line.text}
        </pre>
      </div>
    );
  }

  if (line.type === "system") {
    return (
      <pre key={idx} className={`text-[#DFCA95] whitespace-pre-wrap font-mono ${fontClass} leading-relaxed select-text font-bold tracking-wide`}>
        {line.text}
      </pre>
    );
  }
  if (line.type === "error") {
    return (
      <div
        key={idx}
        className={`my-1.5 px-3 py-1.5 rounded-lg bg-rose-950/35 border border-rose-800/50 text-rose-300 font-mono ${fontClass} select-text whitespace-pre-wrap flex items-start gap-2`}
      >
        <span className="text-rose-400 font-bold shrink-0">✖</span>
        <span className="flex-1">{line.text}</span>
      </div>
    );
  }
  if (line.type === "success") {
    return (
      <div
        key={idx}
        className={`my-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/35 border border-emerald-800/50 text-emerald-300 font-mono ${fontClass} select-text whitespace-pre-wrap font-medium flex items-start gap-2`}
      >
        <span className="text-emerald-400 font-bold shrink-0">✔</span>
        <span className="flex-1">{line.text}</span>
      </div>
    );
  }
  if (line.type === "info") {
    return (
      <div
        key={idx}
        className={`my-1.5 px-3 py-1.5 rounded-lg bg-cyan-950/35 border border-cyan-800/45 text-cyan-200 font-mono ${fontClass} select-text whitespace-pre-wrap flex items-start gap-2`}
      >
        <span className="text-cyan-400 font-bold shrink-0">ℹ</span>
        <span className="flex-1">{line.text}</span>
      </div>
    );
  }
  return (
    <pre key={idx} className={`text-slate-200 whitespace-pre-wrap font-mono ${fontClass} leading-relaxed select-text`}>
      {line.text}
    </pre>
  );
};

// Plain-language explanations of forensic commands for non-technical students
export function explainCommand(rawCmd = "") {
  const c = rawCmd.toLowerCase();
  if (c.includes("whoami")) return "Identifies which user account is active in this terminal session (verifying investigator identity).";
  if (c.startsWith("pwd")) return "Shows your exact current working folder path on the system.";
  if (c.startsWith("cd")) return "Moves into another folder (Change Directory) to inspect evidence files.";
  if (c.startsWith("mkdir")) return "Creates a new folder for your investigation case notes and evidence docket.";
  if (c.startsWith("touch")) return "Creates an empty evidence note file or updates its modification timestamp.";
  if (c.includes("neofetch") || c.startsWith("uname")) return "Displays operating system kernel version and workstation specs for court affidavits.";
  if (c.startsWith("clear")) return "Clears the screen to keep your investigation workspace neat and readable.";
  if (c.startsWith("history")) return "Shows all commands previously executed in this investigation session.";
  if (c.includes("pslist")) return "Lists every program running in computer memory (RAM) — like a forensic snapshot of Task Manager.";
  if (c.includes("netscan")) return "Shows active network connections — revealing remote IPs or C2 servers the computer contacted.";
  if (c.includes("malfind")) return "Scans memory for hidden malicious code injected into legitimate programs.";
  if (c.includes("reg-query") || c.includes("usbstor")) return "Reads the Windows Registry record of every USB flash drive ever connected to the computer.";
  if (c.includes("prefetch")) return "Checks Windows Prefetch records proving when a program ran and how many times.";
  if (c.includes("mft") || c.includes("timestomp")) return "Compares NTFS timestamps to catch a suspect who backdated a file (timestomping).";
  if (c.startsWith("sha256sum") || c.includes("md5sum")) return "Computes a cryptographic digital fingerprint (hash) to prove the evidence was never altered.";
  if (c.includes("pcap-info")) return "Summarizes captured network traffic — packet count, protocols, and endpoints.";
  if (c.includes("tshark") || c.includes("wireshark")) return "Inspects intercepted network packets, including unencrypted HTTP requests and credentials.";
  if (c.includes("nmap")) return "Scans a target IP address to identify open ports and running network services.";
  if (c.includes("exiftool") || c.includes("exif")) return "Extracts hidden image metadata such as camera model, timestamps, and GPS coordinates.";
  if (c.includes("sqlite3")) return "Queries a SQLite database (such as seized mobile SMS or contacts records).";
  if (c.includes("parse-eml") || c.includes(".eml")) return "Parses an email file to inspect sender routing headers and spoofed domains.";
  if (c.includes("npc-check")) return "Checks whether an exfiltrated PII database triggers the mandatory 72-hour NPC breach notice under RA 10173.";
  if (c.includes("warrant-check")) return "Displays Philippine Supreme Court Cybercrime Warrant rules (A.M. No. 17-11-03-SC).";
  if (c.includes("statute")) return "Looks up the applicable Philippine law and criminal offense provisions.";
  if (c.includes("drone") || c.includes("telemetry")) return "Reads a drone's flight log to plot GPS waypoints and hover locations.";
  if (c.includes("sawdust")) return "Reads the lab specimen report identifying timber species in contraband cases.";
  if (c.startsWith("strings") || c.includes("grep")) return "Searches files or memory dumps for readable text matching a specific keyword.";
  if (c.startsWith("cat") || c.startsWith("head") || c.startsWith("tail")) return "Safely displays file contents on screen without modifying original file timestamps.";
  if (c.startsWith("file ")) return "Inspects file magic bytes to verify the true format regardless of file extension.";
  if (c.startsWith("ls") || c.startsWith("dir")) return "Lists files and metadata inside the directory.";
  if (c.startsWith("tasks")) return "Displays the active investigation objectives for this case.";
  if (c.startsWith("help") || c.startsWith("man")) return "Shows available forensic commands and usage tips.";
  return "Runs a forensic command against the virtual exhibit and prints the output.";
}

// Pull a FLAG{...} answer code out of any terminal text
export function extractFlag(text = "") {
  if (typeof text !== "string") return null;
  const m = text.match(/FLAG\{[^}\s]+\}/);
  return m ? m[0] : null;
}

const normalizeAnswer = (s = "") => s.replace(/\s+/g, "").toUpperCase();

const FONT_SIZE_STEPS = [
  { id: "sm", label: "S", cls: "text-[11px] sm:text-xs" },
  { id: "md", label: "M", cls: "text-xs sm:text-[13px]" },
  { id: "lg", label: "L", cls: "text-sm sm:text-[15px]" }
];

// Authentic Inline GNU nano 7.2 Editor (supports Ctrl+O Save, Ctrl+K Cut Line, Ctrl+X Exit, and Read-Only Evidence Mode)
function InlineNanoEditor({ session, fontClass, onSave, onExit }) {
  const [content, setContent] = useState(session.content || "");
  const [savedContent, setSavedContent] = useState(session.content || "");
  const [statusMessage, setStatusMessage] = useState(
    session.readOnly
      ? "[ Read-only mount — Evidence integrity protected ]"
      : session.isNew
      ? "[ New File ]"
      : `[ Read ${(session.content || "").split("\n").length} lines ]`
  );
  const [confirmExit, setConfirmExit] = useState(false);
  const textareaRef = useRef(null);

  const isModified = !session.readOnly && content !== savedContent;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleWriteOut = () => {
    if (session.readOnly) {
      setStatusMessage("[ Error writing: Read-only file system (/evidence) ]");
      return;
    }
    const lineCount = content.split("\n").length;
    if (onSave) onSave(session.filePath, content);
    setSavedContent(content);
    setStatusMessage(`[ Wrote ${lineCount} line${lineCount === 1 ? "" : "s"} ]`);
    setConfirmExit(false);
    textareaRef.current?.focus();
  };

  const handleRequestExit = () => {
    if (isModified) {
      setConfirmExit(true);
      setStatusMessage("Save modified buffer? (Y)es / (N)o / (^C) Cancel");
    } else if (onExit) {
      onExit();
    }
  };

  const handleCutLine = () => {
    if (session.readOnly) {
      setStatusMessage("[ Read-only buffer ]");
      return;
    }
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart;
    const lineStart = content.lastIndexOf("\n", pos - 1) + 1;
    let lineEnd = content.indexOf("\n", pos);
    if (lineEnd === -1) lineEnd = content.length;
    else lineEnd += 1;
    setContent(content.slice(0, lineStart) + content.slice(lineEnd));
    setStatusMessage("[ Cut line ]");
  };

  const handleKeyDown = (e) => {
    if (confirmExit) {
      e.preventDefault();
      const k = e.key.toLowerCase();
      if (k === "y") {
        if (onSave) onSave(session.filePath, content);
        if (onExit) onExit();
      } else if (k === "n") {
        if (onExit) onExit();
      } else if (k === "escape" || ((e.ctrlKey || e.metaKey) && k === "c")) {
        setConfirmExit(false);
        setStatusMessage("[ Cancelled ]");
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "o" || e.key.toLowerCase() === "s")) {
      e.preventDefault();
      handleWriteOut();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x") {
      e.preventDefault();
      handleRequestExit();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      handleCutLine();
      return;
    }
    if (!session.readOnly && e.key === "Tab") {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setContent(content.slice(0, start) + "  " + content.slice(end));
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className={`flex-1 min-h-0 flex flex-col bg-[#0a0d12] font-mono ${fontClass} select-none`}>
      <div className="bg-[#dce3ee] text-[#0a0d12] px-3 py-0.5 flex items-center justify-between text-xs font-bold shrink-0">
        <span>GNU nano 7.2</span>
        <span className="truncate mx-3">{session.filePath}</span>
        <span className="w-20 text-right">
          {session.readOnly ? "Read-only" : isModified ? "Modified" : ""}
        </span>
      </div>

      <textarea
        ref={textareaRef}
        value={content}
        readOnly={Boolean(session.readOnly)}
        onChange={(e) => {
          if (session.readOnly) return;
          setContent(e.target.value);
          if (confirmExit) setConfirmExit(false);
        }}
        onKeyDown={handleKeyDown}
        spellCheck="false"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className={`flex-1 min-h-0 w-full bg-[#0a0d12] text-[#e5ebf5] p-3 font-mono ${fontClass} leading-relaxed resize-none focus:outline-none caret-[#00e5ff] select-text`}
      />

      <div className="px-3 py-1 flex items-center justify-center bg-[#0a0d12] shrink-0">
        {statusMessage && (
          <span
            className={`px-2 py-0.5 text-[11px] font-bold ${
              confirmExit
                ? "bg-amber-300 text-[#0a0d12]"
                : session.readOnly
                ? "bg-sky-200 text-[#0a0d12]"
                : "bg-[#dce3ee] text-[#0a0d12]"
            }`}
          >
            {statusMessage}
          </span>
        )}
      </div>

      <div className="bg-[#0e131b] border-t border-slate-800/90 px-3 py-1.5 text-[11px] shrink-0">
        {confirmExit ? (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (onSave) onSave(session.filePath, content);
                if (onExit) onExit();
              }}
              className="flex items-center gap-1.5 cursor-pointer hover:text-white text-slate-300"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">Y</span>
              <span>Yes</span>
            </button>
            <button
              type="button"
              onClick={() => onExit && onExit()}
              className="flex items-center gap-1.5 cursor-pointer hover:text-white text-slate-300"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">N</span>
              <span>No</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmExit(false);
                setStatusMessage("[ Cancelled ]");
                textareaRef.current?.focus();
              }}
              className="flex items-center gap-1.5 cursor-pointer hover:text-white text-slate-300"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">^C</span>
              <span>Cancel</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-slate-300">
            <button
              type="button"
              onClick={handleWriteOut}
              className="flex items-center gap-1.5 text-left hover:text-white cursor-pointer"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">^O</span>
              <span>Write Out</span>
            </button>
            <button
              type="button"
              onClick={handleRequestExit}
              className="flex items-center gap-1.5 text-left hover:text-white cursor-pointer"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">^X</span>
              <span>Exit</span>
            </button>
            <button
              type="button"
              onClick={handleCutLine}
              className="flex items-center gap-1.5 text-left hover:text-white cursor-pointer"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">^K</span>
              <span>Cut Line</span>
            </button>
            <button
              type="button"
              onClick={handleWriteOut}
              className="flex items-center gap-1.5 text-left hover:text-white cursor-pointer"
            >
              <span className="bg-[#dce3ee] text-[#0a0d12] font-bold px-1">^S</span>
              <span>Save</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Clean, Professional Forensic Linux Terminal Window (supports guided mode, unassisted rawMode, root prompt & GNU nano)
export function KaliTerminalWindow({
  title = "investigator@fsuu-forensics: ~",
  path = "~",
  user = "investigator",
  history = [],
  inputValue = "",
  onInputChange,
  onKeyDown,
  onSubmit,
  viewportRef,
  inputRef,
  minHeight = "560px",
  height = "620px",
  onClear,
  onReset,
  onCopyLogs,
  isFullScreen,
  setIsFullScreen,
  sessionCode = "DFIR-RJRQ-HYB2",
  extraSuggestions = [],
  lastCommand = "",
  rawMode = false,
  onTabComplete,
  onInterrupt,
  onClearLine,
  nanoSession = null,
  onNanoSave,
  onNanoExit
}) {
  const [copied, setCopied] = useState(false);
  const [fontIdx, setFontIdx] = useState(1); // 0=S, 1=M, 2=L

  const fontClass = FONT_SIZE_STEPS[fontIdx]?.cls || "text-xs sm:text-[13px]";

  // Merge context-specific commands (active level hints) ahead of global dictionary (disabled in rawMode)
  const mergedDictionary = useMemo(() => {
    if (rawMode) return [];
    const unique = [];
    const seen = new Set();
    [...(extraSuggestions || []), ...DFIR_AUTOCOMPLETE_COMMANDS].forEach((cmd) => {
      const clean = String(cmd || "").trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        unique.push(clean);
      }
    });
    return unique;
  }, [extraSuggestions, rawMode]);

  // Guided ghost autocomplete matching (completely disabled in rawMode)
  const trimmed = inputValue.trim().toLowerCase();
  let suggestionSuffix = "";
  let matchedCommand = "";
  if (!rawMode && trimmed.length > 0) {
    const match = mergedDictionary.find((cmd) => cmd.toLowerCase().startsWith(trimmed));
    if (match && match.toLowerCase() !== trimmed) {
      suggestionSuffix = match.slice(inputValue.length);
      matchedCommand = match;
    }
  }

  const handleKeyDownInternal = (e) => {
    if (rawMode && e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "c") {
      const sel = window.getSelection()?.toString();
      if (sel) return; // Allow native copy when text is highlighted
      e.preventDefault();
      if (onInterrupt) onInterrupt();
      return;
    }

    if (rawMode && e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "u") {
      e.preventDefault();
      if (onClearLine) onClearLine();
      else if (onInputChange) onInputChange("");
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      if (onClear) onClear();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      if (rawMode) {
        if (onTabComplete) onTabComplete();
      } else if (matchedCommand && onInputChange) {
        onInputChange(matchedCommand);
      }
      return;
    }

    if (!rawMode && e.key === "ArrowRight" && matchedCommand) {
      const el = inputRef?.current;
      if (el && el.selectionStart === inputValue.length && el.selectionEnd === inputValue.length) {
        e.preventDefault();
        if (onInputChange) onInputChange(matchedCommand);
        return;
      }
    }

    if (onKeyDown) onKeyDown(e);
  };

  const handleCopyLogsClick = () => {
    if (onCopyLogs) {
      onCopyLogs();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportTranscript = () => {
    const header = rawMode
      ? ""
      : [
          "============================================================",
          "FSUU CCJE — URIOS CYBERLEARN FORENSIC TERMINAL TRANSCRIPT",
          `Session ID: ${sessionCode}`,
          `Exported:   ${new Date().toLocaleString()}`,
          `Directory:  ${path}`,
          "============================================================",
          ""
        ].join("\n");

    const body = history
      .map((line) => {
        if (line.type === "prompt") {
          return `investigator@fsuu-forensics:${line.path || path}$ ${line.command ?? line.text ?? ""}${line.interrupted ? "^C" : ""}`;
        }
        if (line.type === "completions") return (line.items || []).join("  ");
        return line.text || "";
      })
      .join("\n");

    const blob = new Blob([header + body + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fsuu-forensic-log-${(sessionCode || "session").toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const lastExplained = !rawMode && lastCommand ? explainCommand(lastCommand) : "";

  return (
    <div
      style={
        isFullScreen
          ? { height: "100%", minHeight: "360px" }
          : { minHeight: minHeight || "560px", height: height || "620px" }
      }
      className={`rounded-2xl overflow-hidden border border-slate-800 ${rawMode ? "bg-[#0a0d12]" : "bg-[#090e17]"} shadow-xl flex flex-col font-mono ring-1 ring-slate-800/80 transition-all h-full`}
    >
      {/* 1. Clean Single-Row Terminal Header Bar */}
      <div className={`h-10 ${rawMode ? "bg-[#12161f]" : "bg-[#0f1624]"} border-b border-slate-800 px-3.5 flex items-center justify-between gap-2 select-none shrink-0`}>
        {/* Left: Status Indicator & Active Path */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)] shrink-0" />
          <TerminalIcon className="w-3.5 h-3.5 text-[#00e5ff] shrink-0" />
          <span className="text-xs font-mono text-slate-200 font-semibold truncate">{title}</span>
        </div>

        {/* Right: Single-Purpose Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Font Size Switcher */}
          <div
            className="hidden sm:flex items-center bg-slate-900/90 border border-slate-800 rounded-lg p-0.5 mr-1"
            title="Adjust terminal text size"
          >
            <Type className="w-3 h-3 text-slate-500 mx-1" />
            {FONT_SIZE_STEPS.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontIdx(idx)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${fontIdx === idx
                    ? rawMode
                      ? "bg-slate-700 text-white"
                      : "bg-[#002D62] text-[#DFCA95]"
                    : "text-slate-400 hover:text-white"
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyLogsClick}
            title={copied ? "Copied transcript!" : "Copy terminal output"}
            className="h-7 px-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportTranscript}
            title="Download terminal log (.txt)"
            className="h-7 px-2 rounded-lg text-slate-300 hover:text-[#DFCA95] hover:bg-slate-800 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            title="Clear Screen (Ctrl+L)"
            className="h-7 px-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset Session"
            className="h-7 px-2 rounded-lg text-slate-300 hover:text-amber-300 hover:bg-slate-800 transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullScreen && setIsFullScreen(!isFullScreen)}
            title={isFullScreen ? "Exit Fullscreen (Esc)" : "Expand Fullscreen"}
            className="h-7 w-7 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 2. Terminal Viewport OR Inline GNU nano 7.2 Editor */}
      {nanoSession ? (
        <InlineNanoEditor
          session={nanoSession}
          fontClass={fontClass}
          onSave={onNanoSave}
          onExit={() => {
            if (onNanoExit) onNanoExit();
            requestAnimationFrame(() => inputRef?.current?.focus());
          }}
        />
      ) : (
        <div
          className={`relative flex-1 min-h-0 flex flex-col ${rawMode ? "bg-[#0a0d12] cursor-text" : "bg-[#080d16]"} overflow-hidden`}
          onClick={() => {
            if (!window.getSelection()?.toString()) {
              inputRef?.current?.focus();
            }
          }}
        >
          <div
            ref={viewportRef}
            className={`relative z-10 flex-1 p-4 sm:p-5 ${rawMode ? "space-y-0.5" : "space-y-2"} overflow-y-auto ${fontClass} leading-relaxed selection:bg-[#1793d1]/40 selection:text-white font-mono`}
          >
            {history.map((line, idx) =>
              rawMode
                ? renderRawCaseHistoryLine(line, idx, fontClass)
                : renderKaliHistoryLine(line, idx, fontClass)
            )}

            {/* Active Prompt Line */}
            {(() => {
              const isRootUser = user === "root";
              const brCls = isRootUser ? "text-rose-500" : "text-[#00e5ff]";
              const uhCls = isRootUser ? "text-rose-400" : "text-[#56b6ff]";
              const sym = isRootUser ? "#" : "$";
              return (
                <form
                  onSubmit={onSubmit}
                  className={`${rawMode ? "pt-1.5" : "pt-1"} font-mono ${fontClass} select-text`}
                  onClick={(e) => {
                    e.stopPropagation();
                    inputRef?.current?.focus();
                  }}
                >
                  <div className={`${brCls} font-bold select-none leading-tight flex items-center gap-0.5`}>
                    <span>┌──(</span>
                    <span className={uhCls}>{user}㉿fsuu-forensics</span>
                    <span>)-[</span>
                    <span className="text-white">{path}</span>
                    <span>]</span>
                  </div>

                  <div className="flex items-center gap-2 mt-0.5 relative">
                    <span className={`${brCls} font-bold select-none shrink-0`}>└─{sym}</span>
                    <div className="relative flex-1 flex items-center min-w-0">
                      {!rawMode && suggestionSuffix && (
                        <div className={`absolute inset-0 flex items-center pointer-events-none font-mono ${fontClass} select-none overflow-hidden pr-2`}>
                          <span className="opacity-0 whitespace-pre">{inputValue}</span>
                          <span className="text-slate-500 italic whitespace-pre">{suggestionSuffix}</span>
                          <span className="ml-2 text-[9px] font-mono tracking-wider text-[#00e5ff] uppercase px-1 py-0.2 rounded border border-[#1793d1]/40 bg-[#1793d1]/15 shrink-0">
                            Tab
                          </span>
                        </div>
                      )}
                      <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => onInputChange && onInputChange(e.target.value)}
                        onKeyDown={handleKeyDownInternal}
                        placeholder={rawMode ? "" : history.length <= 2 ? "Type a command (e.g. help, whoami, ls -la)..." : ""}
                        className={`w-full bg-transparent text-white placeholder:text-slate-600 font-mono focus:outline-none ${fontClass} ${isRootUser ? "caret-rose-400" : "caret-[#00e5ff]"} relative z-10`}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck="false"
                        autoFocus
                      />
                    </div>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3. Plain-English Command Explainer Strip (Terminal Guide only; omitted in rawMode) */}
      {!rawMode && lastExplained && (
        <div className="px-3.5 py-1.5 bg-[#0c1424] border-t border-slate-800/90 flex items-center gap-2 text-[11px] font-sans text-slate-300 shrink-0">
          <Lightbulb className="h-3.5 w-3.5 text-[#DFCA95] shrink-0" />
          <span className="truncate">
            <strong className="text-[#DFCA95] font-mono mr-1.5">{lastCommand}</strong>
            <span className="text-slate-300">{lastExplained}</span>
          </span>
        </div>
      )}

      {/* 4. Bottom Bar: Authentic Minimal TTY Line (rawMode) vs Guided Shortcut Bar */}
      {rawMode ? (
        <div className="h-6 bg-[#0d1118] border-t border-slate-800/80 px-3.5 flex items-center justify-between text-[10.5px] font-mono text-slate-500 select-none shrink-0">
          <div className="flex items-center gap-2 truncate">
            <span className={user === "root" ? "text-rose-400 font-semibold" : "text-slate-400"}>pts/0</span>
            <span>·</span>
            <span>{nanoSession ? "nano" : "zsh"}</span>
            <span>·</span>
            <span className="truncate">{path}</span>
          </div>
          <div className="shrink-0 text-slate-500">{user}@fsuu-forensics</div>
        </div>
      ) : (
        <div className="h-7 bg-[#06090f] border-t border-slate-800/80 px-3.5 flex items-center justify-between text-[11px] font-mono text-slate-400 select-none shrink-0">
          <div className="flex items-center gap-3 overflow-x-auto py-0.5 scrollbar-none">
            <div className="flex items-center gap-1">
              <kbd className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-[9px] text-[#00e5ff]">Tab</kbd>
              <span className="text-[10px] text-slate-400">Complete</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-[9px] text-[#00e5ff]">Ctrl+L</kbd>
              <span className="text-[10px] text-slate-400">Clear</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-[9px] text-[#00e5ff]">↑ ↓</kbd>
              <span className="text-[10px] text-slate-400">History</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 pl-2 shrink-0 text-[10px]">
            <span className="text-slate-500">Session:</span>
            <span className="font-semibold text-slate-300">{sessionCode || "DFIR-RJRQ-HYB2"}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ForensicTerminalSandbox({
  onAwardXP,
  onAwardBadge,
  defaultTab = "cadet",
  studentInfo = null
}) {
  const resolvedStudent = useMemo(
    () => ({
      studentId: String(studentInfo?.studentId || "guest-student"),
      studentName: String(studentInfo?.studentName || "Criminology Student"),
      studentIdNumber: String(studentInfo?.studentIdNumber || ""),
      section: String(studentInfo?.section || "Unassigned")
    }),
    [
      studentInfo?.studentId,
      studentInfo?.studentName,
      studentInfo?.studentIdNumber,
      studentInfo?.section
    ]
  );

  const normalizedDefaultTab = defaultTab === "playground" ? "missions" : defaultTab || "cadet";
  const [sandboxMode, setSandboxMode] = useState(normalizedDefaultTab);
  const [lastDefaultTab, setLastDefaultTab] = useState(normalizedDefaultTab);
  if (normalizedDefaultTab !== lastDefaultTab) {
    setLastDefaultTab(normalizedDefaultTab);
    setSandboxMode(normalizedDefaultTab);
  }

  // Layout Position: "right" | "left" | "stacked"
  const [cliPosition, setCliPosition] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cdi409_terminal_cli_position");
      if (saved && ["right", "left", "stacked"].includes(saved)) return saved;
    }
    return "right";
  });

  const [copiedCmdTag, setCopiedCmdTag] = useState(null);

  const handleCopyGuideCmd = (tag, cmdText) => {
    if (!cmdText) return;
    navigator.clipboard?.writeText(cmdText);
    setCopiedCmdTag(tag);
    setTimeout(() => setCopiedCmdTag((prev) => (prev === tag ? null : prev)), 1800);
    cadetInputRef.current?.focus();
  };

  const handleSetCliPosition = (pos) => {
    setCliPosition(pos);
    if (typeof window !== "undefined") {
      localStorage.setItem("cdi409_terminal_cli_position", pos);
    }
  };

  // Terminal Guide (8-Level Academy) State
  const [cadetLevelIndex, setCadetLevelIndex] = useState(0);
  const [completedCadetLevels, setCompletedCadetLevels] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("cdi409_cadet_completed_levels");
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return {};
  });
  const [cadetHistory, setCadetHistory] = useState(() =>
    createWelcomeHistory(
      "TERMINAL GUIDE",
      "Ready for Level 1. Type 'whoami' below and press Enter (or press Tab to autocomplete)."
    )
  );
  const [cadetInput, setCadetInput] = useState("");
  const [cadetEnteredCommands, setCadetEnteredCommands] = useState([]);
  const [cadetHistoryPointer, setCadetHistoryPointer] = useState(-1);
  const [cadetShowHint, setCadetShowHint] = useState(false);
  const [cadetPath, setCadetPath] = useState("/home/investigator");
  const [cadetUser, setCadetUser] = useState("investigator");
  const [cadetNanoSession, setCadetNanoSession] = useState(null);
  const [cadetLastCmd, setCadetLastCmd] = useState("");
  const cadetViewportRef = useRef(null);
  const cadetInputRef = useRef(null);

  // Case Missions State (only faculty-authored missions — no pre-built defaults)
  const [caseMissions, setCaseMissions] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showMissionsList, setShowMissionsList] = useState(true);
  const [commandInput, setCommandInput] = useState("");
  const [terminalHistory, setTerminalHistory] = useState(() => createRealTtyBootHistory("pts/0"));
  const [historyPointer, setHistoryPointer] = useState(-1);
  const [enteredCommands, setEnteredCommands] = useState([]);
  const [caseUser, setCaseUser] = useState("investigator");
  const [caseNanoSession, setCaseNanoSession] = useState(null);
  const [caseNotesFiles, setCaseNotesFiles] = useState({});
  const [userFlagInput, setUserFlagInput] = useState("");
  const [flagFeedback, setFlagFeedback] = useState(null);
  const lastCaseTabRef = useRef({ caseId: null, value: null });
  const [completedCases, setCompletedCases] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("cdi409_completed_cases");
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return {};
  });
  const [studentSubmissionsByCase, setStudentSubmissionsByCase] = useState({});
  const [caseSteps, setCaseSteps] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("cdi409_case_steps");
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return {};
  });
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [sessionCode, setSessionCode] = useState("DFIR-RJRQ-HYB2");

  // Shared Virtual Filesystem State (used by Terminal Guide & Terminal Sandbox)
  const [vfs, setVfs] = useState(INITIAL_VFS);

  const terminalViewportRef = useRef(null);
  const inputRef = useRef(null);

  const selectCaseDocket = useCallback((nextCase) => {
    setSelectedCase(nextCase);
    setUserFlagInput("");
    setFlagFeedback(null);
    setCommandInput("");
    setEnteredCommands([]);
    setHistoryPointer(-1);
    setCaseUser("investigator");
    setCaseNanoSession(null);
    lastCaseTabRef.current = { caseId: null, value: null };
    if (nextCase) {
      setSessionCode(generateFreshSessionCode());
      setTerminalHistory(createRealTtyBootHistory("pts/0"));
    } else {
      setTerminalHistory(createRealTtyBootHistory("pts/0"));
    }
  }, []);

  const markStepDone = useCallback((caseId, stepIndex) => {
    setCaseSteps((prev) => {
      if (prev[caseId]?.[stepIndex]) return prev;
      const next = { ...prev, [caseId]: { ...(prev[caseId] || {}), [stepIndex]: true } };
      if (typeof window !== "undefined") {
        localStorage.setItem("cdi409_case_steps", JSON.stringify(next));
      }
      return next;
    });
  }, []);

  // Load this student's CTF/Case Mission submissions from Supabase + local cache
  useEffect(() => {
    let isMounted = true;
    const sid = resolvedStudent.studentId;

    const applySubmissionsList = (list = []) => {
      const byCase = {};
      const solvedMap = {};
      (list || []).forEach((rec) => {
        if (!rec?.caseId) return;
        if (sid !== "guest-student" && rec.studentId !== sid) return;
        byCase[rec.caseId] = rec;
        if (rec.status === "solved") solvedMap[rec.caseId] = true;
      });
      setStudentSubmissionsByCase(byCase);
      if (sid !== "guest-student") {
        setCompletedCases(solvedMap);
      } else if (Object.keys(solvedMap).length > 0) {
        setCompletedCases((prev) => ({ ...prev, ...solvedMap }));
      }
    };

    fetchStudentCaseSubmissions(sid)
      .then(({ submissions }) => {
        if (isMounted) applySubmissionsList(submissions);
      })
      .catch(() => {
        // Graceful offline fallback
      });

    const unsubSubmissions = subscribeToForensicCaseSubmissions((allLocal) => {
      if (isMounted) applySubmissionsList(allLocal);
    });

    return () => {
      isMounted = false;
      unsubSubmissions();
    };
  }, [resolvedStudent.studentId]);

  // Load dynamic cases authored by instructors / admin
  useEffect(() => {
    let isMounted = true;
    fetchForensicCases().then((loaded) => {
      if (isMounted && Array.isArray(loaded)) {
        setCaseMissions(loaded);
        setSelectedCase((prev) => {
          const match = loaded.find((c) => c.id === prev?.id);
          return match || loaded[0] || null;
        });
      }
    });

    const unsubscribe = subscribeToForensicCases((updated) => {
      if (isMounted && Array.isArray(updated)) {
        setCaseMissions(updated);
        setSelectedCase((prev) => {
          const match = updated.find((c) => c.id === prev?.id);
          return match || updated[0] || null;
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Auto-scroll active terminal viewport
  useEffect(() => {
    if (sandboxMode === "missions" && terminalViewportRef.current) {
      terminalViewportRef.current.scrollTop = terminalViewportRef.current.scrollHeight;
    } else if (sandboxMode === "cadet" && cadetViewportRef.current) {
      cadetViewportRef.current.scrollTop = cadetViewportRef.current.scrollHeight;
    }
  }, [terminalHistory, cadetHistory, sandboxMode]);

  // Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isFullScreen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullScreen]);

  // Helper: does typed command match a step's hint? (tolerant of quotes and /evidence/ prefix)
  const commandMatchesHint = (cmd, hint) => {
    if (!cmd || !hint) return false;
    const norm = (s) =>
      s
        .toLowerCase()
        .replace(/["']/g, "")
        .replace(/\/evidence\//g, "")
        .replace(/\s+/g, " ")
        .trim();
    const c = norm(cmd);
    const h = norm(hint);
    if (c === h || c.includes(h) || h.includes(c)) return true;
    const hintTokens = h.split(/\s+/).filter((t) => t.length > 1);
    if (hintTokens.length === 0) return false;
    const hits = hintTokens.filter((t) => c.includes(t)).length;
    return c.split(/\s+/)[0] === hintTokens[0] && hits / hintTokens.length >= 0.6;
  };

  const handleSuccessFlag = useCallback(
    (c, submittedFlagText = "", commandsList = []) => {
      const alreadySolved = Boolean(completedCases[c.id]);
      setCompletedCases((prev) => {
        const next = { ...prev, [c.id]: true };
        if (typeof window !== "undefined" && resolvedStudent.studentId === "guest-student") {
          localStorage.setItem("cdi409_completed_cases", JSON.stringify(next));
        }
        return next;
      });
      (c.tasks || []).forEach((_, i) => markStepDone(c.id, i));

      // Persist separate CTF/Practicum score, XP & command audit log for Faculty tracking
      saveForensicCaseSolve({
        ...resolvedStudent,
        caseItem: c,
        submittedFlag: submittedFlagText || c.flagSolution || "",
        commandsUsed: commandsList
      })
        .then((res) => {
          if (res?.record) {
            setStudentSubmissionsByCase((prev) => ({
              ...prev,
              [c.id]: res.record
            }));
          }
        })
        .catch(() => {
          // Local cache already saved inside service
        });

      if (alreadySolved) return;
      if (onAwardXP) onAwardXP(c.xpReward);
      if (onAwardBadge) onAwardBadge(c.badgeName);
    },
    [completedCases, markStepDone, onAwardXP, onAwardBadge, resolvedStudent]
  );

  const parseCaseCommand = (fullCmd, cmd, currentCase, sessionHistory = []) => {
    const tokens = fullCmd.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cleanTokens = tokens.map((t) => t.replace(/^["']|["']$/g, ""));
    const args = cleanTokens.slice(1);
    const flags = new Set();
    const positional = [];
    args.forEach((a) => {
      if (a.startsWith("-") && a.length > 1 && !/^-\d+$/.test(a)) {
        for (let i = 1; i < a.length; i++) flags.add(a[i]);
      } else {
        positional.push(a);
      }
    });

    if (cmd === "clear" || cmd === "reset") {
      return { type: "clear", text: "" };
    }

    if (cmd === "help") {
      return {
        type: "output",
        text: `Kali Linux & DFIR utilities:
  Files & Notes:  ls [-la|-lh]  cat/less [-n]  head/tail [-n N]  nano <file>  touch  cp  mv  rm
  Search & Hash:  grep [-invcr]  wc [-l|-w|-c]  strings  xxd  file  stat  sha256sum  md5sum  b2sum
  Networking:     ifconfig  ip [a|r|n]  ipconfig [/all]  netstat  ss  arp  route  ping  traceroute
                  dig  nslookup  host  whois  nmap  nc  curl  wget  ufw  iptables  macchanger
  Forensics:      volatility  tshark  tcpdump  capinfos  mmls  fls  fsstat  icat  foremost  yara
                  exiftool  binwalk  reg-query  prefetch-dump  mft-compare  evtx-dump  sqlite3
  System & Priv:  sudo su  su  exit  whoami  id  uname -a  lsb_release  hostnamectl  lsusb  lsblk
                  fdisk  blkid  mount  df  free  ps  pstree  top  systemctl  journalctl  dmesg  w  last
  Case & Law:     statute <law>  warrant-check  npc-check  tasks  submit <flag>  history  clear`
      };
    }

    if (cmd === "man") {
      const topic = (positional[0] || "").toLowerCase();
      if (!topic) return { type: "error", text: "What manual page do you want?" };
      return {
        type: "output",
        text: `${topic.toUpperCase()}(1)\n\nNAME\n       ${topic} - Kali forensic workstation utility\n\nSYNOPSIS\n       ${topic} [OPTION]... [FILE]...`
      };
    }

    if (cmd === "tasks") {
      return {
        type: "output",
        text: (currentCase.tasks || []).map((t, i) => `  [${i + 1}] ${t.label}`).join("\n")
      };
    }

    if (cmd === "sudo" || cmd === "su") {
      if (cmd === "su" || args[0] === "su" || args[0] === "-i" || args[0] === "-s") {
        setCaseUser("root");
        return null;
      }
      if (args.length > 0) {
        const subCmdStr = args.join(" ");
        const subMain = (args[0] || "").toLowerCase();
        return parseCaseCommand(subCmdStr, subMain, currentCase, sessionHistory);
      }
      return { type: "error", text: "usage: sudo [-i | -s] command" };
    }

    if (cmd === "exit" || cmd === "logout") {
      if (caseUser === "root") {
        setCaseUser("investigator");
        return { type: "output", text: "exit" };
      }
      return { type: "output", text: "logout" };
    }

    if (cmd === "whoami") return { type: "output", text: caseUser };
    if (cmd === "hostname") return { type: "output", text: "fsuu-forensics" };
    if (cmd === "id") {
      if (caseUser === "root") {
        return { type: "output", text: "uid=0(root) gid=0(root) groups=0(root)" };
      }
      return {
        type: "output",
        text: "uid=1000(investigator) gid=1000(investigator) groups=1000(investigator),4(adm),27(sudo),108(wireshark)"
      };
    }
    if (cmd === "uname") {
      if (flags.has("a")) {
        return {
          type: "output",
          text: "Linux fsuu-forensics 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC Kali 6.8.0-1kali1 (2026-03-01) x86_64 GNU/Linux"
        };
      }
      if (flags.has("r")) return { type: "output", text: "6.8.0-kali1-amd64" };
      if (flags.has("n")) return { type: "output", text: "fsuu-forensics" };
      if (flags.has("m")) return { type: "output", text: "x86_64" };
      return { type: "output", text: "Linux" };
    }
    if (cmd === "date") return { type: "output", text: new Date().toUTCString() };
    if (cmd === "echo") return { type: "output", text: args.join(" ") };
    if (cmd === "history") {
      if (sessionHistory.length === 0) return null;
      return {
        type: "output",
        text: sessionHistory.map((c, idx) => `${String(idx + 1).padStart(5)}  ${c}`).join("\n")
      };
    }

    if (cmd === "pwd") {
      return { type: "output", text: `/evidence/${currentCase.id}` };
    }

    if (cmd === "cd") {
      const target = positional[0];
      if (!target || target === "." || target === `/evidence/${currentCase.id}` || target === `/evidence/${currentCase.id}/`) {
        return null;
      }
      if (target === ".." || target === "/evidence" || target === "~") {
        return { type: "error", text: `cd: restricted to active evidence mount /evidence/${currentCase.id}` };
      }
      return { type: "error", text: `cd: no such file or directory: ${target}` };
    }

    if (cmd === "submit") {
      const submitted = args.join("");
      if (!submitted) return { type: "error", text: "usage: submit FLAG{...}" };
      if (normalizeAnswer(submitted) === normalizeAnswer(currentCase.flagSolution)) {
        const already = completedCases[currentCase.id];
        handleSuccessFlag(currentCase, submitted, sessionHistory);
        return {
          type: "output",
          text: already
            ? `[OK] Verified (${currentCase.caseCode} already completed).`
            : `[OK] Proof verified. +${currentCase.xpReward} XP · Badge unlocked: ${currentCase.badgeName} · CTF Score recorded.`
        };
      }
      recordWrongCaseAttempt({
        ...resolvedStudent,
        caseItem: currentCase,
        submittedFlag: submitted,
        commandsUsed: sessionHistory
      }).catch(() => {});
      return {
        type: "error",
        text: `submit: invalid proof flag`
      };
    }

    // Parse custom case terminal specification (supports structured per-command outputs + legacy plain text)
    const spec = parseCaseTerminalSpec(currentCase.simulatedOutput, currentCase.hintCommands);
    const hasCustomSpec = Boolean(spec.isStructured || (spec.fallbackOutput && spec.fallbackOutput.trim()));
    const caseFiles =
      spec.files && spec.files.length > 0
        ? spec.files
        : [
            { name: "case_exhibit.log", perms: "-r--r--r--", size: 4096 },
            { name: "chain_of_custody_receipt.txt", perms: "-r--r--r--", size: 1240 }
          ];

    const fmtHuman = (b = 0) => {
      if (b >= 1073741824) return `${(b / 1073741824).toFixed(1)}G`;
      if (b >= 1048576) return `${(b / 1048576).toFixed(1)}M`;
      if (b >= 1024) return `${(b / 1024).toFixed(1)}K`;
      return `${b}`;
    };

    const activeNotes = caseNotesFiles[currentCase.id] || {};
    const noteFileEntries = Object.entries(activeNotes).map(([name, content]) => ({
      name,
      perms: "-rw-r--r--",
      owner: caseUser,
      size: (content || "").length,
      isNote: true
    }));
    const allCaseEntries = [
      ...caseFiles.map((f) => ({ ...f, owner: "root", isNote: false })),
      ...noteFileEntries.filter((nf) => !caseFiles.some((cf) => cf.name.toLowerCase() === nf.name.toLowerCase()))
    ];

    const normalizeExhibitName = (rawArg = "") =>
      String(rawArg)
        .replace(/^\/evidence\/[^/]+\//i, "")
        .replace(/^\/evidence\//i, "")
        .replace(/^\/home\/investigator\//i, "")
        .replace(/^~\//, "")
        .replace(/^\.\//, "")
        .trim();

    // 0b. Examiner Workspace File Commands (nano / vi / touch / rm / cp / mv / echo redirection)
    if (cmd === "nano" || cmd === "pico" || cmd === "vim" || cmd === "vi") {
      const targetArg = positional[0] || "case_notes.txt";
      const cleanName = normalizeExhibitName(targetArg) || "case_notes.txt";
      const isReadOnlyExhibit = caseFiles.some((f) => f.name.toLowerCase() === cleanName.toLowerCase());
      if (isReadOnlyExhibit) {
        const exhibitEntry = (spec.commandOutputs || []).find((entry) =>
          String(entry.command || "").toLowerCase().includes(cleanName.toLowerCase())
        );
        return {
          type: "nano",
          filename: cleanName,
          filePath: `/evidence/${currentCase.id}/${cleanName}`,
          content: exhibitEntry?.output || spec.fallbackOutput || "",
          isNew: false,
          readOnly: true
        };
      }
      const existingNote = activeNotes[cleanName];
      return {
        type: "nano",
        filename: cleanName,
        filePath: cleanName,
        content: existingNote !== undefined ? existingNote : "",
        isNew: existingNote === undefined,
        readOnly: false
      };
    }

    if (cmd === "touch") {
      if (positional.length === 0) return { type: "error", text: "touch: missing file operand" };
      for (const t of positional) {
        const cleanName = normalizeExhibitName(t);
        if (caseFiles.some((f) => f.name.toLowerCase() === cleanName.toLowerCase())) {
          return { type: "error", text: `touch: cannot touch '${t}': Read-only file system` };
        }
        setCaseNotesFiles((prev) => {
          const map = { ...(prev[currentCase.id] || {}) };
          if (map[cleanName] === undefined) map[cleanName] = "";
          return { ...prev, [currentCase.id]: map };
        });
      }
      return null;
    }

    if (cmd === "rm") {
      if (positional.length === 0) return { type: "error", text: "rm: missing operand" };
      for (const t of positional) {
        const cleanName = normalizeExhibitName(t);
        if (caseFiles.some((f) => f.name.toLowerCase() === cleanName.toLowerCase())) {
          return { type: "error", text: `rm: cannot remove '${t}': Read-only file system` };
        }
        if (activeNotes[cleanName] === undefined) {
          if (!flags.has("f")) return { type: "error", text: `rm: cannot remove '${t}': No such file or directory` };
          continue;
        }
        setCaseNotesFiles((prev) => {
          const map = { ...(prev[currentCase.id] || {}) };
          delete map[cleanName];
          return { ...prev, [currentCase.id]: map };
        });
      }
      return null;
    }

    if (cmd === "cp" || cmd === "mv") {
      if (positional.length < 2) return { type: "error", text: `${cmd}: missing destination file operand` };
      const srcName = normalizeExhibitName(positional[0]);
      const dstName = normalizeExhibitName(positional[1]);
      if (caseFiles.some((f) => f.name.toLowerCase() === dstName.toLowerCase())) {
        return { type: "error", text: `${cmd}: cannot overwrite '${positional[1]}': Read-only file system` };
      }
      const srcIsExhibit = caseFiles.some((f) => f.name.toLowerCase() === srcName.toLowerCase());
      if (cmd === "mv" && srcIsExhibit) {
        return { type: "error", text: `mv: cannot move '${positional[0]}': Read-only file system` };
      }
      let srcContent = activeNotes[srcName];
      if (srcContent === undefined && srcIsExhibit) {
        const ex = (spec.commandOutputs || []).find((entry) =>
          String(entry.command || "").toLowerCase().includes(srcName.toLowerCase())
        );
        srcContent = ex?.output || spec.fallbackOutput || "";
      }
      if (srcContent === undefined) {
        return { type: "error", text: `${cmd}: cannot stat '${positional[0]}': No such file or directory` };
      }
      setCaseNotesFiles((prev) => {
        const map = { ...(prev[currentCase.id] || {}) };
        map[dstName] = srcContent;
        if (cmd === "mv") delete map[srcName];
        return { ...prev, [currentCase.id]: map };
      });
      return null;
    }

    // 1. Dynamic `ls` / `dir` showing this case's evidence exhibits + investigator note files
    if (cmd === "ls" || cmd === "dir") {
      const isLong = flags.has("l");
      const isAll = flags.has("a");
      const isHuman = flags.has("h");
      const isOne = flags.has("1");

      if (!isLong) {
        const names = [
          ...(isAll ? [".", ".."] : []),
          ...allCaseEntries.map((f) => f.name)
        ];
        return {
          type: "output",
          isLs: true,
          text: names.join(isOne ? "\n" : "  ")
        };
      }

      const lines = [`total ${allCaseEntries.length * 4}`];
      if (isAll) {
        lines.push(`drwxr-xr-x 2 root root ${isHuman ? "4.0K".padStart(6) : "4096".padStart(10)} Oct 12 23:20 .`);
        lines.push(`drwxr-xr-x 4 root root ${isHuman ? "4.0K".padStart(6) : "4096".padStart(10)} Oct 12 23:20 ..`);
      }
      allCaseEntries.forEach((f) => {
        const perms = f.perms || "-r--r--r--";
        const own = f.owner || "root";
        const sz = isHuman
          ? fmtHuman(f.size || 0).padStart(6, " ")
          : String(f.size || 0).padStart(10, " ");
        lines.push(`${perms} 1 ${own} ${own} ${sz} Oct 12 23:25 ${f.name}`);
      });
      return {
        type: "output",
        isLs: true,
        text: lines.join("\n")
      };
    }

    const normCmd = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/["']/g, "")
        .replace(/\/evidence\/[^/\s]+\//g, "")
        .replace(/\/evidence\//g, "")
        .replace(/\s+/g, " ")
        .trim();

    const findCaseFileOutput = (fileArgRaw) => {
      const cleanName = (fileArgRaw || "")
        .replace(/^\/evidence\/[^/]+\//i, "")
        .replace(/^\/evidence\//i, "")
        .replace(/^\.\//, "")
        .toLowerCase();
      if (!cleanName || !spec.commandOutputs?.length) return null;
      return (
        spec.commandOutputs.find((entry) => {
          const eNorm = normCmd(entry.command);
          return eNorm.includes(cleanName) && (eNorm.startsWith("cat ") || eNorm.startsWith("head ") || eNorm.startsWith("tail ") || eNorm.startsWith("parse-"));
        }) ||
        spec.commandOutputs.find((entry) => normCmd(entry.command).includes(cleanName)) ||
        null
      );
    };

    // 2. Structured Per-Command Matching (highest priority)
    if (spec.commandOutputs && spec.commandOutputs.length > 0) {
      const typedNorm = normCmd(fullCmd);

      // 2a. Exact normalized match
      const exactEntry = spec.commandOutputs.find((entry) => normCmd(entry.command) === typedNorm);
      if (exactEntry) {
        return {
          type: "output",
          text: exactEntry.output
        };
      }

      // 2b. Fuzzy match against configured step commands
      const fuzzyEntry = spec.commandOutputs.find((entry) => commandMatchesHint(fullCmd, entry.command));
      if (fuzzyEntry) {
        return {
          type: "output",
          text: fuzzyEntry.output
        };
      }
    }

    // 2c. Live `grep` filtering against investigator notes or any exhibit in `commandOutputs` (silent on no matches)
    if (cmd === "grep") {
      const pattern = positional[0] || "";
      const fileArg = positional[1] || "";

      if (!pattern) return { type: "error", text: "Usage: grep [OPTION]... PATTERNS [FILE]..." };
      if (!fileArg) return { type: "error", text: "grep: missing file operand" };

      const cleanNoteName = normalizeExhibitName(fileArg);
      const noteText = activeNotes[cleanNoteName];
      const matchingFileEntry =
        noteText !== undefined
          ? { output: noteText }
          : findCaseFileOutput(fileArg) || (hasCustomSpec && spec.fallbackOutput ? { output: spec.fallbackOutput } : null);
      if (!matchingFileEntry) {
        return { type: "error", text: `grep: ${fileArg}: No such file or directory` };
      }
      const matched = [];
      matchingFileEntry.output.split("\n").forEach((line, idx) => {
        let hit = flags.has("i")
          ? line.toLowerCase().includes(pattern.toLowerCase())
          : line.includes(pattern);
        if (flags.has("v")) hit = !hit;
        if (hit) matched.push(flags.has("n") ? `${idx + 1}:${line}` : line);
      });
      if (flags.has("c")) return { type: "output", text: String(matched.length) };
      return matched.length > 0 ? { type: "output", text: matched.join("\n") } : null;
    }

    // 2d. Support `cat`/`less`/`more` (-n), `head` (-n N), `tail` (-n N), `wc`, `strings`, `xxd`, `file`, `stat` on case exhibits & investigator notes
    if (cmd === "cat" || cmd === "less" || cmd === "more" || cmd === "head" || cmd === "tail" || cmd === "wc" || cmd === "strings" || cmd === "xxd" || cmd === "hexdump" || cmd === "file" || cmd === "stat") {
      let lineCount = 10;
      const filesArgList = [];
      for (let i = 0; i < args.length; i++) {
        if ((cmd === "head" || cmd === "tail") && args[i] === "-n" && args[i + 1] !== undefined) {
          lineCount = Math.max(0, parseInt(args[++i], 10) || 10);
        } else if ((cmd === "head" || cmd === "tail") && /^-\d+$/.test(args[i])) {
          lineCount = Math.max(0, parseInt(args[i].slice(1), 10) || 10);
        } else if (!args[i].startsWith("-")) {
          filesArgList.push(args[i]);
        }
      }
      const targetArg = filesArgList[0];
      if (!targetArg) return { type: "error", text: `${cmd}: missing file operand` };

      const cleanName = normalizeExhibitName(targetArg);
      const noteText = activeNotes[cleanName];
      const fileMeta = allCaseEntries.find((f) => f.name.toLowerCase() === cleanName.toLowerCase());
      const fileEntry =
        noteText !== undefined
          ? { output: noteText }
          : findCaseFileOutput(targetArg) || (fileMeta && hasCustomSpec && spec.fallbackOutput ? { output: spec.fallbackOutput } : null);

      if (!fileMeta && !fileEntry) {
        return { type: "error", text: `${cmd}: ${targetArg}: No such file or directory` };
      }

      if (cmd === "file") {
        const lower = cleanName.toLowerCase();
        if (lower.endsWith(".pcap")) return { type: "output", text: `${targetArg}: tcpdump capture file (little-endian) - version 2.4` };
        if (lower.endsWith(".raw") || lower.endsWith(".dd")) return { type: "output", text: `${targetArg}: data (forensic raw image)` };
        if (lower.endsWith(".sqlite") || lower.endsWith(".db")) return { type: "output", text: `${targetArg}: SQLite 3.x database` };
        return { type: "output", text: `${targetArg}: UTF-8 Unicode text` };
      }

      if (cmd === "stat") {
        const sz = fileMeta?.size ?? fileEntry?.output?.length ?? 2048;
        return {
          type: "output",
          text: `  File: ${targetArg}
  Size: ${String(sz).padEnd(10)} Blocks: ${Math.ceil(sz / 512)}          IO Block: 4096   regular file
Access: (${fileMeta?.isNote ? "0644" : "0444"}/${fileMeta?.perms || "-r--r--r--"})  Uid: ( ${fileMeta?.isNote ? "1000/investigator" : "   0/    root"})   Gid: ( ${fileMeta?.isNote ? "1000/investigator" : "   0/    root"})
Modify: 2026-10-12 23:25:00.000000000 +0800`
        };
      }

      const content = fileEntry?.output || "";
      if (cmd === "wc") {
        const l = content ? content.split("\n").length : 0;
        const w = content.trim() ? content.trim().split(/\s+/).length : 0;
        const c = fileMeta?.size ?? content.length;
        if (flags.has("l") && !flags.has("w") && !flags.has("c")) return { type: "output", text: `${l} ${targetArg}` };
        if (flags.has("w") && !flags.has("l") && !flags.has("c")) return { type: "output", text: `${w} ${targetArg}` };
        if (flags.has("c") && !flags.has("l") && !flags.has("w")) return { type: "output", text: `${c} ${targetArg}` };
        return { type: "output", text: ` ${l}  ${w} ${c} ${targetArg}` };
      }
      if (cmd === "xxd" || cmd === "hexdump") {
        return { type: "output", text: formatCaseHexDump(content, 512) };
      }
      if (cmd === "strings") {
        return { type: "output", text: content.split("\n").filter((l) => /[ -~]{4,}/.test(l)).join("\n") };
      }
      if (cmd === "head") {
        return { type: "output", text: content.split("\n").slice(0, lineCount).join("\n") };
      }
      if (cmd === "tail") {
        const allLines = content.split("\n");
        return { type: "output", text: allLines.slice(Math.max(0, allLines.length - lineCount)).join("\n") };
      }
      if (flags.has("n")) {
        return {
          type: "output",
          text: content.split("\n").map((line, idx) => `${String(idx + 1).padStart(6)}\t${line}`).join("\n")
        };
      }
      return { type: "output", text: content };
    }

    // 3. Universal Cryptographic Hash (authentic raw format; checks exhibits + investigator notes)
    if (cmd === "sha256sum" || cmd === "md5sum" || cmd === "sha1sum" || cmd === "b2sum") {
      const target = positional[0];
      if (!target) return { type: "error", text: `${cmd}: missing file operand` };
      const cleanName = normalizeExhibitName(target);
      const isNote = activeNotes[cleanName] !== undefined;
      const known = isNote || caseFiles.some((f) => f.name.toLowerCase() === cleanName.toLowerCase());
      if (!known && spec.files?.length > 0) {
        return { type: "error", text: `${cmd}: ${target}: No such file or directory` };
      }
      const seed = isNote ? `note:${cleanName}:${activeNotes[cleanName]}` : `${currentCase.id}:${cleanName}`;
      let h1 = 0x811c9dc5;
      for (let i = 0; i < seed.length; i++) {
        h1 ^= seed.charCodeAt(i);
        h1 = Math.imul(h1, 0x01000193);
      }
      const hexBlock = Math.abs(h1).toString(16).padStart(8, "0");
      const fullHex = `${hexBlock}7ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200${hexBlock}`;
      const hash = cmd === "md5sum" ? fullHex.slice(0, 32) : cmd === "sha1sum" ? fullHex.slice(0, 40) : fullHex;
      return {
        type: "output",
        text: `${hash}  ${target}`
      };
    }

    // 4. Universal Kali Linux Network, System, Process, SleuthKit & DFIR Utilities inside Case Missions
    const universalShellCmds = new Set([
      "ifconfig", "ipconfig", "ip", "route", "netstat", "ss", "arp", "ping", "traceroute", "tracert",
      "whois", "dig", "nslookup", "host", "nmap", "nc", "netcat", "curl", "wget",
      "ufw", "iptables", "macchanger",
      "lsb_release", "hostnamectl", "lsusb", "lspci", "blkid", "fdisk", "lsblk", "mount",
      "ps", "pstree", "top", "htop", "df", "free", "uptime", "dmesg", "lscpu", "du",
      "w", "who", "last", "systemctl", "service", "journalctl",
      "env", "cal", "seq", "which", "whereis", "type", "basename", "dirname", "realpath", "base64",
      "mmls", "fls", "fsstat", "icat", "foremost", "scalpel", "yara", "capinfos", "autopsy",
      "volatility", "vol", "tshark", "tcpdump", "pcap-info", "binwalk", "exiftool",
      "reg-query", "prefetch-dump", "mft-compare", "mft-dump", "evtx-dump",
      "statute", "warrant-check", "npc-check", "chain-of-custody", "neofetch", "kali", "dragon"
    ]);
    if (universalShellCmds.has(cmd)) {
      const lookupRes = executePlaygroundCommand(fullCmd, `/evidence/${currentCase.id}`, () => {}, vfs, () => {}, {
        rawMode: true,
        user: caseUser
      });
      if (lookupRes && lookupRes.type !== "error") {
        return lookupRes;
      }
    }

    // 5. Legacy/Custom plain-text `simulatedOutput` fallback
    if (hasCustomSpec && spec.fallbackOutput) {
      const isHintMatch = (currentCase.hintCommands || []).some((h) => commandMatchesHint(fullCmd, h));
      const allowedTools = [
        "cat", "head", "tail", "grep", "strings", "sqlite3", "parse-eml", "parse-gpx",
        "tshark", "pcap-info", "volatility", "vol", "reg-query", "prefetch-dump",
        "mft-compare", "whois", "statute-check", "exiftool", "file"
      ];
      if (isHintMatch || allowedTools.includes(cmd)) {
        return {
          type: "output",
          text: spec.fallbackOutput
        };
      }
    }

    return {
      type: "error",
      text: `zsh: command not found: ${cmd}`
    };
  };

  // Run a single Case Mission pipeline (supports `cmd | grep | head | wc -l` like a real Linux shell)
  const runCasePipeline = (pipelineStr, currentCase, sessionHistory) => {
    const stages = [];
    let cur = "";
    let q = null;
    for (let i = 0; i < pipelineStr.length; i++) {
      const ch = pipelineStr[i];
      if (q) {
        if (ch === q) q = null;
        cur += ch;
      } else if (ch === "'" || ch === '"') {
        q = ch;
        cur += ch;
      } else if (ch === "|" && pipelineStr[i + 1] !== "|" && pipelineStr[i - 1] !== "|") {
        if (cur.trim()) stages.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) stages.push(cur.trim());

    if (stages.length === 0) return null;
    const baseCmd = stages[0];
    const mainToken = (baseCmd.split(/\s+/)[0] || "").toLowerCase();
    let res = parseCaseCommand(baseCmd, mainToken, currentCase, sessionHistory);
    if (!res || res.type === "error" || res.type === "clear" || res.type === "nano") return res;

    for (let i = 1; i < stages.length; i++) {
      res = applyCasePipeStage(stages[i], res.text || "");
      if (!res || res.type === "error") return res;
    }
    return res;
  };

  // Execute a command in the active case terminal (supports ; and && chaining, pipes, > redirection, nano, blank Enter)
  const runCaseCommand = (rawInput) => {
    if (!selectedCase) return;
    const rawCmd = (rawInput || "").trim();
    const casePath = `/evidence/${selectedCase.id}`;
    lastCaseTabRef.current = { caseId: null, value: null };

    // Blank Enter echoes an empty prompt line, just like real zsh/bash
    if (!rawCmd) {
      setTerminalHistory((prev) => [
        ...prev,
        { type: "prompt", user: caseUser, host: "fsuu-forensics", path: casePath, command: "" }
      ]);
      setCommandInput("");
      return;
    }

    const updatedHistory = [...enteredCommands, rawCmd];
    setEnteredCommands(updatedHistory);
    setHistoryPointer(-1);

    // Handle output redirection (`cmd > notes.txt` or `cmd >> notes.txt`) into examiner notes
    const redirMatch = rawCmd.match(/^(.*?)\s*(>>?)\s*([^\s"'|;]+)$/);
    if (redirMatch && redirMatch[1].trim() && redirMatch[3].trim()) {
      const leftPart = redirMatch[1].trim();
      const isAppend = redirMatch[2] === ">>";
      const targetName = redirMatch[3]
        .trim()
        .replace(/^\/evidence\/[^/]+\//i, "")
        .replace(/^\/evidence\//i, "")
        .replace(/^\.\//, "");
      const spec = parseCaseTerminalSpec(selectedCase.simulatedOutput, selectedCase.hintCommands);
      const isReadOnly = (spec.files || []).some((f) => f.name.toLowerCase() === targetName.toLowerCase());
      if (isReadOnly) {
        setTerminalHistory((prev) => [
          ...prev,
          { type: "prompt", user: caseUser, host: "fsuu-forensics", path: casePath, command: rawCmd },
          { type: "error", text: `zsh: read-only file system: ${redirMatch[3].trim()}` }
        ]);
        setCommandInput("");
        return;
      }
      const leftRes = runCasePipeline(leftPart, selectedCase, updatedHistory);
      if (leftRes?.type === "error") {
        setTerminalHistory((prev) => [
          ...prev,
          { type: "prompt", user: caseUser, host: "fsuu-forensics", path: casePath, command: rawCmd },
          leftRes
        ]);
        setCommandInput("");
        return;
      }
      const outText = leftRes?.text || "";
      setCaseNotesFiles((prev) => {
        const map = { ...(prev[selectedCase.id] || {}) };
        map[targetName] = isAppend && map[targetName] ? `${map[targetName]}\n${outText}` : outText;
        return { ...prev, [selectedCase.id]: map };
      });
      setTerminalHistory((prev) => [
        ...prev,
        { type: "prompt", user: caseUser, host: "fsuu-forensics", path: casePath, command: rawCmd }
      ]);
      setCommandInput("");
      return;
    }

    // Split on unquoted ; or &&
    const segments = [];
    let segCur = "";
    let segQ = null;
    for (let i = 0; i < rawCmd.length; i++) {
      const ch = rawCmd[i];
      if (segQ) {
        if (ch === segQ) segQ = null;
        segCur += ch;
      } else if (ch === "'" || ch === '"') {
        segQ = ch;
        segCur += ch;
      } else if (ch === ";") {
        if (segCur.trim()) segments.push({ cmd: segCur.trim(), op: ";" });
        segCur = "";
      } else if (ch === "&" && rawCmd[i + 1] === "&") {
        if (segCur.trim()) segments.push({ cmd: segCur.trim(), op: "&&" });
        segCur = "";
        i++;
      } else {
        segCur += ch;
      }
    }
    if (segCur.trim()) segments.push({ cmd: segCur.trim(), op: null });

    let finalResult = null;
    const outputChunks = [];
    let anyLs = false;
    let lastFailed = false;

    for (let i = 0; i < segments.length; i++) {
      if (i > 0 && segments[i - 1].op === "&&" && lastFailed) continue;
      const segRes = runCasePipeline(segments[i].cmd, selectedCase, updatedHistory);
      if (segRes?.type === "clear") {
        setTerminalHistory([]);
        setCommandInput("");
        return;
      }
      if (segRes?.type === "nano") {
        setTerminalHistory((prev) => [
          ...prev,
          { type: "prompt", user: caseUser, host: "fsuu-forensics", path: casePath, command: rawCmd }
        ]);
        setCommandInput("");
        setCaseNanoSession(segRes);
        return;
      }
      lastFailed = Boolean(segRes && segRes.type === "error");
      finalResult = segRes;
      if (segRes?.isLs) anyLs = true;
      if (segRes && segRes.text !== undefined && segRes.text !== "") {
        outputChunks.push(segRes.text);
      }

      // Silently mark matching investigation objectives done when the student runs the right command
      if (segRes && segRes.type !== "error") {
        const hints = selectedCase.hintCommands || [];
        const taskCount = (selectedCase.tasks || []).length;
        hints.forEach((h, idx) => {
          if (idx < taskCount && commandMatchesHint(segments[i].cmd, h)) markStepDone(selectedCase.id, idx);
        });
        if (extractFlag(segRes.text)) {
          for (let idx = hints.length; idx < taskCount; idx++) markStepDone(selectedCase.id, idx);
        }
      }
    }

    const renderedResult =
      outputChunks.length > 0
        ? {
            type: lastFailed && outputChunks.length === 1 ? "error" : finalResult?.type || "output",
            isLs: segments.length === 1 && anyLs,
            text: outputChunks.join("\n")
          }
        : null;

    setTerminalHistory((prev) => [
      ...prev,
      {
        type: "prompt",
        user: caseUser,
        host: "fsuu-forensics",
        path: casePath,
        command: rawCmd
      },
      ...(renderedResult ? [renderedResult] : [])
    ]);
    setCommandInput("");
    inputRef.current?.focus();
  };

  // Real bash/zsh Tab completion for Case Missions (binaries + live case evidence filenames ONLY — never leaks hints)
  const handleCaseTabComplete = () => {
    if (!selectedCase) return;
    const raw = commandInput || "";
    const endsWithSpace = /\s$/.test(raw);
    const lastSpaceIdx = raw.lastIndexOf(" ");
    const isFirstWord = lastSpaceIdx === -1 && !endsWithSpace;

    let matches = [];
    let completed = raw;

    if (isFirstWord) {
      if (raw) {
        matches = CASE_SHELL_BINARIES.filter((c) => c.startsWith(raw)).sort();
        if (matches.length === 1) completed = matches[0] + " ";
        else if (matches.length > 1) {
          const lcp = longestCommonPrefixStr(matches);
          if (lcp.length > raw.length) completed = lcp;
        }
      }
    } else {
      const spec = parseCaseTerminalSpec(selectedCase.simulatedOutput, selectedCase.hintCommands);
      const exhibitNames = (
        spec.files && spec.files.length > 0
          ? spec.files
          : [{ name: "case_exhibit.log" }, { name: "chain_of_custody_receipt.txt" }]
      ).map((f) => f.name);
      const noteNames = Object.keys(caseNotesFiles[selectedCase.id] || {});
      const caseFileNames = Array.from(new Set([...exhibitNames, ...noteNames]));

      const tokenStart = endsWithSpace ? raw.length : lastSpaceIdx + 1;
      const prefix = raw.slice(tokenStart);
      const slashIdx = prefix.lastIndexOf("/");
      const dirPart = slashIdx === -1 ? "" : prefix.slice(0, slashIdx + 1);
      const basePrefix = slashIdx === -1 ? prefix : prefix.slice(slashIdx + 1);

      matches = caseFileNames.filter((name) => name.startsWith(basePrefix)).sort();
      if (matches.length === 1) {
        completed = raw.slice(0, tokenStart) + dirPart + matches[0] + " ";
      } else if (matches.length > 1) {
        const lcp = longestCommonPrefixStr(matches);
        if (lcp.length > basePrefix.length) {
          completed = raw.slice(0, tokenStart) + dirPart + lcp;
        }
      }
    }

    if (completed !== raw) {
      setCommandInput(completed);
      lastCaseTabRef.current = { caseId: selectedCase.id, value: completed };
      return;
    }

    if (matches.length > 1) {
      if (
        lastCaseTabRef.current.caseId === selectedCase.id &&
        lastCaseTabRef.current.value === raw
      ) {
        setTerminalHistory((prev) => [
          ...prev,
          {
            type: "prompt",
            user: "investigator",
            host: "fsuu-forensics",
            path: `/evidence/${selectedCase.id}`,
            command: raw
          },
          { type: "completions", items: matches }
        ]);
        lastCaseTabRef.current = { caseId: null, value: null };
      } else {
        lastCaseTabRef.current = { caseId: selectedCase.id, value: raw };
      }
    }
  };

  // Real Ctrl+C interrupt for Case Missions terminal
  const handleCaseInterrupt = () => {
    if (!selectedCase) return;
    lastCaseTabRef.current = { caseId: null, value: null };
    setTerminalHistory((prev) => [
      ...prev,
      {
        type: "prompt",
        user: "investigator",
        host: "fsuu-forensics",
        path: `/evidence/${selectedCase.id}`,
        command: commandInput,
        interrupted: true
      }
    ]);
    setCommandInput("");
    setHistoryPointer(-1);
  };

  const handleCaseCommandSubmit = (e) => {
    e.preventDefault();
    runCaseCommand(commandInput);
  };

  // Terminal Guide Command Runner
  const runCadetCommand = (rawCmd) => {
    const clean = (rawCmd || "").trim();
    if (!clean) return;

    const nextHist = [...cadetEnteredCommands, clean];
    setCadetEnteredCommands(nextHist);
    setCadetHistoryPointer(-1);
    setCadetLastCmd(clean);

    const formattedPath = formatPromptPath(cadetPath, cadetUser);
    const result = executePlaygroundCommand(clean, cadetPath, setCadetPath, vfs, setVfs, {
      user: cadetUser,
      commandHistory: nextHist,
      onUserChange: setCadetUser
    });

    if (result && result.type === "clear") {
      setCadetHistory([]);
      setCadetInput("");
      return;
    }

    if (result && result.type === "nano") {
      const isReadOnlyExhibit = String(result.filePath || "").startsWith("/evidence/");
      setCadetHistory((prev) => [
        ...prev,
        {
          type: "prompt",
          user: cadetUser,
          host: "fsuu-forensics",
          path: formattedPath,
          command: clean
        }
      ]);
      setCadetInput("");
      setCadetNanoSession({ ...result, readOnly: isReadOnlyExhibit });
      return;
    }

    const appended = [
      {
        type: "prompt",
        user: cadetUser,
        host: "fsuu-forensics",
        path: formattedPath,
        command: clean
      },
      ...(result ? [result] : [])
    ];

    // Check level fulfillment
    const currentLvl = LINUX_STUDENT_LEVELS[cadetLevelIndex];
    const normalizedCmd = clean.toLowerCase();
    const isLevelMatch = currentLvl.acceptableCommands.some(
      (c) =>
        normalizedCmd === c.toLowerCase() ||
        normalizedCmd.startsWith(c.toLowerCase()) ||
        normalizedCmd.includes(c.toLowerCase())
    );

    if (isLevelMatch && (!result || result.type !== "error")) {
      const alreadyDone = completedCadetLevels[currentLvl.id];
      if (!alreadyDone) {
        const nextCompleted = { ...completedCadetLevels, [currentLvl.id]: true };
        setCompletedCadetLevels(nextCompleted);
        if (typeof window !== "undefined") {
          localStorage.setItem("cdi409_cadet_completed_levels", JSON.stringify(nextCompleted));
        }
        if (onAwardXP) onAwardXP(currentLvl.xpReward);
        if (onAwardBadge) onAwardBadge(currentLvl.badgeName);

        appended.push({
          type: "success",
          text: `★ LEVEL ${currentLvl.levelNumber} ACCOMPLISHED! +${currentLvl.xpReward} XP Awarded · Badge Unlocked: ${currentLvl.badgeName}`
        });
      }
    }

    setCadetHistory((prev) => [...prev, ...appended]);
    setCadetInput("");
    cadetInputRef.current?.focus();
  };

  const handleCadetSubmit = (e) => {
    if (e) e.preventDefault();
    runCadetCommand(cadetInput);
  };

  // Arrow-key command history navigation helpers
  const makeHistoryKeyHandler = (commands, pointer, setPointer, setInput) => (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commands.length === 0) return;
      const nextPointer = pointer === -1 ? commands.length - 1 : Math.max(0, pointer - 1);
      setPointer(nextPointer);
      setInput(commands[nextPointer] || "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (pointer === -1) return;
      const nextPointer = pointer + 1;
      if (nextPointer >= commands.length) {
        setPointer(-1);
        setInput("");
      } else {
        setPointer(nextPointer);
        setInput(commands[nextPointer] || "");
      }
    }
  };

  const handleCaseKeyDown = makeHistoryKeyHandler(enteredCommands, historyPointer, setHistoryPointer, setCommandInput);
  const handleCadetKeyDown = makeHistoryKeyHandler(
    cadetEnteredCommands,
    cadetHistoryPointer,
    setCadetHistoryPointer,
    setCadetInput
  );

  const handleFlagSubmitDirect = (e) => {
    e.preventDefault();
    if (!userFlagInput.trim() || !selectedCase) return;

    const submittedText = userFlagInput.trim();
    if (normalizeAnswer(submittedText) === normalizeAnswer(selectedCase.flagSolution)) {
      const already = completedCases[selectedCase.id];
      handleSuccessFlag(selectedCase, submittedText, enteredCommands);
      setFlagFeedback({
        success: true,
        message: already
          ? "Correct! You already solved this case — your CTF score is already recorded."
          : `Case solved! Earned +${selectedCase.xpReward} XP (${selectedCase.badgeName}) — CTF score recorded for faculty tracking.`
      });
    } else {
      recordWrongCaseAttempt({
        ...resolvedStudent,
        caseItem: selectedCase,
        submittedFlag: submittedText,
        commandsUsed: enteredCommands
      }).catch(() => {});
      setFlagFeedback({
        success: false,
        message: "Not quite. Make sure you copied the whole code including FLAG{ and the closing }."
      });
    }
  };

  // Summary counts for header badges
  const cadetDoneCount = Object.keys(completedCadetLevels).length;
  const cadetProgressPct = Math.round((cadetDoneCount / LINUX_STUDENT_LEVELS.length) * 100);
  const cadetTotalXp = Object.keys(completedCadetLevels).reduce((acc, id) => {
    const l = LINUX_STUDENT_LEVELS.find((lvl) => lvl.id.toString() === id.toString());
    return acc + (l ? l.xpReward : 0);
  }, 0);
  const solvedCasesCount = caseMissions.filter((c) => completedCases[c.id]).length;

  return (
    <div
      className={`space-y-3 transition-all ${isFullScreen
          ? "fixed inset-0 z-50 bg-slate-100 p-3 sm:p-4 overflow-y-auto lg:overflow-hidden flex flex-col"
          : ""
        }`}
    >
      {/* 1. Executive FSUU Deep Navy Forensic Terminal Header Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-[#001F44] via-[#002D62] to-[#0A3D78] text-white p-3.5 sm:px-4 shadow-sm border border-[#001F44] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
        {/* Title & Branding */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 text-[#DFCA95]">
            <TerminalIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold font-serif tracking-tight text-white truncate">
              Forensic Linux Terminal
            </h2>
            <div className="text-[11px] text-sky-200/85 font-mono flex items-center gap-1.5 truncate">
              <span>FSUU CCJE DFIR Workstation</span>
              <span>•</span>
              <span>Browser Sandbox</span>
            </div>
          </div>
        </div>

        {/* Center 3-Mode Navigation Tabs */}
        <div className="flex flex-wrap items-center p-1 rounded-xl bg-black/25 border border-white/10 gap-1 w-fit">
          <button
            id="forensic-tab-cadet"
            type="button"
            onClick={() => setSandboxMode("cadet")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${sandboxMode === "cadet"
                ? "bg-[#C5A059] text-[#001F44] font-bold shadow-xs"
                : "text-slate-200 hover:text-white hover:bg-white/10"
              }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Terminal Guide</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${sandboxMode === "cadet" ? "bg-[#001F44]/15 text-[#001F44]" : "bg-white/15 text-slate-200"
                }`}
            >
              {cadetDoneCount}/8
            </span>
          </button>

          <button
            id="forensic-tab-missions"
            type="button"
            onClick={() => setSandboxMode("missions")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${sandboxMode === "missions"
                ? "bg-[#C5A059] text-[#001F44] font-bold shadow-xs"
                : "text-slate-200 hover:text-white hover:bg-white/10"
              }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Case Missions</span>
            {caseMissions.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${sandboxMode === "missions" ? "bg-[#001F44]/15 text-[#001F44]" : "bg-white/15 text-slate-200"
                  }`}
              >
                {solvedCasesCount}/{caseMissions.length}
              </span>
            )}
          </button>
        </div>

        {/* Right Controls: Layout + Fullscreen */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Layout Switcher */}
          <div className="hidden xl:flex items-center gap-0.5 px-1 py-0.5 rounded-lg border bg-black/25 border-white/10 text-xs font-mono">
            {[
              { id: "right", label: "Right", tip: "Guide left, terminal right" },
              { id: "left", label: "Left", tip: "Terminal left, guide right" },
              { id: "stacked", label: "Stacked", tip: "Guide top, terminal bottom" }
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => handleSetCliPosition(l.id)}
                title={l.tip}
                className={`px-2 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                  cliPosition === l.id
                    ? "bg-white text-[#002D62] font-bold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="h-8 px-2.5 rounded-lg text-xs border bg-white/10 border-white/15 text-white hover:bg-white/20 flex items-center gap-1.5 cursor-pointer transition-colors"
            title={isFullScreen ? "Exit Fullscreen (Esc)" : "Fullscreen"}
          >
            {isFullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullScreen ? "Exit" : "Expand"}</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          VIEW 0: GUIDED LINUX TERMINAL ACADEMY (8 PROGRESSIVE LEVELS)
         ========================================================================= */}
      {sandboxMode === "cadet" && (
        <div className={`space-y-3 ${isFullScreen ? "flex-1 min-h-0 flex flex-col overflow-hidden" : ""}`}>
          {/* Clean 8-Step Command Roadmap Bar */}
          <div className="p-3.5 rounded-2xl border bg-white border-slate-200 shadow-2xs space-y-3 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-[#002D62]/10 text-[#002D62] flex items-center justify-center shrink-0">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold font-serif text-[#002D62] leading-tight">
                    Essential Forensic Linux Skills
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    Type each command in the terminal to complete all 8 levels before starting Case Missions.
                  </div>
                </div>
              </div>

              {/* Overall Completion & Rank */}
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <div className="px-2.5 py-1 rounded-xl border font-mono text-[11px] flex items-center gap-1.5 bg-amber-50/80 border-amber-200 text-amber-900">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  <span>
                    <strong>{cadetDoneCount}/8</strong> ({cadetProgressPct}%)
                  </span>
                  <span className="text-amber-300">•</span>
                  <span className="font-bold text-[#002D62]">{cadetTotalXp} XP</span>
                </div>
                <Badge className="border-none font-mono text-[10px] bg-[#002D62] text-[#DFCA95] flex items-center gap-1.5 px-2.5 py-1">
                  {cadetDoneCount === 8 ? (
                    <>
                      <Award className="h-3.5 w-3.5 text-[#DFCA95]" />
                      <span>Certified Examiner</span>
                    </>
                  ) : cadetDoneCount >= 4 ? (
                    <>
                      <Search className="h-3.5 w-3.5 text-[#DFCA95]" />
                      <span>Terminal Investigator</span>
                    </>
                  ) : (
                    <>
                      <Shield className="h-3.5 w-3.5 text-[#DFCA95]" />
                      <span>Lab Trainee</span>
                    </>
                  )}
                </Badge>
              </div>
            </div>

            {/* 8 Command Step Pills (showing actual command label on each step!) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-1.5">
              {LINUX_STUDENT_LEVELS.map((lvl, idx) => {
                const isSelected = cadetLevelIndex === idx;
                const isDone = Boolean(completedCadetLevels[lvl.id]);
                const shortCmd = lvl.primaryCommand.split(/\s+/)[0];

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    title={`Level ${lvl.levelNumber}: ${lvl.title} (${lvl.primaryCommand})`}
                    onClick={() => {
                      setCadetLevelIndex(idx);
                      setCadetShowHint(false);
                      cadetInputRef.current?.focus();
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-left border transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                      isSelected
                        ? "bg-[#002D62] text-white border-[#002D62] shadow-xs ring-2 ring-[#C5A059]/50"
                        : isDone
                        ? "bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70"
                        : "bg-[#FAFBFD] text-slate-600 border-slate-200 hover:border-[#002D62]/40 hover:text-[#002D62]"
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-mono font-bold px-1 rounded ${
                          isSelected
                            ? "bg-white/15 text-[#DFCA95]"
                            : isDone
                            ? "bg-emerald-200/70 text-emerald-800"
                            : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        {lvl.levelNumber}
                      </span>
                      <span className="font-mono text-[11px] font-bold truncate">{shortCmd}</span>
                    </div>
                    {isDone ? (
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? "text-[#DFCA95]" : "text-emerald-600"
                        }`}
                      />
                    ) : (
                      <span className={`shrink-0 ${isSelected ? "text-[#DFCA95]" : "text-slate-400"}`}>
                        {getCadetLevelIcon(lvl.id, "h-3 w-3")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Smooth Progress Track */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#002D62] via-[#0A3D78] to-[#C5A059] transition-all duration-300"
                style={{ width: `${cadetProgressPct}%` }}
              />
            </div>
          </div>

          {/* Side-by-Side or Stacked Workspace */}
          {(() => {
            const currentLvl = LINUX_STUDENT_LEVELS[cadetLevelIndex];
            const isLvlDone = Boolean(completedCadetLevels[currentLvl.id]);

            const questCard = (
              <Card className="rounded-2xl overflow-hidden flex flex-col justify-between transition-all bg-white border-slate-200 shadow-2xs">
                {/* Navy-Gold Top Accent Strip */}
                <div className="h-1 bg-gradient-to-r from-[#002D62] via-[#0A3D78] to-[#C5A059]" />

                <div className="p-4 sm:p-5 space-y-4 flex-1">
                  {/* Level Header */}
                  <div className="flex items-start justify-between gap-2.5 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 bg-[#002D62] text-[#DFCA95] shadow-2xs">
                        {getCadetLevelIcon(currentLvl.id, "h-4.5 w-4.5")}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-bold text-[#9A742E] uppercase tracking-wider block">
                          Level {currentLvl.levelNumber} of 8 · {currentLvl.concept}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold font-serif leading-snug text-[#002D62]">
                          {currentLvl.title}
                        </h3>
                      </div>
                    </div>
                    {isLvlDone ? (
                      <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-mono shrink-0">
                        ✓ DONE
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-50 text-[#9A742E] border border-amber-200 text-[10px] font-mono shrink-0">
                        +{currentLvl.xpReward} XP
                      </Badge>
                    )}
                  </div>

                  {/* 1. Command to Practice (Front & Center) */}
                  <div className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-slate-200/90 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-[#002D62] flex items-center gap-1.5">
                        <TerminalIcon className="h-3.5 w-3.5 text-[#C5A059]" /> Type This Command
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Press Enter in terminal
                      </span>
                    </div>

                    {/* Dark Authentic Command Preview + Copy Button */}
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0B1220] border border-slate-800 text-white">
                      <code className="font-mono text-xs sm:text-[13px] font-semibold flex-1 truncate flex items-center gap-2">
                        <span className="text-[#00e5ff] select-none shrink-0">$</span>
                        <span className="text-emerald-300 truncate">{currentLvl.primaryCommand}</span>
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyGuideCmd("primary", currentLvl.primaryCommand)}
                        className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-sans font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        title="Copy command text"
                      >
                        {copiedCmdTag === "primary" ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span className="text-emerald-300">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{currentLvl.instructions}</p>

                    {/* Expected Output Indicator */}
                    {currentLvl.sampleOutputSummary && (
                      <div className="text-[11px] text-slate-500 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-700">Expected output:</strong>{" "}
                          {currentLvl.sampleOutputSummary}
                        </span>
                      </div>
                    )}

                    {/* Optional Bonus Command */}
                    {currentLvl.secondaryCommand && (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-blue-50/60 border border-blue-100 text-[11px]">
                        <span className="text-slate-600 truncate">
                          Also try:{" "}
                          <code className="font-mono font-bold text-[#002D62]">
                            {currentLvl.secondaryCommand}
                          </code>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyGuideCmd("secondary", currentLvl.secondaryCommand)}
                          title="Copy bonus command"
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-[#002D62] hover:bg-blue-100 transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedCmdTag === "secondary" ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. Criminology Context (Concise & Scannable) */}
                  <div className="space-y-2 text-xs">
                    <p className="leading-relaxed text-slate-600">{currentLvl.description}</p>
                    <div className="p-3 rounded-xl text-[11.5px] flex items-start gap-2.5 leading-relaxed border bg-blue-50/60 border-blue-200/70 text-[#002D62]">
                      <Scale className="h-4 w-4 shrink-0 mt-0.5 text-[#002D62]" />
                      <div>
                        <strong className="font-serif">Criminology &amp; Court Relevance:</strong>{" "}
                        <span className="text-slate-700">{currentLvl.whyCriminology}</span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Collapsible Syntax Breakdown / Tip */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setCadetShowHint((prev) => !prev)}
                      className="text-slate-500 hover:text-[#002D62] inline-flex items-center gap-1.5 font-semibold transition-colors text-[11.5px] cursor-pointer"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                      <span>{cadetShowHint ? "Hide Command Breakdown" : "Show Command Breakdown & Tip"}</span>
                    </button>

                    {cadetShowHint && (
                      <div className="mt-2 p-3 bg-amber-50/90 rounded-xl text-xs text-amber-950 border border-amber-200 space-y-1 animate-in fade-in leading-relaxed">
                        <div>
                          <strong className="font-serif text-[#002D62]">Quick Tip:</strong> {currentLvl.hint}
                        </div>
                        <div className="text-[11px] text-slate-700">{currentLvl.keyLearning}</div>
                      </div>
                    )}
                  </div>

                  {/* Completion Banner */}
                  {isLvlDone && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-center justify-between gap-2 animate-in fade-in">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-emerald-800 truncate">
                            Level {currentLvl.levelNumber} Complete!
                          </div>
                          <div className="text-[10.5px] text-emerald-900 truncate">
                            Badge unlocked: <strong>{currentLvl.badgeName}</strong>
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold bg-white px-2 py-0.5 rounded-full text-emerald-800 border border-emerald-200 shrink-0">
                        +{currentLvl.xpReward} XP
                      </span>
                    </div>
                  )}
                </div>

                {/* Prev / Next Level Footer */}
                <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={cadetLevelIndex === 0}
                    onClick={() => {
                      setCadetLevelIndex((prev) => Math.max(0, prev - 1));
                      setCadetShowHint(false);
                      cadetInputRef.current?.focus();
                    }}
                    className="h-8 px-3 rounded-xl text-xs border-slate-200 bg-white text-slate-700 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
                  </Button>

                  {cadetLevelIndex < LINUX_STUDENT_LEVELS.length - 1 ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setCadetLevelIndex((prev) => prev + 1);
                        setCadetShowHint(false);
                        cadetInputRef.current?.focus();
                      }}
                      className="h-8 px-3.5 rounded-xl bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold text-xs cursor-pointer"
                    >
                      Next: Level {cadetLevelIndex + 2} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setSandboxMode("missions")}
                      className="h-8 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs cursor-pointer"
                    >
                      Start Case Missions <ShieldCheck className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  )}
                </div>
              </Card>
            );

            const terminalComponent = (
              <KaliTerminalWindow
                title={`${cadetUser}@fsuu-forensics: ${formatPromptPath(cadetPath, cadetUser)}`}
                path={formatPromptPath(cadetPath, cadetUser)}
                user={cadetUser}
                history={cadetHistory}
                inputValue={cadetInput}
                onInputChange={setCadetInput}
                onKeyDown={handleCadetKeyDown}
                onSubmit={handleCadetSubmit}
                viewportRef={cadetViewportRef}
                inputRef={cadetInputRef}
                minHeight="580px"
                height="620px"
                onClear={() => setCadetHistory([])}
                onReset={() => {
                  setCadetPath("/home/investigator");
                  setCadetUser("investigator");
                  setCadetNanoSession(null);
                  setCadetLastCmd("");
                  setCadetHistory(
                    createWelcomeHistory(
                      "TERMINAL GUIDE",
                      `Session reset. Ready for Level ${currentLvl.levelNumber}: run '${currentLvl.primaryCommand}'.`
                    )
                  );
                }}
                onCopyLogs={() => {
                  const text = cadetHistory.map((l) => l.text || l.command || "").join("\n");
                  navigator.clipboard?.writeText(text);
                }}
                nanoSession={cadetNanoSession}
                onNanoSave={(filePath, nextContent) => {
                  const parent = filePath.substring(0, filePath.lastIndexOf("/")) || "/";
                  const name = filePath.split("/").pop();
                  setVfs((prev) => {
                    const nextDirs = { ...prev.dirs };
                    if (nextDirs[parent] && !nextDirs[parent].includes(name)) {
                      nextDirs[parent] = [...nextDirs[parent], name];
                    }
                    return {
                      ...prev,
                      dirs: nextDirs,
                      files: {
                        ...prev.files,
                        [filePath]: {
                          size: nextContent.length,
                          perms: prev.files[filePath]?.perms || "-rw-r--r--",
                          owner: prev.files[filePath]?.owner || cadetUser,
                          description: prev.files[filePath]?.description || "File edited in GNU nano",
                          content: nextContent
                        }
                      }
                    };
                  });
                }}
                onNanoExit={() => setCadetNanoSession(null)}
                isFullScreen={isFullScreen}
                setIsFullScreen={setIsFullScreen}
                sessionCode={sessionCode}
                extraSuggestions={[currentLvl.primaryCommand, currentLvl.secondaryCommand].filter(Boolean)}
                lastCommand={cadetLastCmd}
              />
            );

            if (cliPosition === "left") {
              return (
                <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch ${isFullScreen ? "flex-1 min-h-0 overflow-hidden" : ""}`}>
                  <div className="lg:col-span-7 xl:col-span-8 h-full min-h-0">{terminalComponent}</div>
                  <div className={`lg:col-span-5 xl:col-span-4 h-full ${isFullScreen ? "overflow-y-auto pr-1" : ""}`}>
                    {questCard}
                  </div>
                </div>
              );
            }

            if (cliPosition === "stacked" && !isFullScreen) {
              return (
                <div className="space-y-3">
                  {questCard}
                  {terminalComponent}
                </div>
              );
            }

            return (
              <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch ${isFullScreen ? "flex-1 min-h-0 overflow-hidden" : ""}`}>
                <div className={`lg:col-span-5 xl:col-span-4 h-full ${isFullScreen ? "overflow-y-auto pr-1" : ""}`}>
                  {questCard}
                </div>
                <div className="lg:col-span-7 xl:col-span-8 h-full min-h-0">{terminalComponent}</div>
              </div>
            );
          })()}
        </div>
      )}

      {/* =========================================================================
          VIEW A: FACULTY CASE MISSIONS (CTF DOCKETS)
         ========================================================================= */}
      {sandboxMode === "missions" && (
        <div className={`space-y-3 ${isFullScreen ? "flex-1 min-h-0 flex flex-col overflow-hidden" : ""}`}>
          {/* Case Missions Control Bar */}
          <div className="flex items-center justify-between gap-3 p-2.5 px-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-[#002D62] text-[#DFCA95] flex items-center justify-center shrink-0">
                <Shield className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-xs font-bold font-serif text-[#002D62]">
                  Faculty Case Missions
                </span>
                <Badge variant="outline" className="text-[10px] font-mono border-slate-200 text-slate-600">
                  {caseMissions.length} Published
                </Badge>
                {caseMissions.length > 0 && (
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    {solvedCasesCount} / {caseMissions.length} Solved
                  </span>
                )}
              </div>
            </div>

            {caseMissions.length > 0 && selectedCase && (
              <div className="flex items-center gap-2 shrink-0">
                {!showMissionsList && (
                  <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="text-slate-400 font-mono text-[10px]">Active:</span>
                    <span className="font-mono font-bold text-[#002D62] text-[11px]">{selectedCase.caseCode}</span>
                    <span className="text-slate-700 font-serif truncate max-w-[170px] font-medium">
                      {selectedCase.title.split("(")[0]}
                    </span>
                  </div>
                )}

                {caseMissions.length > 1 && (
                  <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const currIdx = caseMissions.findIndex((c) => c.id === selectedCase.id);
                        const prevIdx = (currIdx - 1 + caseMissions.length) % caseMissions.length;
                        selectCaseDocket(caseMissions[prevIdx]);
                      }}
                      title="Previous Case Mission"
                      className="h-6 w-6 flex items-center justify-center rounded text-slate-600 hover:text-[#002D62] hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const currIdx = caseMissions.findIndex((c) => c.id === selectedCase.id);
                        const nextIdx = (currIdx + 1) % caseMissions.length;
                        selectCaseDocket(caseMissions[nextIdx]);
                      }}
                      title="Next Case Mission"
                      className="h-6 w-6 flex items-center justify-center rounded text-slate-600 hover:text-[#002D62] hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMissionsList((prev) => !prev)}
                  className={`h-7 px-2.5 text-xs font-bold gap-1.5 rounded-lg cursor-pointer ${showMissionsList
                      ? "bg-slate-100 border-slate-300 text-[#002D62]"
                      : "bg-[#002D62] text-[#DFCA95] hover:bg-[#001F44] border-transparent"
                    }`}
                >
                  {showMissionsList ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Hide Roster</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>Show Roster ({caseMissions.length})</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Empty State when no faculty case missions exist */}
          {caseMissions.length === 0 || !selectedCase ? (
            <Card className="p-10 rounded-2xl bg-white border border-dashed border-slate-300 text-center space-y-3 shadow-2xs">
              <div className="h-12 w-12 rounded-2xl bg-[#002D62]/10 text-[#002D62] flex items-center justify-center mx-auto">
                <Shield className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-bold font-serif text-[#002D62]">
                  No Case Missions Published Yet
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Once your instructor publishes a forensic terminal case mission, it will appear here automatically. In the meantime, practice core Linux commands in the Terminal Guide.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSandboxMode("cadet")}
                  className="bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold text-xs gap-1.5 rounded-xl cursor-pointer"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Open Terminal Guide</span>
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {/* Collapsible Case Selector Grid */}
              {showMissionsList && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 shrink-0 animate-in fade-in">
                  {caseMissions.map((c) => {
                    const isSelected = selectedCase.id === c.id;
                    const isSolved = Boolean(completedCases[c.id]);

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectCaseDocket(c)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                            ? "bg-white border-[#002D62] shadow-xs ring-2 ring-[#002D62]"
                            : "bg-white border-slate-200 hover:border-slate-300"
                          }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono mb-0.5">
                          <span className="text-slate-500 font-semibold truncate max-w-[90px]">
                            {c.caseCode}
                          </span>
                          {isSolved ? (
                            <span className="text-emerald-600 font-bold flex items-center gap-0.5 text-[10px]">
                              <CheckCircle2 className="h-3 w-3" /> SOLVED
                            </span>
                          ) : (
                            <span className="text-[#C5A059] font-bold">+{c.xpReward} XP</span>
                          )}
                        </div>
                        <div className={`text-xs font-bold font-serif truncate ${isSelected ? "text-[#002D62]" : "text-slate-800"}`}>
                          {c.title.split("(")[0]}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9px] font-mono">
                          <span className="text-amber-800 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                            <Sparkles className="h-2.5 w-2.5 text-amber-600" /> Faculty
                          </span>
                          <span className="text-slate-400 truncate ml-1">{c.difficulty}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Split-Screen Case Dossier + Unassisted Real Terminal */}
              {(() => {
                const stepsDone = caseSteps[selectedCase.id] || {};
                const isCaseSolved = Boolean(completedCases[selectedCase.id]);
                const taskList = selectedCase.tasks || [];
                const completedCount = taskList.filter((_, idx) => stepsDone[idx] || isCaseSolved).length;
                const progressPercent = taskList.length > 0 ? Math.round((completedCount / taskList.length) * 100) : 0;

                const dossier = (
                  <Card className="p-4 sm:p-5 rounded-2xl space-y-4 bg-white border-slate-200 shadow-2xs">
                    <div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge className="text-[10px] font-mono bg-[#002D62] text-[#DFCA95] px-2 py-0.5 font-bold">
                            {selectedCase.caseCode}
                          </Badge>
                          <Badge variant="outline" className="text-amber-700 bg-amber-50/60 border-amber-200 text-[10px] font-bold font-mono">
                            +{selectedCase.xpReward} XP
                          </Badge>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-slate-500">
                          {selectedCase.difficulty}
                        </span>
                      </div>

                      <h3 className="text-base font-bold font-serif mt-2 text-[#002D62] leading-snug">
                        {selectedCase.title}
                      </h3>

                      {selectedCase.statute && (
                        <div className="mt-2 p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/60 flex items-start gap-2 text-[11px] text-blue-950">
                          <Scale className="h-3.5 w-3.5 text-[#002D62] shrink-0 mt-0.5" />
                          <div>
                            <strong className="text-[#002D62] font-semibold">Philippine Legal Basis:</strong>{" "}
                            <span className="text-slate-700">{selectedCase.statute}</span>
                          </div>
                        </div>
                      )}

                      <div className="mt-2.5 p-3 rounded-xl bg-[#FAFBFD] border border-slate-200 text-xs text-slate-700 space-y-1">
                        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                          Incident Briefing
                        </div>
                        <p className="leading-relaxed text-slate-700">{selectedCase.scenario}</p>
                      </div>
                    </div>

                    {/* Unassisted Investigation Objectives (no command spoilers or explanations) */}
                    <div className="space-y-2 border-t pt-3 border-slate-100">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-[#002D62] font-serif">Investigation Objectives</span>
                          <span className="text-slate-400 ml-1 text-[11px]">
                            ({completedCount}/{taskList.length})
                          </span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-[#002D62]">{progressPercent}%</span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {taskList.map((task, idx) => {
                          const isDone = Boolean(stepsDone[idx] || isCaseSolved);

                          return (
                            <div
                              key={task.id || idx}
                              className={`p-2.5 rounded-xl border transition-all text-xs flex items-start gap-2.5 ${isDone
                                  ? "bg-emerald-50/50 border-emerald-200/80"
                                  : "bg-[#FAFBFD] border-slate-200"
                                }`}
                            >
                              <span
                                className={`h-5 w-5 rounded-full font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 ${isDone
                                    ? "bg-emerald-600 text-white"
                                    : "bg-white text-slate-700 border border-slate-200"
                                  }`}
                              >
                                {isDone ? <Check className="h-3 w-3 stroke-[3]" /> : idx + 1}
                              </span>
                              <span className={`leading-snug flex-1 min-w-0 ${isDone ? "text-emerald-950 font-medium" : "text-slate-800"}`}>
                                {task.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Flag Submission Box (manual entry — no auto-extracted spoiler banner) */}
                    <div className="space-y-2 border-t pt-3 border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold font-serif text-[#002D62]">
                          Case Proof &amp; Evidence Flag
                        </span>
                        {selectedCase.badgeName && (
                          <span className="text-[10px] font-mono text-slate-400">
                            Badge: {selectedCase.badgeName}
                          </span>
                        )}
                      </div>

                      {isCaseSolved ? (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-2">
                          <div className="flex items-center gap-2 font-bold text-emerald-800">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>Case Solved!</span>
                            <span className="ml-auto font-mono text-[10px] bg-white px-2 py-0.5 rounded-full text-emerald-800 border border-emerald-200">
                              CTF Score: {studentSubmissionsByCase[selectedCase.id]?.effectiveScore ?? 100}% · +{selectedCase.xpReward} XP
                            </span>
                          </div>
                          {studentSubmissionsByCase[selectedCase.id]?.facultyFeedback && (
                            <div className="p-2 rounded-lg bg-white/80 border border-emerald-200 text-[11px] text-slate-700">
                              <span className="font-bold text-[#002D62]">Faculty Note: </span>
                              {studentSubmissionsByCase[selectedCase.id].facultyFeedback}
                            </div>
                          )}
                          <div className="text-[10.5px] text-emerald-800/80 flex items-center justify-between gap-2">
                            <span>Recorded in Faculty CTF / Practicum Scoreboard</span>
                            {studentSubmissionsByCase[selectedCase.id]?.attemptsCount > 0 && (
                              <span className="font-mono text-[10px]">
                                {studentSubmissionsByCase[selectedCase.id].attemptsCount} attempt
                                {studentSubmissionsByCase[selectedCase.id].attemptsCount === 1 ? "" : "s"}
                              </span>
                            )}
                          </div>
                          {(() => {
                            const currIdx = caseMissions.findIndex((c) => c.id === selectedCase.id);
                            const nextCase =
                              caseMissions.find((c, i) => i > currIdx && !completedCases[c.id]) ||
                              caseMissions.find((c) => !completedCases[c.id]) ||
                              caseMissions[(currIdx + 1) % caseMissions.length];
                            if (nextCase && nextCase.id !== selectedCase.id) {
                              return (
                                <Button
                                  size="sm"
                                  type="button"
                                  onClick={() => selectCaseDocket(nextCase)}
                                  className="w-full h-8 rounded-xl bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold text-xs cursor-pointer"
                                >
                                  Next Case: {nextCase.caseCode} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                                </Button>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      ) : (
                        <form onSubmit={handleFlagSubmitDirect} className="space-y-1.5">
                          <input
                            type="text"
                            value={userFlagInput}
                            onChange={(e) => setUserFlagInput(e.target.value)}
                            placeholder="FLAG{...}"
                            className="w-full text-xs font-mono p-2.5 rounded-xl border focus:outline-none bg-slate-50 border-slate-300 text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#002D62]"
                          />
                          <Button
                            type="submit"
                            className="w-full h-8 text-xs font-bold rounded-xl bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] cursor-pointer"
                          >
                            Verify &amp; Submit Proof &rarr;
                          </Button>
                        </form>
                      )}

                      {flagFeedback && (
                        <div
                          className={`p-2.5 rounded-xl text-xs border ${flagFeedback.success
                              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                              : "bg-rose-50 border-rose-200 text-rose-800"
                            }`}
                        >
                          {flagFeedback.message}
                        </div>
                      )}
                    </div>
                  </Card>
                );

                const terminal = (
                  <KaliTerminalWindow
                    rawMode
                    title={`${caseUser}@fsuu-forensics: /evidence/${selectedCase.id}`}
                    path={`/evidence/${selectedCase.id}`}
                    user={caseUser}
                    history={terminalHistory}
                    inputValue={commandInput}
                    onInputChange={(val) => {
                      setCommandInput(val);
                      lastCaseTabRef.current = { caseId: null, value: null };
                    }}
                    onKeyDown={handleCaseKeyDown}
                    onSubmit={handleCaseCommandSubmit}
                    onTabComplete={handleCaseTabComplete}
                    onInterrupt={handleCaseInterrupt}
                    onClearLine={() => setCommandInput("")}
                    viewportRef={terminalViewportRef}
                    inputRef={inputRef}
                    minHeight="580px"
                    height="640px"
                    onClear={() => setTerminalHistory([])}
                    onReset={() => selectCaseDocket(selectedCase)}
                    onCopyLogs={() => {
                      const text = terminalHistory
                        .map((l) => {
                          if (l.type === "prompt") {
                            const sym = l.user === "root" ? "#" : "$";
                            return `${l.user || "investigator"}@fsuu-forensics:${l.path || `/evidence/${selectedCase.id}`}${sym} ${l.command || ""}${l.interrupted ? "^C" : ""}`;
                          }
                          if (l.type === "completions") return (l.items || []).join("  ");
                          return l.text || "";
                        })
                        .join("\n");
                      navigator.clipboard?.writeText(text);
                    }}
                    nanoSession={caseNanoSession}
                    onNanoSave={(fileName, nextContent) => {
                      setCaseNotesFiles((prev) => ({
                        ...prev,
                        [selectedCase.id]: {
                          ...(prev[selectedCase.id] || {}),
                          [fileName]: nextContent
                        }
                      }));
                    }}
                    onNanoExit={() => setCaseNanoSession(null)}
                    isFullScreen={isFullScreen}
                    setIsFullScreen={setIsFullScreen}
                    sessionCode={sessionCode}
                  />
                );

                if (cliPosition === "left") {
                  return (
                    <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch ${isFullScreen ? "flex-1 min-h-0 overflow-hidden" : ""}`}>
                      <div className="lg:col-span-7 xl:col-span-8 h-full min-h-0">{terminal}</div>
                      <div className={`lg:col-span-5 xl:col-span-4 h-full ${isFullScreen ? "overflow-y-auto pr-1" : ""}`}>
                        {dossier}
                      </div>
                    </div>
                  );
                }

                if (cliPosition === "stacked" && !isFullScreen) {
                  return (
                    <div className="space-y-3">
                      {dossier}
                      {terminal}
                    </div>
                  );
                }

                return (
                  <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch ${isFullScreen ? "flex-1 min-h-0 overflow-hidden" : ""}`}>
                    <div className={`lg:col-span-5 xl:col-span-4 h-full ${isFullScreen ? "overflow-y-auto pr-1" : ""}`}>
                      {dossier}
                    </div>
                    <div className="lg:col-span-7 xl:col-span-8 h-full min-h-0">{terminal}</div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}
    </div>
  );
}
