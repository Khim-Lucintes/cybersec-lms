"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Terminal,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Search,
  Scale,
  Award,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  BookOpen,
  Check,
  ChevronRight,
  ChevronLeft,
  Shield,
  FileCode2,
  Cpu,
  Layers,
  KeyRound,
  Download,
  ClipboardList,
  FileText,
  HelpCircle,
  ExternalLink,
  Laptop,
  AlertTriangle,
  Play,
  X,
  Smartphone,
  Lock,
  Usb,
  Trees,
  Mail,
  Sliders,
  CheckCheck,
  Info,
  Bug,
  Globe,
  Wifi,
  Trophy
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  fetchForensicCases,
  saveForensicCase,
  deleteForensicCase,
  parseCaseTerminalSpec,
  serializeCaseTerminalSpec,
  inferEvidenceFilesFromCommands
} from "@/lib/forensicCasesService";
import {
  fetchAllForensicCaseSubmissions,
  subscribeToForensicCaseSubmissions
} from "@/lib/forensicCaseSubmissionsService";
import CaseMissionsScoreboard from "@/components/CaseMissionsScoreboard";
import { INITIAL_VFS, executePlaygroundCommand } from "@/lib/virtualForensicFs";

function createPreviewBootLines() {
  const now = new Date();
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${days[now.getDay()]} ${months[now.getMonth()]} ${String(now.getDate()).padStart(2, " ")} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${now.getFullYear()}`;
  return [
    { type: "boot", text: "Linux fsuu-forensics 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC x86_64" },
    { type: "boot", text: `Last login: ${stamp} on pts/0` }
  ];
}

const PREVIEW_BINARIES = [
  "arp", "cat", "clear", "date", "df", "dig", "dmesg", "echo", "file", "free", "grep",
  "head", "help", "history", "hostname", "id", "ifconfig", "ip", "ipconfig", "ls",
  "man", "md5sum", "neofetch", "netstat", "nmap", "npc-check", "nslookup", "parse-eml",
  "parse-gpx", "pcap-info", "ping", "prefetch-dump", "ps", "pwd", "reg-query", "reset",
  "sha256sum", "sort", "sqlite3", "ss", "stat", "statute", "strings", "submit", "tail",
  "tasks", "tshark", "uname", "uniq", "uptime", "volatility", "warrant-check", "wc",
  "whoami", "whois", "xxd"
];

// Chapter 1 Toolkit Templates & Cybercrime Starter Dockets (raw realistic forensic artifacts)
const CRIME_TOPIC_CARDS = [
  {
    id: "toolkit-pharming-keylogger",
    badge: "Toolkit of Cybercriminals",
    title: "Pharming, Redirectors & Keylogger",
    tagline: "Freeware installer drops a keyboard hook DLL and alters the Windows hosts file to hijack online banking traffic.",
    icon: Bug,
    law: "RA 10175 Sec. 4(a)(1) & Sec. 4(b)(2)",
    difficulty: "Beginner",
    xpReward: 200,
    badgeName: "Malware & Pharming Analyst",
    defaultCase: {
      caseCode: "CDI409-TK01",
      title: "Operation MIRROR BANK (Hosts Redirection & Keystroke Capture)",
      unit: "Chapter 1: Toolkit of Cybercriminals",
      statute: "RA 10175 Sec. 4(a)(1) Illegal Access & Sec. 4(b)(2) Computer Fraud",
      difficulty: "Beginner",
      xpReward: 200,
      badgeName: "Malware & Pharming Analyst",
      scenario:
        "A student installed GameBooster_Free_Setup.exe from an unverified forum mirror and later reported unauthorized transfers totaling PHP 45,000 after entering their real banking URL. Seized workstation artifacts are mounted read-only in /evidence.",
      tasks: [
        { id: "t1", label: "Inspect the seized Windows hosts file to identify any unauthorized domain redirection IP", completed: false },
        { id: "t2", label: "Examine the workstation process and DLL audit log to trace the dropped module and parent installer", completed: false },
        { id: "t3", label: "Verify the SHA-256 checksum of the seized hosts file and record the evidence proof seal", completed: false }
      ],
      hintCommands: [
        "cat /evidence/hosts_seized.txt",
        "cat /evidence/keylogger_audit.log",
        "sha256sum /evidence/hosts_seized.txt"
      ],
      commandOutputs: [
        {
          command: "cat /evidence/hosts_seized.txt",
          output: `# Copyright (c) 1993-2009 Microsoft Corp.
# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.
# Source: C:\\Windows\\System32\\drivers\\etc\\hosts
# Mtime:  2026-10-14 21:08:12 UTC

127.0.0.1       localhost
::1             localhost
185.44.12.90    online.metrobank-ph.net
185.44.12.90    www.metrobank-ph.net`
        },
        {
          command: "cat /evidence/keylogger_audit.log",
          output: `2026-10-14T21:07:41Z host=WS-LAB04 event_id=1  proc=GameBooster_Free_Setup.exe pid=4112 parent=explorer.exe sha256=3b81f90c21a4
2026-10-14T21:07:43Z host=WS-LAB04 event_id=11 proc=GameBooster_Free_Setup.exe target="C:\\Users\\jdelacruz\\AppData\\Roaming\\kbhook32.dll"
2026-10-14T21:07:44Z host=WS-LAB04 event_id=7  proc=rundll32.exe pid=4208 loaded="C:\\Users\\jdelacruz\\AppData\\Roaming\\kbhook32.dll" signed=false
2026-10-14T21:07:45Z host=WS-LAB04 api_hook    pid=4208 call=SetWindowsHookExW hook=WH_KEYBOARD_LL status=ACTIVE
2026-10-14T21:08:12Z host=WS-LAB04 event_id=11 proc=rundll32.exe target="C:\\Windows\\System32\\drivers\\etc\\hosts" action=OVERWRITE
2026-10-14T21:14:29Z host=WS-LAB04 keybuf      pid=4208 bytes=142 fields="pin_buf,otp_buf"
2026-10-14T21:14:31Z host=WS-LAB04 event_id=3  proc=rundll32.exe proto=tcp dst=185.44.12.90:80 uri="/drop/keys.php" method=POST status=200`
        },
        {
          command: "sha256sum /evidence/hosts_seized.txt",
          output: `9d41e82a7c1045b2f88c3a91e4028d17f6a20391b4c8e7d2a1903f44c81b20e1  /evidence/hosts_seized.txt
# Evidence-Seal: FLAG{PHARMING_185.44.12.90_KEYLOGGER_GAMEBOOST}`
        }
      ],
      flagSolution: "FLAG{PHARMING_185.44.12.90_KEYLOGGER_GAMEBOOST}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "toolkit-backdoor-sniffer",
    badge: "Toolkit of Cybercriminals",
    title: "Website Backdoor & Sniffer Breach",
    tagline: "Legacy web plugin exploited to upload a hidden PHP shell while a promiscuous sniffer captures store credentials.",
    icon: Wifi,
    law: "RA 10175 Sec. 4(a)(1) & RA 10173",
    difficulty: "Intermediate",
    xpReward: 240,
    badgeName: "Backdoor & Sniffer Examiner",
    defaultCase: {
      caseCode: "CDI409-TK02",
      title: "Operation SILENT PLUGIN (Web Shell & Packet Capture)",
      unit: "Chapter 1: Toolkit of Cybercriminals",
      statute: "RA 10175 Sec. 4(a)(1) Illegal Access & RA 10173 (Data Privacy Act)",
      difficulty: "Intermediate",
      xpReward: 240,
      badgeName: "Backdoor & Sniffer Examiner",
      scenario:
        "An online retail store reported unauthorized disclosure of 18,400 customer records. Web server access logs and a packet capture recorded on the host interface eth0 were acquired under cybercrime warrant and mounted in /evidence.",
      tasks: [
        { id: "t1", label: "Inspect the web server access log to trace the exploited plugin path and exported customer archive", completed: false },
        { id: "t2", label: "Dissect the host packet capture to identify promiscuous capture activity and intercepted credentials", completed: false },
        { id: "t3", label: "Verify the SHA-256 digest of the access log and retrieve the evidence proof seal", completed: false }
      ],
      hintCommands: [
        "cat /evidence/webserver_access.log",
        "tshark -r /evidence/sniffer_capture.pcap",
        "sha256sum /evidence/webserver_access.log"
      ],
      commandOutputs: [
        {
          command: "cat /evidence/webserver_access.log",
          output: `192.168.10.21 - - [15/Oct/2026:01:10:42 +0000] "GET / HTTP/1.1" 200 18422 "-" "Mozilla/5.0"
192.168.10.21 - - [15/Oct/2026:01:11:05 +0000] "GET /catalog/items HTTP/1.1" 200 9410 "-" "Mozilla/5.0"
203.0.113.77 - - [15/Oct/2026:01:12:04 +0000] "POST /wp-content/plugins/old-gallery-v1.2/upload.php HTTP/1.1" 200 412 "-" "curl/8.5.0"
203.0.113.77 - - [15/Oct/2026:01:12:19 +0000] "GET /wp-content/plugins/old-gallery-v1.2/.backdoor.php?cmd=dump_pii HTTP/1.1" 200 2841 "-" "curl/8.5.0"
203.0.113.77 - - [15/Oct/2026:01:13:02 +0000] "GET /exports/customers_pii.csv HTTP/1.1" 200 4829104 "-" "curl/8.5.0"
192.168.10.34 - - [15/Oct/2026:01:14:18 +0000] "GET /checkout HTTP/1.1" 200 11204 "-" "Mozilla/5.0"`
        },
        {
          command: "tshark -r /evidence/sniffer_capture.pcap",
          output: `    1   0.000000 kernel        -> eth0          NETLINK device eth0 entered promiscuous mode (pid=2910 cmd="tcpdump -i eth0 -w /tmp/.s.pcap")
    2   1.142010 192.168.10.12 -> 192.168.10.5  TCP 51824 -> 80 [SYN] Seq=0 Win=64240
    3   1.142390 192.168.10.5  -> 192.168.10.12 TCP 80 -> 51824 [SYN, ACK] Seq=0 Ack=1
    4   1.143801 192.168.10.12 -> 192.168.10.5  HTTP POST /admin/login HTTP/1.1 (Authorization: Basic store_admin:ShopSecure2026)
    5   4.881204 192.168.10.34 -> 192.168.10.5  HTTP POST /checkout/confirm HTTP/1.1 (application/x-www-form-urlencoded: email,billing_card,tin)
    6   5.209112 192.168.10.5  -> 203.0.113.77  TCP 44102 -> 8443 [PSH, ACK] Len=1448 (pcap exfil stream)`
        },
        {
          command: "sha256sum /evidence/webserver_access.log",
          output: `4a90b21c88e1d73f6a0192b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f7  /evidence/webserver_access.log
# Evidence-Seal: FLAG{BACKDOOR_OLDPLUGIN_SNIFFER_PII}`
        }
      ],
      flagSolution: "FLAG{BACKDOOR_OLDPLUGIN_SNIFFER_PII}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "toolkit-ddos-botnet",
    badge: "Toolkit of Cybercriminals",
    title: "DDoS Botnet & Botherder Trace",
    tagline: "Perimeter flood logs and an extracted router configuration file pointing to an overseas C2 node.",
    icon: Globe,
    law: "RA 10175 Sec. 4(a)(4) System Interference",
    difficulty: "Intermediate",
    xpReward: 250,
    badgeName: "Botnet & DDoS Analyst",
    defaultCase: {
      caseCode: "CDI409-TK03",
      title: "Operation ZOMBIE FLOOD (Traffic Saturation & C2 Attribution)",
      unit: "Chapter 1: Toolkit of Cybercriminals",
      statute: "RA 10175 Sec. 4(a)(4) System Interference",
      difficulty: "Intermediate",
      xpReward: 250,
      badgeName: "Botnet & DDoS Analyst",
      scenario:
        "A regional campus authentication portal became unreachable for 42 minutes during final examinations under severe HTTPS request saturation. Perimeter firewall logs and a configuration file extracted from a seized infected router are mounted in /evidence.",
      tasks: [
        { id: "t1", label: "Review the perimeter firewall log to quantify unique source hosts and peak request volume", completed: false },
        { id: "t2", label: "Inspect the seized router configuration file to identify the command-and-control server endpoint", completed: false },
        { id: "t3", label: "Run a WHOIS lookup on the C2 IP address to gather hosting attribution and reference token", completed: false }
      ],
      hintCommands: [
        "cat /evidence/ddos_firewall.log",
        "cat /evidence/bot_config.txt",
        "whois 91.204.55.18"
      ],
      commandOutputs: [
        {
          command: "cat /evidence/ddos_firewall.log",
          output: `Oct 16 09:00:01 edge-fw01 nginx-rl[882]: limit_req excess src=103.22.14.9   dst=portal.campus-region13.edu.ph:443 uri=/login status=503
Oct 16 09:00:01 edge-fw01 nginx-rl[882]: limit_req excess src=112.198.44.71 dst=portal.campus-region13.edu.ph:443 uri=/login status=503
Oct 16 09:00:02 edge-fw01 nginx-rl[882]: limit_req excess src=180.191.88.203 dst=portal.campus-region13.edu.ph:443 uri=/login status=503
Oct 16 09:00:02 edge-fw01 nginx-rl[882]: limit_req excess src=49.145.12.66  dst=portal.campus-region13.edu.ph:443 uri=/login status=503
Oct 16 09:15:00 edge-fw01 netmon[410]:   window=09:00:00Z-09:42:00Z target=portal.campus-region13.edu.ph:443 req_rate=184220/min unique_src_ips=420 cpu=99.8% http_503=98.4%
Oct 16 09:42:04 edge-fw01 netmon[410]:   mitigation=upstream_scrubbing_active service_state=RECOVERING`
        },
        {
          command: "cat /evidence/bot_config.txt",
          output: `# /tmp/.cfg (recovered from MIPS home router flash)
[cluster]
id=caraga_flood_v3
c2_host=91.204.55.18
c2_port=7000
proto=tcp_tls

[task]
mode=http_auth_flood
target=https://portal.campus-region13.edu.ph/login
threads=32
bg_bw_cap=0.15`
        },
        {
          command: "whois 91.204.55.18",
          output: `inetnum:        91.204.55.0 - 91.204.55.255
netname:        BALTIC-VPS-NET04
descr:          Baltic Transit VPS Hosting Ltd.
country:        LV
org:            ORG-BTVH4-RIPE
abuse-mailbox:  abuse@baltictransit-vps.net
status:         ASSIGNED PA
mnt-by:         BALTIC-MNT
last-modified:  2026-08-19T11:22:04Z
remarks:        Case-Ref: FLAG{DDOS_420BOTS_BOTHERDER_91.204.55.18}`
        }
      ],
      flagSolution: "FLAG{DDOS_420BOTS_BOTHERDER_91.204.55.18}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "toolkit-phishing-419",
    badge: "Toolkit of Cybercriminals",
    title: "Spoofing, 419 Fraud & Floating Windows",
    tagline: "Raw RFC 822 email exhibit, browser DOM injection log, and attachment execution telemetry.",
    icon: Mail,
    law: "RA 10175 Sec. 4(b)(2) Computer Fraud",
    difficulty: "Beginner",
    xpReward: 210,
    badgeName: "Phishing & Worm Investigator",
    defaultCase: {
      caseCode: "CDI409-TK04",
      title: "Operation PHISH NET (RFC 822 Headers, DOM Overlay & Mailer)",
      unit: "Chapter 1: Toolkit of Cybercriminals",
      statute: "RA 10175 Sec. 4(b)(2) Computer-Related Fraud & Sec. 4(b)(1) Computer Forgery",
      difficulty: "Beginner",
      xpReward: 210,
      badgeName: "Phishing & Worm Investigator",
      scenario:
        "An office clerk opened an email attachment promising a multi-million USD beneficiary release. Soon afterward, an anomalous login frame covered their online banking browser bar and 186 outbound emails were dispatched automatically from their Outlook client. Seized exhibits are mounted in /evidence.",
      tasks: [
        { id: "t1", label: "Inspect the raw email exhibit headers and body for sender authentication failure and advance-fee demands", completed: false },
        { id: "t2", label: "Review the browser DOM audit log to verify how credentials were captured over the authentic TLS session", completed: false },
        { id: "t3", label: "Analyze the attachment execution log to determine its propagation behavior and recover the artifact ID", completed: false }
      ],
      hintCommands: [
        "parse-eml /evidence/windfall_419.eml",
        "cat /evidence/browser_popup_audit.log",
        "cat /evidence/attachment_sandbox.log"
      ],
      commandOutputs: [
        {
          command: "parse-eml /evidence/windfall_419.eml",
          output: `Return-Path: <bounce-9921@globaltrust-verify.biz>
Received: from mail.globaltrust-verify.biz (185.199.41.10) by mx.urios-office.ph with ESMTP; Sat, 17 Oct 2026 02:14:09 +0000
Authentication-Results: mx.urios-office.ph; spf=fail smtp.mailfrom=globaltrust-verify.biz; dkim=fail; dmarc=fail
From: "Global Trust Bank Claims" <claims@globaltrust-verify.biz>
To: clerk.acctg@urios-office.ph
Subject: Final Release Notice - Unclaimed Beneficiary Fund ($4,500,000 USD)
MIME-Version: 1.0
Content-Disposition: attachment; filename="Claim_Form_2026.exe"

Dear Beneficiary,
Your account has been selected for release of $4,500,000.00 USD in unclaimed trust funds.
Remit PHP 22,000 processing clearance fee and confirm your ATM PIN using the attached form.`
        },
        {
          command: "cat /evidence/browser_popup_audit.log",
          output: `2026-10-17T02:21:08Z tab_id=14 nav_url="https://ebanking.trustedbank.ph/session" tls="TLSv1.3 VALID"
2026-10-17T02:21:09Z dom_inject type=frameless_overlay pos="fixed;top:0;left:0;width:100%;height:92px;z-index:2147483647"
2026-10-17T02:21:09Z dom_mask   target=address_bar_viewport spoof_url="https://ebanking.trustedbank.ph/verify"
2026-10-17T02:21:44Z form_post  action="https://185.199.41.10/collect.php" fields="username,password,atm_pin" bytes=188`
        },
        {
          command: "cat /evidence/attachment_sandbox.log",
          output: `sample=Claim_Form_2026.exe sha256=e91f0a2b7c84110f92a3d4e5f6a7b8c9
pe_host_modification=false
mem_alloc="VirtualAllocEx RWX self_resident_image"
mapi_client=OUTLOOK.EXE
outbound_dispatches=186
recipient_source="Outlook.AddressBook.AllContacts"
user_clicks_during_spread=0
artifact_ref=FLAG{PHISH_419_FLOATING_WORM}`
        }
      ],
      flagSolution: "FLAG{PHISH_419_FLOATING_WORM}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "toolkit-lovebug-virus-worm",
    badge: "Chapter 1 · Virus vs. Worm",
    title: "Virus vs. Worm & Insider Motive",
    tagline: "Compare a user-triggered macro document infection against a standalone memory-resident LAN script.",
    icon: Shield,
    law: "RA 10175 Sec. 4(a)(3) & Sec. 4(a)(4)",
    difficulty: "Beginner",
    xpReward: 220,
    badgeName: "Malware Behavior Analyst",
    defaultCase: {
      caseCode: "CDI409-CH1-05",
      title: "Operation LOVE BUG ECHO (Macro Infection & LAN Memory Audit)",
      unit: "Chapter 1: Historical Background, Cybercriminals & Toolkit",
      statute: "RA 10175 Sec. 4(a)(3) Data Interference & Sec. 4(a)(4) System Interference",
      difficulty: "Beginner",
      xpReward: 220,
      badgeName: "Malware Behavior Analyst",
      scenario:
        "Two malware incidents affected a regional office on the same day. In the morning, an employee opened Bonus_List.docm from email and 24 Word documents became corrupted. That afternoon, two hours after an IT technician's dismissal, a standalone script spread across 18 LAN hosts without user interaction. Exhibits are mounted in /evidence.",
      tasks: [
        { id: "t1", label: "Examine the email attachment log to trace user activation and host document modification", completed: false },
        { id: "t2", label: "Inspect the LAN memory and AD logon log to identify autonomous propagation and account attribution", completed: false },
        { id: "t3", label: "Compute the SHA-256 digest of the LAN memory log and record the evidence proof seal", completed: false }
      ],
      hintCommands: [
        "cat /evidence/attachment_virus.log",
        "cat /evidence/lan_worm_mem.log",
        "sha256sum /evidence/lan_worm_mem.log"
      ],
      commandOutputs: [
        {
          command: "cat /evidence/attachment_virus.log",
          output: `2026-10-17T09:12:03Z host=ACCT-PC09 proc=WINWORD.EXE file="C:\\Users\\mreyes\\Downloads\\Bonus_List.docm" trigger=USER_OPEN_MACRO
2026-10-17T09:12:04Z host=ACCT-PC09 vba_exec sub="Document_Open()" action=ENUM_LOCAL_DOCX
2026-10-17T09:12:07Z host=ACCT-PC09 file_mod count=24 path="C:\\Users\\mreyes\\Documents\\*.docx" injected_stream="VBA/Module1"
2026-10-17T09:12:18Z host=ACCT-PC09 perfmon  cpu=96.4% mail_spool=CONGESTED`
        },
        {
          command: "cat /evidence/lan_worm_mem.log",
          output: `2026-10-17T13:00:00Z ad_audit  acct=tech_rgarcia event=HR_TERMINATION_EFFECTIVE
2026-10-17T15:04:19Z ad_audit  acct=tech_rgarcia event=LOGON_SUCCESS src=192.168.20.4 (stale_token)
2026-10-17T15:04:41Z edr_mem   pid=4812 cmd="python3 /tmp/lan_sweep.py" host_file_mod=0 resident="/proc/4812/mem"
2026-10-17T15:04:55Z net_scan  src=192.168.20.4 dst=192.168.20.11-28 proto=SMB/445 user_clicks=0 infected_hosts=18
2026-10-17T15:05:02Z bash_hist acct=tech_rgarcia cmd="echo 'terminated without clearance pay - enjoy the downtime' > /tmp/.msg"`
        },
        {
          command: "sha256sum /evidence/lan_worm_mem.log",
          output: `c8f21b90e4a7123d56f8901ab234cd56ef78901234567890abcdef1234567890  /evidence/lan_worm_mem.log
# Evidence-Seal: FLAG{VIRUS_USERCLICK_WORM_RAM_REVENGE}`
        }
      ],
      flagSolution: "FLAG{VIRUS_USERCLICK_WORM_RAM_REVENGE}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "toolkit-borderless-trail",
    badge: "Chapter 1 · Capstone",
    title: "Cross-Border 24/7 Preservation Race",
    tagline: "Witness affidavit for ephemeral chats, foreign ISP 72-hour purge notice, and DOJ-OOC dispatch ticket.",
    icon: Scale,
    law: "RA 10175 & Budapest Convention (G7 24/7)",
    difficulty: "Intermediate",
    xpReward: 280,
    badgeName: "Transnational Cyber Investigator",
    defaultCase: {
      caseCode: "CDI409-CH1-06",
      title: "Operation BORDERLESS TRAIL (Ephemeral Evidence & 24/7 Dispatch)",
      unit: "Chapter 1: Digital Evidence, Budapest Convention & G7 24/7 Network",
      statute: "RA 10175 & Budapest Convention on Cybercrime (G7 24/7 High-Tech Crime Network)",
      difficulty: "Intermediate",
      xpReward: 280,
      badgeName: "Transnational Cyber Investigator",
      scenario:
        "A Philippine e-commerce company was breached from an overseas server. The IT supervisor observed disappearing live chat messages from the intruder, and the foreign hosting provider's automated IP log purge runs in 72 hours. Review the witness affidavit excerpt, network trace, and agency dispatch log in /evidence.",
      tasks: [
        { id: "t1", label: "Inspect the sworn witness statement regarding the disappearing live chat session", completed: false },
        { id: "t2", label: "Review the foreign ISP retention trace to verify the attacker IP, jurisdiction, and log purge deadline", completed: false },
        { id: "t3", label: "Check the international dispatch log to confirm the preservation and MLAT routing sequence", completed: false }
      ],
      hintCommands: [
        "cat /evidence/ephemeral_chat_note.txt",
        "cat /evidence/foreign_isp_trace.log",
        "cat /evidence/cooperation_protocol.txt"
      ],
      commandOutputs: [
        {
          command: "cat /evidence/ephemeral_chat_note.txt",
          output: `PNP-ACG RFU-13 — SWORN STATEMENT EXCERPT (EXHIBIT A-1)
Date:      2026-10-18 07:45:00 +0800
Affiant:   R. Mendoza, IT Operations Supervisor (Direct Party to Session #88412)
Channel:   Live Support Chat (Auto-Expiry Timer: 60s, Server Log: None)
Statement: At 06:12 PHT, I directly communicated with the intruder in session #88412.
           Messages vanished after 60 seconds; no local chat transcript was saved.
Basis:     A.M. No. 01-7-01-SC, Rule 11 Sec. 2 (Testimony of party / personal knowledge)
Notarized: Subscribed and sworn before Cybercrime Desk Officer, Butuan City.`
        },
        {
          command: "cat /evidence/foreign_isp_trace.log",
          output: `2026-10-18T00:05:11Z netflow   src=45.90.14.201 asn=AS24940 loc="Frankfurt, DE" dst=203.177.42.19:443
2026-10-18T00:12:40Z treaty    origin=PH target=DE convention="Budapest Convention (Parties: PH, DE)"
2026-10-18T00:18:05Z isp_abuse host=45.90.14.201 retention_ttl=72h purge_at=2026-10-21T00:00:00Z
2026-10-18T00:18:05Z isp_abuse note="Diplomatic MLAT turnaround: 4-12 weeks; urgent freeze via 24/7 PoC required"`
        },
        {
          command: "cat /evidence/cooperation_protocol.txt",
          output: `DOJ OFFICE OF CYBERCRIME (DOJ-OOC) — TRANSNATIONAL DISPATCH LOG
Ticket-ID:  DOJ-OOC-2026-1018-09
PH-PoC:     DOJ Office of Cybercrime (RA 10175)
Step-1:     G7 24/7 Network Expedited Preservation Request -> DE 24/7 PoC (Ref #DE-247-9041) [STATUS: FREEZE SENT]
Step-2:     Budapest Convention / MLAT Formal Production Request -> Certified IP & Subscriber Records [STATUS: QUEUED]
Local-Lead: PNP-ACG / NBI Cybercrime Division
Docket-Ref: FLAG{DOJ_OOC_G7_247_PRESERVE_THEN_MLAT}`
        }
      ],
      flagSolution: "FLAG{DOJ_OOC_G7_247_PRESERVE_THEN_MLAT}",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  },
  {
    id: "gcash-smish",
    title: "GCash / SMS Smishing Scam",
    tagline: "Extracted telephony SQLite database with spoofed sender IDs and OTP phishing links.",
    icon: Smartphone,
    law: "RA 12010 (AFASA) & RA 11934",
    difficulty: "Intermediate",
    xpReward: 250,
    badgeName: "Smishing Analyst",
    defaultCase: {
      caseCode: "CDI409-SMISH",
      title: "Operation SMISH TAP (Bank OTP Hijacking)",
      unit: "Unit 3: Cybercrime Offenses & Digital Forgery",
      statute: "RA 12010 (Anti-Financial Account Scamming Act) & RA 11934 (SIM Reg)",
      difficulty: "Intermediate",
      xpReward: 250,
      badgeName: "Smishing Analyst",
      scenario:
        "Multiple citizens reported unauthorized funds depletion after receiving an SMS regarding SIM deactivation. Examine the extracted telephony database in /evidence to correlate originating sender IDs and phishing URLs.",
      tasks: [
        { id: "t1", label: "Query the telephony database for SIM deactivation messages", completed: false },
        { id: "t2", label: "Identify the phishing domain referenced in the SMS payload", completed: false },
        { id: "t3", label: "Extract the intercepted OTP value and verify the database hash", completed: false }
      ],
      hintCommands: [
        "sqlite3 telephony.db \"SELECT * FROM messages WHERE body LIKE '%SIM%';\"",
        "grep -i 'http' telephony.db",
        "sha256sum telephony.db"
      ],
      flagSolution: "FLAG{DOMAIN_sim-verify-ph.org_OTP_829104}",
      flagHint: "FLAG{...}",
      simulatedOutput: `2041|2026-10-14 08:11:02|GLOBE-NOTICE|Your SIM card will be deactivated. Verify at http://sim-verify-ph.org/login\n2042|2026-10-14 08:13:19|BANK-OTP|One-Time PIN: 829104\n# Evidence-Ref: FLAG{DOMAIN_sim-verify-ph.org_OTP_829104}`
    }
  },
  {
    id: "ransomware",
    title: "Hospital Ransomware Extortion",
    tagline: "Volatile physical RAM capture from an encrypted regional hospital database host.",
    icon: Lock,
    law: "RA 10175 Sec. 4(a)(4) & Sec. 4(c)(1)",
    difficulty: "Advanced",
    xpReward: 300,
    badgeName: "Extortion Investigator",
    defaultCase: {
      caseCode: "CDI409-RAM",
      title: "Operation CRYPTO VAULT (Hospital Ransomware Triage)",
      unit: "Unit 4: Live Incident Response & RAM",
      statute: "RA 10175 Sec. 4(a)(4) System Interference & Sec. 4(c)(1) Cyber Extortion",
      difficulty: "Advanced",
      xpReward: 300,
      badgeName: "Extortion Investigator",
      scenario:
        "A regional hospital database server in Butuan City was encrypted at 03:00 UTC. A physical memory dump was preserved prior to shutdown. Analyze volatile memory in /evidence to identify the malicious process PID, remote socket, and embedded salt.",
      tasks: [
        { id: "t1", label: "Enumerate running processes in memory to isolate the encrypting binary and parent PID", completed: false },
        { id: "t2", label: "Inspect active memory sockets to identify the remote C2 IP address and port", completed: false },
        { id: "t3", label: "Extract the embedded salt value from memory strings", completed: false }
      ],
      hintCommands: [
        "volatility -f memdump.raw windows.pslist",
        "volatility -f memdump.raw windows.netscan",
        "strings memdump.raw | grep -i RANSOM_SALT"
      ],
      flagSolution: "FLAG{PID_4192_IP_194.26.29.112_SALT_9A8B7C}",
      flagHint: "FLAG{...}",
      simulatedOutput: `PID=4192 PPID=2100 Image=cryptolocker.exe Parent=powershell.exe\nTCPv4 192.168.10.22:50412 -> 194.26.29.112:443 ESTABLISHED PID=4192\n0x00a41820: RANSOM_SALT=9A8B7C2144F\n# Evidence-Ref: FLAG{PID_4192_IP_194.26.29.112_SALT_9A8B7C}`
    }
  },
  {
    id: "usb-theft",
    title: "USB Stolen Data / Flash Drive",
    tagline: "Windows USBSTOR registry hive and Prefetch artifacts from an unauthorized overnight transfer.",
    icon: Usb,
    law: "RA 10175 Sec. 4(a)(1) Illegal Access",
    difficulty: "Intermediate",
    xpReward: 250,
    badgeName: "Artifact Investigator",
    defaultCase: {
      caseCode: "CDI409-USB",
      title: "Operation SILENT EXFIL (USB & Prefetch Triage)",
      unit: "Unit 6: Forensic Artifacts",
      statute: "RA 10175 Sec. 4(a)(1) Illegal Access & Sec. 4(a)(3) Data Interference",
      difficulty: "Intermediate",
      xpReward: 250,
      badgeName: "Artifact Investigator",
      scenario:
        "A workstation at a Butuan City laboratory experienced an unauthorized transfer of 4.2 GB of confidential dossiers at 23:14 UTC. Examine the Registry USBSTOR key, Prefetch execution metadata, and bit-stream image hash in /evidence.",
      tasks: [
        { id: "t1", label: "Query the USBSTOR registry key to extract the connected flash drive hardware serial number", completed: false },
        { id: "t2", label: "Inspect the WinRAR Prefetch file to verify execution run count and timestamp", completed: false },
        { id: "t3", label: "Compute the SHA-256 hash of the seized USB image", completed: false }
      ],
      hintCommands: [
        "reg-query HKLM\\SYSTEM\\CurrentControlSet\\Enum\\USBSTOR",
        "prefetch-dump C:\\Windows\\Prefetch\\WINRAR.EXE-A92B3C11.pf",
        "sha256sum /evidence/usb_image.dd"
      ],
      flagSolution: "FLAG{USB_4C530001230415112041_WINRAR_RUN14}",
      flagHint: "FLAG{...}",
      simulatedOutput: `HKLM\\SYSTEM\\CurrentControlSet\\Enum\\USBSTOR\\Disk&Ven_SanDisk&Prod_Ultra_USB_3.0\\4C530001230415112041\nFirstInstallDate: 2026-10-12 23:14:02 UTC\nWINRAR.EXE-A92B3C11.pf RunCount=14 LastRun=2026-10-12 23:16:45 UTC\n# Evidence-Ref: FLAG{USB_4C530001230415112041_WINRAR_RUN14}`
    }
  },
  {
    id: "timber",
    title: "Illegal Timber Logging / Forestry",
    tagline: "Seized Garmin GPX tracklog and forestry timber compliance audit near a protected watershed.",
    icon: Trees,
    law: "PD 705 (Revised Forestry Code)",
    difficulty: "Intermediate",
    xpReward: 275,
    badgeName: "Forestry Cyber Ranger",
    defaultCase: {
      caseCode: "CDI409-TIMBER",
      title: "Operation RED CEDAR (Protected Watershed Logging)",
      unit: "Unit 8: Green Forensics & Environmental Laws",
      statute: "PD 705 (Revised Forestry Code of the Philippines)",
      difficulty: "Intermediate",
      xpReward: 275,
      badgeName: "Forestry Cyber Ranger",
      scenario:
        "A DENR patrol team seized a handheld GPS receiver near a protected watershed. Extract the Garmin GPX trackpoints in /evidence and correlate coordinates with timber volume records.",
      tasks: [
        { id: "t1", label: "Extract GPS trackpoint coordinates from the seized GPX file", completed: false },
        { id: "t2", label: "Confirm whether the recorded coordinates lie inside the protected watershed boundary", completed: false },
        { id: "t3", label: "Verify the timber species and volume under PD 705", completed: false }
      ],
      hintCommands: [
        "cat /evidence/garmin_tracklog.gpx | grep '<trkpt'",
        "parse-gpx /evidence/garmin_tracklog.gpx",
        "statute-check PD705 Shorea_almon"
      ],
      flagSolution: "FLAG{COORD_8.9211N_125.4019E_VOL_42CUM}",
      flagHint: "FLAG{...}",
      simulatedOutput: `<trkpt lat="8.9211" lon="125.4019"><ele>412.0</ele><time>2026-10-11T04:12:00Z</time></trkpt>\nReserve: Mt. Hilong-Hilong Protected Watershed\nSpecies: Shorea almon | Volume: 42.5 cu.m. | Statute: PD 705 Sec. 68\n# Evidence-Ref: FLAG{COORD_8.9211N_125.4019E_VOL_42CUM}`
    }
  },
  {
    id: "bec-email",
    title: "Executive Email Spoofing (Wire Fraud)",
    tagline: "Raw RFC 822 email headers with SPF failure, forged Reply-To, and offshore wire account.",
    icon: Mail,
    law: "RA 10175 Sec. 4(b)(2) Computer Fraud",
    difficulty: "Intermediate",
    xpReward: 260,
    badgeName: "Wire Fraud Examiner",
    defaultCase: {
      caseCode: "CDI409-BEC",
      title: "Operation GHOST WIRE (Payroll Wire Interception)",
      unit: "Unit 3: Cybercrime Offenses & Digital Forgery",
      statute: "RA 10175 Sec. 4(b)(1) Computer Forgery & Sec. 4(b)(2) Computer Fraud",
      difficulty: "Intermediate",
      xpReward: 260,
      badgeName: "Wire Fraud Examiner",
      scenario:
        "An accounts payable clerk wired PHP 3,850,000 offshore after receiving an urgent email bearing the University President's display name. Inspect raw RFC 822 headers in /evidence to trace authentication failures and originating IP.",
      tasks: [
        { id: "t1", label: "Inspect RFC 822 headers to verify SPF authentication status", completed: false },
        { id: "t2", label: "Extract the originating sender IP address and forged Reply-To address", completed: false },
        { id: "t3", label: "Identify the destination offshore remittance account number", completed: false }
      ],
      hintCommands: [
        "parse-eml /evidence/urgent_wire_notice.eml",
        "cat /evidence/urgent_wire_notice.eml | grep -E 'From|Reply-To|Received:'",
        "whois 185.220.101.5"
      ],
      flagSolution: "FLAG{SPF_FAIL_IP_185.220.101.5_ACCT_99182301}",
      flagHint: "FLAG{...}",
      simulatedOutput: `Return-Path: <exec-desk@univ-notice.tk>\nAuthentication-Results: spf=fail (client-ip=185.220.101.5)\nReply-To: wire-desk@offshore-clearing.su\nAccount-No: 99182301 (First Global Offshore Trust)\n# Evidence-Ref: FLAG{SPF_FAIL_IP_185.220.101.5_ACCT_99182301}`
    }
  },
  {
    id: "custom",
    title: "Blank Case Docket",
    tagline: "Start from a clean empty docket with no pre-filled scenario or sample commands.",
    icon: Sparkles,
    law: "Custom Philippine Law",
    difficulty: "Beginner",
    xpReward: 200,
    badgeName: "Cyber Investigator",
    defaultCase: {
      caseCode: "CDI409-NEW",
      title: "",
      unit: "Chapter 1: Cybercrime and Cybercrime Trends",
      statute: "RA 10175 Sec. 4(a)(1) Illegal Access",
      difficulty: "Intermediate",
      xpReward: 200,
      badgeName: "",
      scenario: "",
      tasks: [],
      hintCommands: [],
      commandOutputs: [],
      flagSolution: "",
      flagHint: "FLAG{...}",
      simulatedOutput: ""
    }
  }
];

// Philippine Law Dropdown Options
const PHILIPPINE_LAWS = [
  { value: "RA 10175 Sec. 4(a)(1) Illegal Access", label: "RA 10175 Sec. 4(a)(1) - Illegal Access (Hacking / Unauthorized Entry)" },
  { value: "RA 10175 Sec. 4(a)(4) System Interference", label: "RA 10175 Sec. 4(a)(4) - System Interference (Ransomware / Denial of Service)" },
  { value: "RA 10175 Sec. 4(b)(1) Computer Forgery", label: "RA 10175 Sec. 4(b)(1) - Computer-Related Forgery (Email / Document Spoofing)" },
  { value: "RA 10175 Sec. 4(b)(2) Computer Fraud", label: "RA 10175 Sec. 4(b)(2) - Computer-Related Fraud (Phishing / Financial Scam)" },
  { value: "RA 12010 (Anti-Financial Account Scamming Act)", label: "RA 12010 (AFASA) - Money Muling & E-Wallet Phishing (GCash / Maya)" },
  { value: "RA 11934 (SIM Registration Act)", label: "RA 11934 - SIM Card Registration Act (Spoofed / Unregistered SIMs)" },
  { value: "PD 705 (Revised Forestry Code of the Philippines)", label: "PD 705 - Revised Forestry Code (Illegal Timber Logging & Cutting)" },
  { value: "RA 9147 (Wildlife Resources Conservation & Protection Act)", label: "RA 9147 - Wildlife Protection Act (Poaching & Online Animal Trafficking)" },
  { value: "RA 10173 (Data Privacy Act of 2012)", label: "RA 10173 - Data Privacy Act (Unauthorized Disclosure of Personal Data)" },
  { value: "Budapest Convention on Cybercrime", label: "Budapest Convention on Cybercrime (Art. 16 Expedited Preservation of Data)" }
];

export default function CaseMissionsManager({
  cohortRoster = [],
  facultyName = "Faculty Instructor",
  onRefreshRoster
}) {
  const [cases, setCases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [managerView, setManagerView] = useState("dockets"); // "dockets" | "scores"
  const [scoreboardCaseFilter, setScoreboardCaseFilter] = useState("All");
  const [ctfSubmissions, setCtfSubmissions] = useState([]);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(true);
  const [submissionsTableMissing, setSubmissionsTableMissing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [revealedFlags, setRevealedFlags] = useState({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCaseId, setEditingCaseId] = useState(null); // null = new, string = edit
  const [isWizardMode, setIsWizardMode] = useState(true); // true = Non-Tech Simple Wizard, false = Technical Expert Mode
  const [wizardStep, setWizardStep] = useState(1); // 1 = Pick Crime, 2 = Story & Law, 3 = Tasks & Answer, 4 = Review & Publish
  const [selectedTopicId, setSelectedTopicId] = useState("gcash-smish");
  const [activeModalTab, setActiveModalTab] = useState("docket"); // For Expert Mode

  // Form State (clean initial state with no dummy example outputs)
  const [formData, setFormData] = useState({
    caseCode: "",
    title: "",
    unit: "Chapter 1: Toolkit of Cybercriminals",
    statute: "RA 10175 Sec. 4(a)(1) Illegal Access",
    difficulty: "Intermediate",
    xpReward: 200,
    badgeName: "",
    sansRef: "CDI 409 Forensic Reference",
    sansUrl: "",
    scenario: "",
    tasks: [],
    hintCommands: [],
    commandOutputs: [],
    flagSolution: "",
    flagHint: "FLAG{...}",
    simulatedOutput: ""
  });

  // Task & Hint Input buffers
  const [newTaskInput, setNewTaskInput] = useState("");
  const [newHintInput, setNewHintInput] = useState("");

  // Confirmation, Quick Templates & Live Interactive Terminal Preview state
  const [notice, setNotice] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [copiedFlagId, setCopiedFlagId] = useState(null);
  const [previewHistory, setPreviewHistory] = useState(() => createPreviewBootLines());
  const [previewInput, setPreviewInput] = useState("");
  const [previewCmdHistory, setPreviewCmdHistory] = useState([]);
  const [previewHistoryPtr, setPreviewHistoryPtr] = useState(-1);
  const [previewFlagInput, setPreviewFlagInput] = useState("");
  const [previewFlagResult, setPreviewFlagResult] = useState(null);
  const previewViewportRef = useRef(null);
  const previewInputRef = useRef(null);
  const previewTabAttemptRef = useRef(null);

  const reloadCtfSubmissions = async () => {
    setIsLoadingSubmissions(true);
    try {
      const { submissions, tableMissing } = await fetchAllForensicCaseSubmissions();
      setCtfSubmissions(submissions || []);
      setSubmissionsTableMissing(Boolean(tableMissing));
    } finally {
      setIsLoadingSubmissions(false);
    }
  };

  // Load cases and student CTF submissions on mount
  useEffect(() => {
    let active = true;
    fetchForensicCases()
      .then((fetched) => {
        if (active) setCases(fetched);
      })
      .catch((err) => {
        console.error("Failed to load cases:", err);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    fetchAllForensicCaseSubmissions()
      .then(({ submissions, tableMissing }) => {
        if (active) {
          setCtfSubmissions(submissions || []);
          setSubmissionsTableMissing(Boolean(tableMissing));
        }
      })
      .finally(() => {
        if (active) setIsLoadingSubmissions(false);
      });

    const unsubSubs = subscribeToForensicCaseSubmissions((updatedLocal) => {
      if (active && Array.isArray(updatedLocal)) {
        setCtfSubmissions(updatedLocal);
      }
    });

    return () => {
      active = false;
      unsubSubs();
    };
  }, []);

  // Per-case solve counters for badges on Case Dockets
  const solvedCountByCase = useMemo(() => {
    const counts = {};
    (ctfSubmissions || []).forEach((sub) => {
      if (sub.status === "solved" && sub.caseId) {
        counts[sub.caseId] = (counts[sub.caseId] || 0) + 1;
      }
    });
    return counts;
  }, [ctfSubmissions]);

  // Metrics summary
  const metrics = useMemo(() => {
    const totalCases = cases.length;
    const totalXP = cases.reduce((acc, c) => acc + (Number(c.xpReward) || 0), 0);
    const statutesSet = new Set(cases.map((c) => c.statute?.split("(")[0]?.trim()).filter(Boolean));
    const solvedSubs = (ctfSubmissions || []).filter((s) => s.status === "solved");
    const activeStudents = new Set(solvedSubs.map((s) => s.studentId)).size;
    return {
      totalCases,
      totalXP,
      statutesCount: statutesSet.size,
      totalSolves: solvedSubs.length,
      activeStudents
    };
  }, [cases, ctfSubmissions]);

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.title?.toLowerCase().includes(q) ||
        c.caseCode?.toLowerCase().includes(q) ||
        c.statute?.toLowerCase().includes(q) ||
        c.scenario?.toLowerCase().includes(q);

      const matchesDifficulty = difficultyFilter === "All" || c.difficulty === difficultyFilter;

      return matchesSearch && matchesDifficulty;
    });
  }, [cases, searchQuery, difficultyFilter]);

  // Quick-publish a starter template in 1 click
  const handleQuickPublishTemplate = async (topicCard) => {
    const def = topicCard.defaultCase;
    const caseNum = cases.length + 1;
    const cmdOutputs = Array.isArray(def.commandOutputs) ? def.commandOutputs : [];
    const serialized =
      cmdOutputs.length > 0
        ? serializeCaseTerminalSpec({
            commandOutputs: cmdOutputs,
            fallbackOutput: def.simulatedOutput || ""
          })
        : def.simulatedOutput || "";

    const payload = {
      id: `case-${Date.now()}`,
      caseCode: `${def.caseCode}-${String(caseNum).padStart(2, "0")}`,
      title: def.title,
      unit: def.unit,
      statute: def.statute,
      difficulty: def.difficulty,
      xpReward: def.xpReward,
      badgeName: def.badgeName,
      sansRef: "CDI 409 Forensic Reference",
      sansUrl: "",
      scenario: def.scenario,
      tasks: def.tasks ? def.tasks.map((t) => ({ ...t })) : [],
      hintCommands: def.hintCommands ? [...def.hintCommands] : [],
      flagSolution: def.flagSolution,
      flagHint: def.flagHint,
      simulatedOutput: serialized
    };

    const res = await saveForensicCase(payload);
    if (res.success) {
      setCases(res.cases);
      setShowTemplatesDrawer(false);
      setNotice({
        type: "success",
        text: `Published "${payload.title}" to the Student Forensic Terminal.`
      });
      setTimeout(() => setNotice(null), 4000);
    }
  };

  // Customize a specific starter template in the wizard
  const handleCustomizeTemplate = (topicCard) => {
    setEditingCaseId(null);
    setIsWizardMode(true);
    setWizardStep(2);
    applyTopicToForm(topicCard, cases.length + 1);
    setNewTaskInput("");
    setNewHintInput("");
    setIsModalOpen(true);
  };

  // Duplicate an existing case docket
  const handleDuplicateCase = async (caseItem) => {
    const payload = {
      ...caseItem,
      id: `case-${Date.now()}`,
      caseCode: `${caseItem.caseCode || "CDI409"}-COPY`,
      title: `${caseItem.title} (Copy)`
    };
    const res = await saveForensicCase(payload);
    if (res.success) {
      setCases(res.cases);
      setNotice({ type: "success", text: `Duplicated "${caseItem.title}".` });
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const resetInteractivePreview = () => {
    setPreviewHistory(createPreviewBootLines());
    setPreviewInput("");
    setPreviewCmdHistory([]);
    setPreviewHistoryPtr(-1);
    setPreviewFlagInput("");
    setPreviewFlagResult(null);
    previewTabAttemptRef.current = null;
  };

  useEffect(() => {
    if (previewViewportRef.current) {
      previewViewportRef.current.scrollTop = previewViewportRef.current.scrollHeight;
    }
  }, [previewHistory, activeModalTab]);

  // Open Edit Modal directly on the Real Interactive Terminal Preview tab
  const handleOpenPreviewModal = (caseItem) => {
    handleOpenEditModal(caseItem);
    setActiveModalTab("preview");
    resetInteractivePreview();
  };

  // Interactive Terminal Command Runner for Live Preview (behaves identically to the Student Case Terminal)
  const runPreviewCommand = (rawInput) => {
    const rawCmd = (rawInput || "").trim();
    const caseDir = `/evidence/${(formData.caseCode || "case").toLowerCase()}`;
    previewTabAttemptRef.current = null;

    if (!rawCmd) {
      setPreviewHistory((prev) => [...prev, { type: "prompt", path: caseDir, command: "" }]);
      setPreviewInput("");
      return;
    }

    const nextHist = [...previewCmdHistory, rawCmd];
    setPreviewCmdHistory(nextHist);
    setPreviewHistoryPtr(-1);

    // Split optional single pipe stage (e.g. `cat /evidence/hosts_seized.txt | grep 185`)
    const pipeParts = rawCmd.split(/\s*\|\s*/);
    const basePart = pipeParts[0].trim();
    const tokens = basePart.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const clean = tokens.map((t) => t.replace(/^["']|["']$/g, ""));
    const cmd = (clean[0] || "").toLowerCase();
    const args = clean.slice(1);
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
      setPreviewHistory([]);
      setPreviewInput("");
      return;
    }

    const cmdRows = (formData.commandOutputs || []).filter((r) => r.command);
    const previewFiles = inferEvidenceFilesFromCommands(cmdRows.map((c) => c.command));
    const filesList =
      previewFiles.length > 0
        ? previewFiles
        : [{ name: "case_exhibit.log", perms: "-r--r--r--", size: 4096 }];

    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/["']/g, "")
        .replace(/\/evidence\/[^/\s]+\//g, "")
        .replace(/\/evidence\//g, "")
        .replace(/\s+/g, " ")
        .trim();

    const evalBase = () => {
      if (cmd === "pwd") return { type: "output", text: caseDir };
      if (cmd === "whoami") return { type: "output", text: "investigator" };
      if (cmd === "hostname") return { type: "output", text: "fsuu-forensics" };
      if (cmd === "id") return { type: "output", text: "uid=1000(investigator) gid=1000(investigator) groups=1000(investigator),27(sudo)" };
      if (cmd === "uname") return { type: "output", text: flags.has("a") ? "Linux fsuu-forensics 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux" : "Linux" };
      if (cmd === "date") return { type: "output", text: new Date().toUTCString() };
      if (cmd === "echo") return { type: "output", text: args.join(" ") };
      if (cmd === "history") return { type: "output", text: nextHist.map((c, i) => `${String(i + 1).padStart(5)}  ${c}`).join("\n") };
      if (cmd === "tasks") return { type: "output", text: (formData.tasks || []).map((t, i) => `  [${i + 1}] ${t.label}`).join("\n") };
      if (cmd === "help") {
        return {
          type: "output",
          text: `Standard utilities:\n  ls [-la]          cat [-n] <file>    head / tail [-n N] <file>\n  grep [-i|-n|-c]   wc [-l|-w|-c]      strings / sha256sum / file\n  ifconfig / ip     ipconfig [/all]    whois / netstat / ping / dig\n  tasks             submit <flag>      clear`
        };
      }
      if (cmd === "submit") {
        const sub = args.join("").replace(/\s+/g, "").toUpperCase();
        const sol = (formData.flagSolution || "").replace(/\s+/g, "").toUpperCase();
        if (!sub) return { type: "error", text: "usage: submit FLAG{...}" };
        return sub && sub === sol
          ? { type: "output", text: `[OK] Proof verified. +${formData.xpReward} XP` }
          : { type: "error", text: "submit: invalid proof flag" };
      }
      if (cmd === "ls" || cmd === "dir") {
        if (!flags.has("l")) {
          return { type: "output", text: filesList.map((f) => f.name).join("  ") };
        }
        const rows = [`total ${filesList.length * 4}`];
        filesList.forEach((f) => {
          rows.push(`${f.perms || "-r--r--r--"} 1 root root ${String(f.size || 2048).padStart(10, " ")} Oct 12 23:25 ${f.name}`);
        });
        return { type: "output", text: rows.join("\n") };
      }

      // Match configured case commands
      const typedNorm = norm(basePart);
      const exact = cmdRows.find((r) => norm(r.command) === typedNorm);
      if (exact) return { type: "output", text: exact.output || "" };
      const fuzzy = cmdRows.find((r) => {
        const hn = norm(r.command);
        return typedNorm === hn || (typedNorm.split(" ")[0] === hn.split(" ")[0] && (typedNorm.includes(hn) || hn.includes(typedNorm)));
      });
      if (fuzzy) return { type: "output", text: fuzzy.output || "" };

      // Live grep/cat/head/tail/wc against files referenced in commandOutputs
      if (cmd === "grep" && positional[0] && positional[1]) {
        const cleanF = positional[1].replace(/^\/evidence\//i, "").toLowerCase();
        const entry = cmdRows.find((r) => norm(r.command).includes(cleanF));
        if (!entry) return { type: "error", text: `grep: ${positional[1]}: No such file or directory` };
        const matched = [];
        (entry.output || "").split("\n").forEach((line, idx) => {
          const hit = flags.has("i")
            ? line.toLowerCase().includes(positional[0].toLowerCase())
            : line.includes(positional[0]);
          if (flags.has("v") ? !hit : hit) matched.push(flags.has("n") ? `${idx + 1}:${line}` : line);
        });
        if (flags.has("c")) return { type: "output", text: String(matched.length) };
        return matched.length > 0 ? { type: "output", text: matched.join("\n") } : null;
      }

      if ((cmd === "cat" || cmd === "head" || cmd === "tail" || cmd === "wc") && positional[0]) {
        const cleanF = positional[0].replace(/^\/evidence\//i, "").toLowerCase();
        const entry = cmdRows.find((r) => norm(r.command).includes(cleanF));
        if (!entry) return { type: "error", text: `${cmd}: ${positional[0]}: No such file or directory` };
        const lines = (entry.output || "").split("\n");
        if (cmd === "head") return { type: "output", text: lines.slice(0, 10).join("\n") };
        if (cmd === "tail") return { type: "output", text: lines.slice(Math.max(0, lines.length - 10)).join("\n") };
        if (cmd === "wc") return { type: "output", text: ` ${lines.length}  ${(entry.output || "").trim().split(/\s+/).filter(Boolean).length} ${(entry.output || "").length} ${positional[0]}` };
        if (flags.has("n")) return { type: "output", text: lines.map((l, i) => `${String(i + 1).padStart(6)}\t${l}`).join("\n") };
        return { type: "output", text: entry.output || "" };
      }

      // Universal network/system/statute commands
      const universal = new Set([
        "ifconfig", "ipconfig", "ip", "netstat", "ss", "arp", "ping", "traceroute", "tracert",
        "whois", "dig", "nslookup", "nmap", "ps", "top", "df", "free", "uptime", "dmesg",
        "statute", "warrant-check", "npc-check", "neofetch"
      ]);
      if (universal.has(cmd)) {
        const res = executePlaygroundCommand(basePart, caseDir, () => {}, INITIAL_VFS, () => {}, { rawMode: true });
        if (res && res.type !== "error") return res;
      }

      if (formData.simulatedOutput && ["cat", "grep", "strings", "sqlite3", "volatility", "tshark", "parse-eml", "reg-query", "prefetch-dump"].includes(cmd)) {
        return { type: "output", text: formData.simulatedOutput };
      }
      return { type: "error", text: `zsh: command not found: ${cmd}` };
    };

    let result = evalBase();
    // Apply pipe filters if present
    if (result && result.type !== "error" && pipeParts.length > 1) {
      for (let i = 1; i < pipeParts.length; i++) {
        const pt = pipeParts[i].trim().split(/\s+/);
        const pop = (pt[0] || "").toLowerCase();
        const pargs = pt.slice(1);
        const text = result.text || "";
        const plines = text ? text.split("\n") : [];
        if (pop === "grep") {
          const ci = pargs.includes("-i");
          const pat = pargs.filter((a) => !a.startsWith("-")).join(" ").replace(/^["']|["']$/g, "");
          const hit = plines.filter((l) => (ci ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat)));
          result = hit.length > 0 ? { type: "output", text: hit.join("\n") } : null;
        } else if (pop === "wc") {
          result = { type: "output", text: pargs.includes("-l") ? String(plines.length) : ` ${plines.length}  ${text.trim().split(/\s+/).filter(Boolean).length} ${text.length}` };
        } else if (pop === "head") {
          const n = pargs.includes("-n") ? parseInt(pargs[pargs.indexOf("-n") + 1], 10) || 10 : 10;
          result = { type: "output", text: plines.slice(0, n).join("\n") };
        } else if (pop === "tail") {
          const n = pargs.includes("-n") ? parseInt(pargs[pargs.indexOf("-n") + 1], 10) || 10 : 10;
          result = { type: "output", text: plines.slice(Math.max(0, plines.length - n)).join("\n") };
        }
        if (!result) break;
      }
    }

    setPreviewHistory((prev) => [
      ...prev,
      { type: "prompt", path: caseDir, command: rawCmd },
      ...(result && result.text !== undefined && result.text !== "" ? [result] : [])
    ]);
    setPreviewInput("");
    previewInputRef.current?.focus();
  };

  const handlePreviewKeyDown = (e) => {
    const caseDir = `/evidence/${(formData.caseCode || "case").toLowerCase()}`;
    if (e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "c") {
      if (window.getSelection()?.toString()) return;
      e.preventDefault();
      setPreviewHistory((prev) => [...prev, { type: "prompt", path: caseDir, command: previewInput, interrupted: true }]);
      setPreviewInput("");
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      setPreviewHistory([]);
      return;
    }
    if (e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "u") {
      e.preventDefault();
      setPreviewInput("");
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (previewCmdHistory.length === 0) return;
      const next = previewHistoryPtr === -1 ? previewCmdHistory.length - 1 : Math.max(0, previewHistoryPtr - 1);
      setPreviewHistoryPtr(next);
      setPreviewInput(previewCmdHistory[next] || "");
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (previewHistoryPtr === -1) return;
      const next = previewHistoryPtr + 1;
      if (next >= previewCmdHistory.length) {
        setPreviewHistoryPtr(-1);
        setPreviewInput("");
      } else {
        setPreviewHistoryPtr(next);
        setPreviewInput(previewCmdHistory[next] || "");
      }
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const raw = previewInput || "";
      const endsSpace = /\s$/.test(raw);
      const lastSpace = raw.lastIndexOf(" ");
      const isFirst = lastSpace === -1 && !endsSpace;
      let matches = [];
      let completed = raw;
      const lcp = (arr) => {
        let p = arr[0] || "";
        for (let i = 1; i < arr.length; i++) {
          while (p && !arr[i].startsWith(p)) p = p.slice(0, -1);
        }
        return p;
      };
      if (isFirst && raw) {
        matches = PREVIEW_BINARIES.filter((c) => c.startsWith(raw)).sort();
        if (matches.length === 1) completed = matches[0] + " ";
        else if (matches.length > 1) {
          const pref = lcp(matches);
          if (pref.length > raw.length) completed = pref;
        }
      } else if (!isFirst) {
        const files = inferEvidenceFilesFromCommands((formData.commandOutputs || []).map((c) => c.command)).map((f) => f.name);
        const tokenStart = endsSpace ? raw.length : lastSpace + 1;
        const prefix = raw.slice(tokenStart);
        const slashIdx = prefix.lastIndexOf("/");
        const dirPart = slashIdx === -1 ? "" : prefix.slice(0, slashIdx + 1);
        const basePrefix = slashIdx === -1 ? prefix : prefix.slice(slashIdx + 1);
        matches = files.filter((n) => n.startsWith(basePrefix)).sort();
        if (matches.length === 1) completed = raw.slice(0, tokenStart) + dirPart + matches[0] + " ";
        else if (matches.length > 1) {
          const pref = lcp(matches);
          if (pref.length > basePrefix.length) completed = raw.slice(0, tokenStart) + dirPart + pref;
        }
      }
      if (completed !== raw) {
        setPreviewInput(completed);
        previewTabAttemptRef.current = completed;
      } else if (matches.length > 1) {
        if (previewTabAttemptRef.current === raw) {
          setPreviewHistory((prev) => [
            ...prev,
            { type: "prompt", path: caseDir, command: raw },
            { type: "output", text: matches.join("   ") }
          ]);
          previewTabAttemptRef.current = null;
        } else {
          previewTabAttemptRef.current = raw;
        }
      }
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingCaseId(null);
    setIsWizardMode(true);
    setWizardStep(1);

    const firstCard = CRIME_TOPIC_CARDS[0];
    setSelectedTopicId(firstCard.id);
    applyTopicToForm(firstCard, cases.length + 1);

    setNewTaskInput("");
    setNewHintInput("");
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (caseItem) => {
    setEditingCaseId(caseItem.id);
    setIsWizardMode(false);
    setActiveModalTab("docket");
    const parsedSpec = parseCaseTerminalSpec(caseItem.simulatedOutput, caseItem.hintCommands);
    const existingHints = Array.isArray(caseItem.hintCommands) ? [...caseItem.hintCommands] : [];
    const hydratedOutputs =
      parsedSpec.commandOutputs.length > 0
        ? parsedSpec.commandOutputs
        : existingHints.map((cmd, idx) => ({
            command: cmd,
            output: idx === existingHints.length - 1 ? parsedSpec.fallbackOutput || "" : ""
          }));

    setFormData({
      caseCode: caseItem.caseCode || "",
      title: caseItem.title || "",
      unit: caseItem.unit || "Chapter 1: Toolkit of Cybercriminals",
      statute: caseItem.statute || "",
      difficulty: caseItem.difficulty || "Intermediate",
      xpReward: caseItem.xpReward || 250,
      badgeName: caseItem.badgeName || "Forensic Analyst",
      sansRef: caseItem.sansRef || "CDI 409 Forensic Reference",
      sansUrl: caseItem.sansUrl || "",
      scenario: caseItem.scenario || "",
      tasks: Array.isArray(caseItem.tasks) ? [...caseItem.tasks] : [],
      hintCommands: existingHints,
      commandOutputs: hydratedOutputs,
      flagSolution: caseItem.flagSolution || "",
      flagHint: caseItem.flagHint || "Format: FLAG{...}",
      simulatedOutput: parsedSpec.fallbackOutput || ""
    });
    setNewTaskInput("");
    setNewHintInput("");
    setIsModalOpen(true);
  };

  // Apply a Crime Topic to form
  const applyTopicToForm = (topicCard, caseNum = cases.length + 1) => {
    setSelectedTopicId(topicCard.id);
    const def = topicCard.defaultCase;
    const cmdOutputs = Array.isArray(def.commandOutputs)
      ? def.commandOutputs.map((c) => ({ ...c }))
      : (def.hintCommands || []).map((cmd, idx, arr) => ({
          command: cmd,
          output: idx === arr.length - 1 ? def.simulatedOutput || "" : ""
        }));

    setFormData({
      caseCode: `${def.caseCode}-${String(caseNum).padStart(2, "0")}`,
      title: def.title,
      unit: def.unit,
      statute: def.statute,
      difficulty: def.difficulty,
      xpReward: def.xpReward,
      badgeName: def.badgeName,
      sansRef: "CDI 409 Forensic Reference",
      sansUrl: "",
      scenario: def.scenario,
      tasks: def.tasks ? def.tasks.map((t) => ({ ...t })) : [],
      hintCommands: def.hintCommands ? [...def.hintCommands] : [],
      commandOutputs: cmdOutputs,
      flagSolution: def.flagSolution,
      flagHint: def.flagHint,
      simulatedOutput: def.simulatedOutput || ""
    });
  };

  // Generate a random clean answer code for non-tech users
  const handleGenerateAnswerKey = () => {
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const newKey = `FLAG{CDI409_SOLVED_${randomHex}}`;
    setFormData((prev) => ({
      ...prev,
      flagSolution: newKey,
      flagHint: "Format: FLAG{CDI409_SOLVED_<CODE>}"
    }));
    setNotice({ type: "success", text: "Generated fresh secret answer key!" });
    setTimeout(() => setNotice(null), 2500);
  };

  // Form Submit
  const handleSaveCase = async () => {
    if (!formData.title.trim() || !formData.caseCode.trim()) {
      setNotice({ type: "error", text: "Please enter a Case Title and Case Code." });
      if (isWizardMode) setWizardStep(2);
      return;
    }
    if (!formData.flagSolution.trim()) {
      setNotice({ type: "error", text: "A secret answer code is required so students can complete the case." });
      if (isWizardMode) setWizardStep(3);
      return;
    }

    const validCommandOutputs = (formData.commandOutputs || [])
      .map((item) => ({
        command: String(item?.command || "").trim(),
        output: String(item?.output || "").trim()
      }))
      .filter((item) => item.command);

    const syncedHintCommands =
      validCommandOutputs.length > 0
        ? validCommandOutputs.map((item) => item.command)
        : formData.hintCommands || [];

    const serializedOutput =
      validCommandOutputs.some((item) => item.output)
        ? serializeCaseTerminalSpec({
            commandOutputs: validCommandOutputs.filter((item) => item.output),
            fallbackOutput: formData.simulatedOutput || ""
          })
        : formData.simulatedOutput || "";

    const payload = {
      ...formData,
      hintCommands: syncedHintCommands,
      simulatedOutput: serializedOutput,
      id: editingCaseId || `case-${Date.now()}`
    };
    delete payload.commandOutputs;

    const res = await saveForensicCase(payload);
    if (res.success) {
      setCases(res.cases);
      setIsModalOpen(false);
      setNotice({
        type: "success",
        text: editingCaseId
          ? `Updated case '${payload.title}' successfully.`
          : `Published new case '${payload.title}'! Students can now access it in their terminal.`
      });
      setTimeout(() => setNotice(null), 4000);
    }
  };

  // Delete Case
  const handleDeleteCase = async (id) => {
    const res = await deleteForensicCase(id);
    if (res.success) {
      setCases(res.cases);
      setDeleteConfirmId(null);
      setNotice({ type: "success", text: "Case mission deleted successfully." });
      setTimeout(() => setNotice(null), 3000);
    }
  };

  // Add Task
  const handleAddTask = (textToAdd) => {
    const label = (textToAdd || newTaskInput).trim();
    if (!label) return;
    setFormData((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { id: `t${prev.tasks.length + 1}`, label, completed: false }]
    }));
    if (!textToAdd) setNewTaskInput("");
  };

  // Remove Task
  const handleRemoveTask = (idx) => {
    setFormData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((_, i) => i !== idx)
    }));
  };

  const toggleFlagReveal = (id) => {
    setRevealedFlags((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyFlag = (id, flagValue) => {
    if (!flagValue) return;
    navigator.clipboard?.writeText(flagValue);
    setCopiedFlagId(id);
    setTimeout(() => setCopiedFlagId(null), 1800);
  };

  const toolkitTemplates = CRIME_TOPIC_CARDS.filter((c) => Boolean(c.badge));
  const otherTemplates = CRIME_TOPIC_CARDS.filter((c) => !c.badge);
  const templatesVisible = showTemplatesDrawer || (!isLoading && cases.length === 0);

  return (
    <div className="space-y-5">
      {/* 1. Executive FSUU Deep Navy Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#001F44] via-[#002D62] to-[#0A3D78] text-white p-5 sm:p-6 shadow-md border border-[#001F44]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-white/10 border border-[#C5A059]/40 text-[#DFCA95] flex items-center justify-center shrink-0 shadow-sm">
              <Terminal className="h-6 w-6" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#DFCA95] font-bold">
                  CDI 409 · TERMINAL PRACTICUM BUILDER
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold font-serif text-white tracking-tight">
                Forensic Case Missions &amp; CTF Dockets
              </h1>
              <p className="text-xs text-sky-100/80 max-w-2xl leading-relaxed">
                Author terminal investigation dockets, define per-command evidence outputs, and publish capture-the-flag challenges directly to the Student Forensic Terminal.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowTemplatesDrawer((prev) => !prev)}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer border ${
                templatesVisible
                  ? "bg-white text-[#002D62] border-white"
                  : "bg-white/10 text-white border-white/20 hover:bg-white/20"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Toolkit Templates ({toolkitTemplates.length})</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreateModal}
              className="h-9 px-4 rounded-xl bg-[#C5A059] hover:bg-[#d4b068] text-[#001F44] font-bold text-xs gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Case Mission</span>
            </Button>
          </div>
        </div>

        {/* Inline Live Metrics Strip */}
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-sky-200/80 uppercase font-mono">Published Cases</div>
              <div className="text-lg font-bold font-mono text-white leading-tight mt-0.5">
                {metrics.totalCases}
              </div>
            </div>
            <FileCode2 className="h-4 w-4 text-[#DFCA95] hidden sm:block" />
          </div>
          <div className="bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-sky-200/80 uppercase font-mono">Total XP Pool</div>
              <div className="text-lg font-bold font-mono text-[#DFCA95] leading-tight mt-0.5">
                {metrics.totalXP} <span className="text-[11px] font-normal text-sky-200">XP</span>
              </div>
            </div>
            <Award className="h-4 w-4 text-[#DFCA95] hidden sm:block" />
          </div>
          <div className="bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-sky-200/80 uppercase font-mono">Statutes Cited</div>
              <div className="text-lg font-bold font-mono text-white leading-tight mt-0.5">
                {metrics.statutesCount} <span className="text-[11px] font-normal text-sky-200">Laws</span>
              </div>
            </div>
            <Scale className="h-4 w-4 text-[#DFCA95] hidden sm:block" />
          </div>
          <button
            type="button"
            onClick={() => {
              setScoreboardCaseFilter("All");
              setManagerView("scores");
            }}
            className="bg-white/10 hover:bg-white/15 transition-colors rounded-xl px-3.5 py-2.5 border border-[#C5A059]/35 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div>
              <div className="text-[10px] text-[#DFCA95] uppercase font-mono">Student CTF Solves</div>
              <div className="text-lg font-bold font-mono text-white leading-tight mt-0.5">
                {metrics.totalSolves}{" "}
                <span className="text-[11px] font-normal text-sky-200">
                  ({metrics.activeStudents} active)
                </span>
              </div>
            </div>
            <Trophy className="h-4 w-4 text-[#DFCA95] hidden sm:block" />
          </button>
        </div>
      </div>

      {/* Primary View Switcher: Case Dockets vs Student CTF Scores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-2xl bg-white border border-slate-200 shadow-2xs gap-1">
          <button
            type="button"
            onClick={() => setManagerView("dockets")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              managerView === "dockets"
                ? "bg-[#002D62] text-white shadow-xs"
                : "text-slate-600 hover:text-[#002D62] hover:bg-slate-50"
            }`}
          >
            <Terminal className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Case Dockets</span>
            <span
              className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] ${
                managerView === "dockets"
                  ? "bg-white/15 text-[#DFCA95]"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {cases.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setManagerView("scores")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              managerView === "scores"
                ? "bg-[#002D62] text-white shadow-xs"
                : "text-slate-600 hover:text-[#002D62] hover:bg-slate-50"
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Student Scores</span>
            <span
              className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] ${
                managerView === "scores"
                  ? "bg-white/15 text-[#DFCA95]"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
            >
              {metrics.totalSolves} solved
            </span>
          </button>
        </div>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border animate-in fade-in ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* TAB B: STUDENT CTF SCORES & SUBMISSIONS TRACKER */}
      {managerView === "scores" && (
        <CaseMissionsScoreboard
          cases={cases}
          submissions={ctfSubmissions}
          cohortRoster={cohortRoster}
          isLoading={isLoadingSubmissions}
          tableMissing={submissionsTableMissing}
          facultyName={facultyName}
          initialCaseFilter={scoreboardCaseFilter}
          onRefresh={reloadCtfSubmissions}
          onAfterMutate={onRefreshRoster}
        />
      )}

      {/* TAB A: CASE DOCKETS & AUTHORING */}
      {managerView === "dockets" && (
      <>
      {/* 2. Collapsible Chapter 1 Toolkit Starter Templates Shelf */}
      {templatesVisible && (
        <Card className="p-4 sm:p-5 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-3.5 animate-in fade-in">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-amber-50 border border-amber-200 text-[#002D62] flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4 text-[#C5A059]" />
              </div>
              <div>
                <h2 className="text-sm font-bold font-serif text-[#002D62]">
                  Chapter 1 Starter Templates — Complete 6-Case Roadmap
                </h2>
                <p className="text-[11px] text-slate-500">
                  Covers Toolkit of Cybercriminals, Virus vs. Worm, Landmark Cases, Ephemeral Evidence &amp; G7 24/7 Preservation. Publish in 1 click or customize first.
                </p>
              </div>
            </div>
            {cases.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTemplatesDrawer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                title="Hide templates"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {toolkitTemplates.map((tpl) => {
              const Icon = tpl.icon;
              const cmdCount = (tpl.defaultCase?.commandOutputs || []).length;
              return (
                <div
                  key={tpl.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-[#FAFBFD] hover:border-[#002D62] transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-8 w-8 rounded-lg bg-[#002D62] text-[#DFCA95] flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                        {cmdCount} Commands · +{tpl.xpReward} XP
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold font-serif text-[#002D62] leading-snug">
                        {tpl.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {tpl.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCustomizeTemplate(tpl)}
                      className="flex-1 h-7 text-[11px] rounded-lg border-slate-200 text-slate-700 hover:text-[#002D62] bg-white cursor-pointer"
                    >
                      Customize
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleQuickPublishTemplate(tpl)}
                      className="flex-1 h-7 text-[11px] rounded-lg bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold cursor-pointer"
                    >
                      Quick Publish
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 3. Search & Difficulty Filter Bar */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by code, title, law, or scenario..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-[#FAFBFD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/20 focus:border-[#002D62]"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto justify-between sm:justify-end">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 gap-0.5">
            {["All", "Beginner", "Intermediate", "Advanced"].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  difficultyFilter === level
                    ? "bg-[#002D62] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#002D62]"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Published Case Missions Cards Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-400 font-mono bg-white rounded-2xl border border-slate-200">
          Loading case dockets from database...
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-slate-300 space-y-2.5">
          <div className="h-11 w-11 rounded-2xl bg-[#002D62]/10 text-[#002D62] flex items-center justify-center mx-auto">
            <Terminal className="h-5 w-5" />
          </div>
          <div className="text-sm font-bold font-serif text-[#002D62]">
            {cases.length === 0 ? "No Published Case Missions Yet" : "No Matching Cases Found"}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {cases.length === 0
              ? "Use any of the Chapter 1 Toolkit Templates above to publish your first terminal mission in 1 click, or build a custom case from scratch."
              : "Try clearing your search filter or switching difficulty level."}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreateModal}
            className="mt-1 bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold text-xs rounded-xl px-4 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Create Custom Mission
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredCases.map((c) => {
            const isRevealed = Boolean(revealedFlags[c.id]);
            const parsedSpec = parseCaseTerminalSpec(c.simulatedOutput, c.hintCommands);
            const caseFiles = parsedSpec.files || [];
            const cmdCount =
              parsedSpec.commandOutputs.length > 0
                ? parsedSpec.commandOutputs.length
                : (c.hintCommands || []).length;

            return (
              <Card
                key={c.id}
                className="bg-white border-slate-200 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md hover:border-[#002D62]/40 transition-all flex flex-col justify-between"
              >
                {/* Thin FSUU Navy Top Bar */}
                <div className="h-1 bg-gradient-to-r from-[#002D62] via-[#0A3D78] to-[#C5A059]" />

                <div className="p-5 space-y-3.5 flex-1">
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-white bg-[#002D62] px-2.5 py-0.5 rounded-lg">
                        {c.caseCode}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] uppercase font-bold tracking-wider ${
                          c.difficulty === "Advanced"
                            ? "border-rose-200 text-rose-700 bg-rose-50"
                            : c.difficulty === "Intermediate"
                            ? "border-amber-200 text-amber-800 bg-amber-50"
                            : "border-emerald-200 text-emerald-700 bg-emerald-50"
                        }`}
                      >
                        {c.difficulty}
                      </Badge>
                      {parsedSpec.isStructured && (
                        <span className="text-[10px] font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                          Multi-Step CLI
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setScoreboardCaseFilter(c.id);
                          setManagerView("scores");
                        }}
                        className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                        title="View student CTF submissions for this case"
                      >
                        {solvedCountByCase[c.id] || 0} solved
                      </button>
                      <span className="font-mono text-xs font-bold text-[#9A742E] bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
                        +{c.xpReward} XP
                      </span>
                    </div>
                  </div>

                  {/* Title & Chapter */}
                  <div>
                    <h3 className="text-base font-bold font-serif text-[#002D62] leading-snug">
                      {c.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{c.unit}</span>
                      {c.badgeName && (
                        <>
                          <span>•</span>
                          <span className="text-slate-600 font-medium">Badge: {c.badgeName}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Legal Statute Bar */}
                  {c.statute && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50/60 border border-blue-200/60 text-[11px] text-slate-700">
                      <Scale className="h-3.5 w-3.5 text-[#002D62] shrink-0" />
                      <span className="truncate">
                        <strong className="text-[#002D62]">Law:</strong> {c.statute}
                      </span>
                    </div>
                  )}

                  {/* Scenario */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{c.scenario}</p>

                  {/* Terminal Exhibits & Checklist Summary */}
                  <div className="p-3 rounded-xl bg-[#FAFBFD] border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-500">
                      <span className="font-bold text-[#002D62]">
                        {Array.isArray(c.tasks) ? c.tasks.length : 0} Investigation Steps · {cmdCount} Terminal Commands
                      </span>
                      <span>{caseFiles.length} Exhibits</span>
                    </div>

                    {caseFiles.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {caseFiles.slice(0, 4).map((f) => (
                          <span
                            key={f.name}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700"
                          >
                            {f.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {Array.isArray(c.tasks) && c.tasks.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        {c.tasks.slice(0, 3).map((t, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                            <span className="h-4 w-4 rounded-full font-mono font-bold text-[9px] flex items-center justify-center bg-[#002D62]/10 text-[#002D62] shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="truncate">{t.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Secret Flag Bar */}
                  <div className="px-3 py-2 rounded-xl bg-[#0B1220] text-white font-mono text-xs flex items-center justify-between gap-2 border border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <KeyRound className="h-3.5 w-3.5 text-[#DFCA95] shrink-0" />
                      <span className="text-slate-400 text-[10px] shrink-0">FLAG:</span>
                      <code className="text-cyan-300 font-bold text-[11px] truncate">
                        {isRevealed ? c.flagSolution : "••••••••••••••••••••••••"}
                      </code>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyFlag(c.id, c.flagSolution)}
                        className="text-slate-400 hover:text-emerald-400 p-1 rounded transition-colors cursor-pointer"
                        title="Copy flag"
                      >
                        {copiedFlagId === c.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFlagReveal(c.id)}
                        className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
                        title={isRevealed ? "Hide secret flag" : "Reveal secret flag"}
                      >
                        {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="px-4 py-2.5 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenPreviewModal(c)}
                    className="text-[11px] font-semibold text-[#002D62] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Terminal className="h-3.5 w-3.5" /> Test Terminal Preview
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDuplicateCase(c)}
                      className="h-7 text-[11px] px-2 text-slate-600 hover:text-[#002D62] border-slate-200 bg-white rounded-lg cursor-pointer"
                      title="Duplicate case docket"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEditModal(c)}
                      className="h-7 text-[11px] px-2.5 gap-1 text-slate-700 hover:text-[#002D62] border-slate-200 bg-white rounded-lg cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleteConfirmId(c.id)}
                      className="h-7 text-[11px] px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200 bg-white rounded-lg cursor-pointer"
                      title="Delete case docket"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      </>
      )}

      {/* =========================================================================
          POP-UP MODAL: NON-TECH FRIENDLY GUIDED WIZARD + OPTIONAL EXPERT MODE
         ========================================================================= */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-[96vw] sm:max-w-4xl lg:max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white rounded-3xl border border-slate-200 shadow-2xl"
        >
          {/* Header Banner */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-[#002D62] via-[#001F44] to-[#081b33] text-white shrink-0 border-b border-white/10 relative">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="Close window"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/10 border border-[#C5A059]/40 flex items-center justify-center text-[#C5A059] shadow-sm shrink-0">
                  <Terminal className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold font-serif text-white tracking-wide">
                    {editingCaseId ? `Edit Case: ${formData.title || formData.caseCode}` : "Create Forensic Case Mission"}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {isWizardMode
                      ? "Simple step-by-step assistant for criminology instructors."
                      : "Technical DFIR mode: raw bash commands and CTF flags."}
                  </p>
                </div>
              </div>

              {/* Mode Toggle Switch */}
              <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsWizardMode(true)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    isWizardMode
                      ? "bg-[#C5A059] text-[#001F44] font-bold shadow-xs"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Simple Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsWizardMode(false)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    !isWizardMode
                      ? "bg-white/20 text-white font-bold shadow-xs"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Expert Mode</span>
                </button>
              </div>
            </div>
          </div>

          {/* =====================================================================
              A. SIMPLE / NON-TECH WIZARD FLOW
             ===================================================================== */}
          {isWizardMode ? (
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/40">
              {/* Stepper Progress Bar */}
              <div className="bg-white px-6 py-3 border-b border-slate-200 shrink-0">
                <div className="max-w-2xl mx-auto flex items-center justify-between">
                  {[
                    { num: 1, label: "Choose Crime Topic" },
                    { num: 2, label: "Case Story & Law" },
                    { num: 3, label: "Student Checklist" },
                    { num: 4, label: "Review & Publish" }
                  ].map((st, i) => {
                    const isDone = wizardStep > st.num;
                    const isCurrent = wizardStep === st.num;
                    return (
                      <React.Fragment key={st.num}>
                        <button
                          type="button"
                          onClick={() => setWizardStep(st.num)}
                          className="flex items-center gap-2 group text-left cursor-pointer"
                        >
                          <div
                            className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                              isDone
                                ? "bg-emerald-600 text-white"
                                : isCurrent
                                ? "bg-[#002D62] text-white ring-4 ring-[#002D62]/10"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {isDone ? <Check className="h-3.5 w-3.5" /> : st.num}
                          </div>
                          <span
                            className={`text-xs font-medium hidden sm:inline ${
                              isCurrent ? "text-[#002D62] font-bold" : "text-slate-500"
                            }`}
                          >
                            {st.label}
                          </span>
                        </button>
                        {i < 3 && (
                          <div
                            className={`flex-1 h-0.5 mx-2 rounded ${
                              wizardStep > st.num ? "bg-emerald-500" : "bg-slate-200"
                            }`}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Wizard Content Body */}
              <div className="flex-1 overflow-y-auto p-6 max-w-3xl mx-auto w-full space-y-5">
                {/* STEP 1: PICK A CRIME TOPIC */}
                {wizardStep === 1 && (
                  <div className="space-y-5 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold font-serif text-[#002D62]">
                        Step 1: Choose a starter scenario or blank canvas
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pick a topic below — each template comes pre-loaded with realistic terminal outputs, tasks, and legal citations you can edit.
                      </p>
                    </div>

                    {/* Group 1: Chapter 1 Toolkit of Cybercriminals */}
                    <div className="space-y-2.5">
                      <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#C5A059] flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> Chapter 1 · Toolkit of Cybercriminals
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {toolkitTemplates.map((card) => {
                          const Icon = card.icon;
                          const isSelected = selectedTopicId === card.id;

                          return (
                            <div
                              key={card.id}
                              onClick={() => applyTopicToForm(card)}
                              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                isSelected
                                  ? "border-[#002D62] bg-blue-50/60 shadow-sm ring-2 ring-[#002D62]/15"
                                  : "border-slate-200 bg-white hover:border-[#002D62]/40"
                              }`}
                            >
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <div
                                    className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                                      isSelected ? "bg-[#002D62] text-[#DFCA95]" : "bg-[#002D62]/10 text-[#002D62]"
                                    }`}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  {isSelected ? (
                                    <span className="h-5 w-5 rounded-full bg-[#002D62] text-white flex items-center justify-center">
                                      <Check className="h-3 w-3" />
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">
                                      {card.difficulty}
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <h4 className="text-sm font-bold font-serif text-[#002D62]">{card.title}</h4>
                                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.tagline}</p>
                                </div>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                                <span className="font-medium text-[#002D62] inline-flex items-center gap-1 truncate">
                                  <Scale className="h-3 w-3 shrink-0" /> {card.law}
                                </span>
                                <span className="font-mono font-bold text-[#9A742E] shrink-0">+{card.xpReward} XP</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Group 2: Additional Cybercrime & Custom Templates */}
                    <div className="space-y-2.5">
                      <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        General Cybercrime &amp; Custom Scenarios
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {otherTemplates.map((card) => {
                          const Icon = card.icon;
                          const isSelected = selectedTopicId === card.id;

                          return (
                            <div
                              key={card.id}
                              onClick={() => applyTopicToForm(card)}
                              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                isSelected
                                  ? "border-[#002D62] bg-blue-50/60 shadow-sm ring-2 ring-[#002D62]/15"
                                  : "border-slate-200 bg-white hover:border-[#002D62]/40"
                              }`}
                            >
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <div
                                    className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                                      isSelected ? "bg-[#002D62] text-[#DFCA95]" : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  {isSelected ? (
                                    <span className="h-5 w-5 rounded-full bg-[#002D62] text-white flex items-center justify-center">
                                      <Check className="h-3 w-3" />
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">
                                      {card.difficulty}
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <h4 className="text-sm font-bold font-serif text-slate-900">{card.title}</h4>
                                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.tagline}</p>
                                </div>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                                <span className="font-medium text-slate-700 inline-flex items-center gap-1 truncate">
                                  <Scale className="h-3 w-3 shrink-0 text-[#002D62]" /> {card.law}
                                </span>
                                <span className="font-mono font-bold text-[#9A742E] shrink-0">+{card.xpReward} XP</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: CASE STORY & LAW */}
                {wizardStep === 2 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold font-serif text-[#002D62]">
                        Step 2: Tell the story and pick the Philippine law
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Customize the case title, what happened to the victim, and which legal statute applies.
                      </p>
                    </div>

                    {/* Case Title */}
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1">
                      <label className="text-xs font-bold text-slate-800 uppercase block font-mono">
                        Case Title / Mission Name *
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="Enter case docket title"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#002D62] bg-slate-50/50 font-medium"
                      />
                    </div>

                    {/* Case Story Narrative */}
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase block font-mono">
                        Incident Briefing *
                      </label>
                      <textarea
                        rows={4}
                        value={formData.scenario}
                        onChange={(e) => setFormData({ ...formData, scenario: e.target.value })}
                        placeholder="State the factual incident summary, seized devices, and scope of examination..."
                        className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#002D62] bg-slate-50/50 leading-relaxed font-sans"
                      />
                    </div>

                    {/* Philippine Law Violated */}
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase block font-mono flex items-center gap-1.5">
                        <Scale className="h-4 w-4 text-[#002D62]" />
                        Which Philippine Law was violated? *
                      </label>
                      <select
                        value={formData.statute}
                        onChange={(e) => setFormData({ ...formData, statute: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#002D62] bg-white font-medium"
                      >
                        {PHILIPPINE_LAWS.map((law, idx) => (
                          <option key={idx} value={law.value}>
                            {law.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-[11px] text-slate-400">
                        This will be displayed as the legal ground for evidence admissibility.
                      </span>
                    </div>

                    {/* Student Year Level & Points */}
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2">
                      <label className="text-xs font-bold text-slate-800 uppercase block font-mono">
                        Target Student Level & Difficulty
                      </label>

                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { level: "Beginner", xp: 150, title: "Easy", desc: "1st & 2nd Year" },
                          { level: "Intermediate", xp: 250, title: "Medium", desc: "3rd Year Core" },
                          { level: "Advanced", xp: 350, title: "Challenging", desc: "Senior CTF" }
                        ].map((lvl) => {
                          const isSel = formData.difficulty === lvl.level;
                          return (
                            <button
                              key={lvl.level}
                              type="button"
                              onClick={() => setFormData({ ...formData, difficulty: lvl.level, xpReward: lvl.xp })}
                              className={`p-3 rounded-xl border-2 text-left transition-all ${
                                isSel
                                  ? "border-[#002D62] bg-blue-50/50 shadow-xs"
                                  : "border-slate-200 bg-slate-50 hover:bg-white"
                              }`}
                            >
                              <div className="font-bold text-xs text-[#002D62]">{lvl.title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{lvl.desc}</div>
                              <div className="text-[10px] font-mono font-bold text-[#C5A059] mt-1">
                                +{lvl.xp} XP
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: STUDENT TASKS & SECRET ANSWER */}
                {wizardStep === 3 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold font-serif text-[#002D62]">
                        Step 3: What should students do to solve this case?
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Review the student task checklist and confirm the secret answer code.
                      </p>
                    </div>

                    {/* Tasks Checklist */}
                    <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                      <label className="text-xs font-bold text-slate-800 uppercase block font-mono flex items-center justify-between">
                        <span>Student Investigation Checklist ({formData.tasks.length} Tasks)</span>
                        <span className="text-[11px] text-slate-400 font-normal">Checklist shown in terminal</span>
                      </label>

                      <div className="space-y-2">
                        {formData.tasks.map((task, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                          >
                            <span className="h-5 w-5 rounded-md bg-[#002D62] text-white text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="flex-1 text-slate-800 font-medium">{task.label}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveTask(idx)}
                              className="text-slate-400 hover:text-red-600 p-1"
                              title="Delete task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Add new task input */}
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Add an investigation objective..."
                          value={newTaskInput}
                          onChange={(e) => setNewTaskInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTask())}
                          className="flex-1 text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-[#002D62]"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleAddTask()}
                          className="bg-[#002D62] text-[#C5A059] font-bold text-xs"
                        >
                          + Add Objective
                        </Button>
                      </div>
                    </div>

                    {/* Secret Answer Key */}
                    <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-white space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-4 w-4 text-amber-400" />
                          <span className="text-xs font-bold font-mono text-amber-400 uppercase">
                            CTF Proof Flag
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleGenerateAnswerKey}
                          className="text-[11px] h-7 bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1 cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3 text-amber-400" />
                          <span>Generate Key</span>
                        </Button>
                      </div>

                      <input
                        type="text"
                        value={formData.flagSolution}
                        onChange={(e) => setFormData({ ...formData, flagSolution: e.target.value })}
                        placeholder="FLAG{...}"
                        className="w-full text-xs font-mono font-bold p-2.5 rounded-lg bg-black/60 border border-cyan-500/50 text-cyan-300 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 4: REVIEW & PUBLISH */}
                {wizardStep === 4 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div>
                      <h3 className="text-base font-bold font-serif text-[#002D62]">
                        Step 4: Everything is ready! Review your case
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Verify the summary below. Once published, your students will see it in their Forensic Terminal.
                      </p>
                    </div>

                    {/* Summary Card */}
                    <div className="p-5 bg-white rounded-2xl border-2 border-slate-200 shadow-sm space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-white bg-[#002D62] px-2.5 py-0.5 rounded">
                          {formData.caseCode || "CDI409-CUSTOM"}
                        </span>
                        <Badge className="bg-emerald-100 text-emerald-800 font-bold border-none text-[10px]">
                          {formData.difficulty} • +{formData.xpReward} XP
                        </Badge>
                      </div>

                      <div>
                        <h4 className="text-base font-bold font-serif text-[#002D62]">
                          {formData.title}
                        </h4>
                        <div className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                          <Scale className="h-3.5 w-3.5 text-[#002D62] shrink-0" />
                          <span>
                            <strong>Law:</strong> {formData.statute}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                        {formData.scenario}
                      </p>

                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                          {formData.tasks.length} Student Tasks Prepared:
                        </span>
                        <div className="space-y-1">
                          {formData.tasks.map((t, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                              <span className="h-4 w-4 rounded-full bg-slate-200 text-[#002D62] font-mono text-[9px] font-bold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <span>{t.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {(formData.commandOutputs || []).length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                              Terminal Commands Students Will Type ({formData.commandOutputs.length}):
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsWizardMode(false);
                                setActiveModalTab("terminal");
                              }}
                              className="text-[10.5px] font-semibold text-[#002D62] hover:underline cursor-pointer"
                            >
                              Customize outputs &rarr;
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {formData.commandOutputs.map((row, idx) => (
                              <code
                                key={idx}
                                className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-[#002D62] border border-slate-200"
                              >
                                $ {row.command}
                              </code>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="p-2.5 rounded-lg bg-slate-900 text-white font-mono text-xs flex items-center justify-between">
                        <span className="text-slate-400 text-[10px]">SECRET ANSWER:</span>
                        <span className="text-cyan-300 font-bold">{formData.flagSolution}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Wizard Footer Navigation */}
              <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (wizardStep > 1) setWizardStep(wizardStep - 1);
                    else setIsModalOpen(false);
                  }}
                  className="text-xs gap-1 border-slate-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>{wizardStep === 1 ? "Cancel" : "Back"}</span>
                </Button>

                <div className="flex items-center gap-2">
                  {wizardStep < 4 ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setWizardStep(wizardStep + 1)}
                      className="bg-[#002D62] hover:bg-[#001F44] text-[#C5A059] font-bold text-xs gap-1.5 px-4 shadow-sm"
                    >
                      <span>Continue</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveCase}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 px-5 shadow-sm rounded-xl cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>{editingCaseId ? "Save Case Changes" : "Publish Case to Students"}</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* =====================================================================
                B. TECHNICAL / EXPERT MODE (For instructors who want raw bash & regex)
               ===================================================================== */
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/40">
              {/* Tab Bar */}
              <div className="bg-slate-50 px-5 border-b border-slate-200 flex items-center gap-1 overflow-x-auto py-1.5 shrink-0">
                {[
                  { id: "docket", label: "1. Docket & Legal Ground", icon: Scale },
                  { id: "scenario", label: "2. Facts & Objectives", icon: ClipboardList },
                  { id: "terminal", label: "3. Terminal Commands", icon: Terminal },
                  { id: "flag", label: "4. CTF Flag Proof", icon: KeyRound },
                  { id: "preview", label: "5. Live Student Preview", icon: Eye }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeModalTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveModalTab(tab.id)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isActive
                          ? "bg-[#002D62] text-white font-bold shadow-xs"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Expert Content */}
              <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-4">
                {activeModalTab === "docket" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Case Docket Code *
                        </label>
                        <input
                          type="text"
                          value={formData.caseCode}
                          onChange={(e) => setFormData({ ...formData, caseCode: e.target.value })}
                          className="w-full text-xs font-mono p-2 rounded border border-slate-300 font-bold text-[#002D62]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Case Title *
                        </label>
                        <input
                          type="text"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full text-xs p-2 rounded border border-slate-300 font-serif font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Curriculum Unit
                        </label>
                        <input
                          type="text"
                          value={formData.unit}
                          onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                          className="w-full text-xs p-2 rounded border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Philippine Statute
                        </label>
                        <input
                          type="text"
                          value={formData.statute}
                          onChange={(e) => setFormData({ ...formData, statute: e.target.value })}
                          className="w-full text-xs p-2 rounded border border-slate-300"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Difficulty
                        </label>
                        <select
                          value={formData.difficulty}
                          onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                          className="w-full text-xs p-2 rounded border border-slate-300 bg-white"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          XP Reward
                        </label>
                        <input
                          type="number"
                          value={formData.xpReward}
                          onChange={(e) => setFormData({ ...formData, xpReward: Number(e.target.value) })}
                          className="w-full text-xs p-2 rounded border border-slate-300 font-mono font-bold text-[#C5A059]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                          Badge Name
                        </label>
                        <input
                          type="text"
                          value={formData.badgeName}
                          onChange={(e) => setFormData({ ...formData, badgeName: e.target.value })}
                          className="w-full text-xs p-2 rounded border border-slate-300"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeModalTab === "scenario" && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block mb-1">
                        Factual Scenario & Investigation Brief
                      </label>
                      <textarea
                        rows={4}
                        value={formData.scenario}
                        onChange={(e) => setFormData({ ...formData, scenario: e.target.value })}
                        className="w-full text-xs p-2.5 rounded border border-slate-300 font-sans leading-relaxed"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-mono font-bold text-slate-700 uppercase block">
                        Objectives Checklist
                      </label>
                      {formData.tasks.map((t, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-1.5 bg-white rounded border text-xs">
                          <span className="h-4 w-4 bg-[#002D62] text-white text-[9px] font-mono rounded flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="flex-1">{t.label}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTask(idx)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add new objective..."
                          value={newTaskInput}
                          onChange={(e) => setNewTaskInput(e.target.value)}
                          className="flex-1 text-xs p-2 rounded border border-slate-300"
                        />
                        <Button type="button" size="sm" onClick={() => handleAddTask()} className="text-xs">
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {activeModalTab === "terminal" && (() => {
                  const previewFiles = inferEvidenceFilesFromCommands(
                    (formData.commandOutputs || []).map((c) => c.command)
                  );
                  return (
                    <div className="space-y-4">
                      {/* Auto-Detected Evidence Files Preview */}
                      <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-[#002D62]">
                          <Terminal className="h-4 w-4 shrink-0" />
                          <span className="font-bold font-serif">
                            Auto-detected files shown when students type <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-blue-200">ls</code>:
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {previewFiles.length > 0 ? (
                            previewFiles.map((f) => (
                              <span
                                key={f.name}
                                className="font-mono text-[11px] bg-white text-[#002D62] px-2 py-0.5 rounded-md border border-blue-200 font-semibold"
                              >
                                {f.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">
                              Add a command referencing /evidence/&lt;filename&gt; below
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Per-Command Step Outputs Editor */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-mono font-bold text-slate-700 uppercase">
                            Step-by-Step Terminal Commands &amp; Outputs ({(formData.commandOutputs || []).length})
                          </label>
                          <span className="text-[11px] text-slate-500">
                            Each command returns its own realistic terminal output
                          </span>
                        </div>

                        {(formData.commandOutputs || []).map((row, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2.5"
                          >
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#002D62] text-[#C5A059] font-mono text-[10px] font-bold shrink-0">
                                CMD {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={row.command}
                                onChange={(e) => {
                                  const next = [...(formData.commandOutputs || [])];
                                  next[idx] = { ...next[idx], command: e.target.value };
                                  setFormData((prev) => ({
                                    ...prev,
                                    commandOutputs: next,
                                    hintCommands: next.map((x) => x.command).filter(Boolean)
                                  }));
                                }}
                                placeholder="cat /evidence/artifact.log"
                                className="flex-1 text-xs font-mono font-semibold p-2 rounded-lg border border-slate-300 text-[#002D62] focus:outline-none focus:ring-1 focus:ring-[#002D62]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = (formData.commandOutputs || []).filter((_, i) => i !== idx);
                                  setFormData((prev) => ({
                                    ...prev,
                                    commandOutputs: next,
                                    hintCommands: next.map((x) => x.command).filter(Boolean)
                                  }));
                                }}
                                title="Remove command"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <textarea
                              rows={4}
                              value={row.output}
                              onChange={(e) => {
                                const next = [...(formData.commandOutputs || [])];
                                next[idx] = { ...next[idx], output: e.target.value };
                                setFormData((prev) => ({ ...prev, commandOutputs: next }));
                              }}
                              placeholder="Raw terminal stdout returned by this command..."
                              className="w-full text-xs font-mono p-2.5 rounded-lg bg-[#0a0d12] text-[#d6dde8] border border-slate-800 leading-relaxed"
                            />
                          </div>
                        ))}

                        {/* Add New Command Row */}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Command to register (cat /evidence/..., tshark -r ..., sha256sum ...)"
                            value={newHintInput}
                            onChange={(e) => setNewHintInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const cmdText = newHintInput.trim();
                                if (!cmdText) return;
                                setFormData((prev) => {
                                  const next = [...(prev.commandOutputs || []), { command: cmdText, output: "" }];
                                  return {
                                    ...prev,
                                    commandOutputs: next,
                                    hintCommands: next.map((x) => x.command).filter(Boolean)
                                  };
                                });
                                setNewHintInput("");
                              }
                            }}
                            className="flex-1 text-xs font-mono p-2 rounded-lg border border-slate-300 bg-white"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              const cmdText = newHintInput.trim() || "cat /evidence/exhibit.log";
                              setFormData((prev) => {
                                const next = [...(prev.commandOutputs || []), { command: cmdText, output: "" }];
                                return {
                                  ...prev,
                                  commandOutputs: next,
                                  hintCommands: next.map((x) => x.command).filter(Boolean)
                                };
                              });
                              setNewHintInput("");
                            }}
                            className="text-xs bg-[#002D62] hover:bg-[#001F44] text-[#C5A059] font-bold cursor-pointer"
                          >
                            + Add Command
                          </Button>
                        </div>
                      </div>

                      {/* Optional General Fallback Output */}
                      <div className="space-y-1 pt-2 border-t border-slate-200">
                        <label className="text-[11px] font-mono font-bold text-slate-500 uppercase block">
                          Optional Fallback Output (if student tries another inspection command)
                        </label>
                        <textarea
                          rows={2}
                          value={formData.simulatedOutput}
                          onChange={(e) => setFormData({ ...formData, simulatedOutput: e.target.value })}
                          placeholder="Leave blank if every step above already has its own output..."
                          className="w-full text-xs font-mono p-2.5 rounded-lg bg-slate-900/90 text-slate-300 border border-slate-800"
                        />
                      </div>
                    </div>
                  );
                })()}

                {activeModalTab === "flag" && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-900 rounded-xl text-white space-y-3">
                      <div>
                        <label className="text-[11px] font-mono font-bold text-amber-400 uppercase block mb-1">
                          Secret CTF Flag Proof (Exact Match)
                        </label>
                        <input
                          type="text"
                          value={formData.flagSolution}
                          onChange={(e) => setFormData({ ...formData, flagSolution: e.target.value })}
                          className="w-full text-xs font-mono p-2.5 rounded bg-black/60 border border-cyan-500 text-cyan-300"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono font-bold text-slate-300 uppercase block mb-1">
                          Flag Format Hint
                        </label>
                        <input
                          type="text"
                          value={formData.flagHint}
                          onChange={(e) => setFormData({ ...formData, flagHint: e.target.value })}
                          className="w-full text-xs font-mono p-2 rounded bg-black/60 border border-slate-700 text-slate-300"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeModalTab === "preview" && (() => {
                  const caseDir = `/evidence/${(formData.caseCode || "case").toLowerCase()}`;

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                      {/* Left: Unassisted Student Dossier (exact student view) */}
                      <div className="lg:col-span-5 p-4 bg-white rounded-2xl border border-slate-200 flex flex-col justify-between gap-3">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#002D62] text-[#DFCA95]">
                              {formData.caseCode || "CDI409-NEW"}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-[#9A742E]">
                              +{formData.xpReward} XP · {formData.difficulty}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold font-serif text-[#002D62]">
                            {formData.title || "Untitled Case"}
                          </h4>
                          {formData.statute && (
                            <div className="text-[11px] text-[#002D62] bg-blue-50/70 border border-blue-200/70 rounded-lg px-2.5 py-1.5">
                              <strong>Law:</strong> {formData.statute}
                            </div>
                          )}
                          <p className="text-xs text-slate-600 leading-relaxed">{formData.scenario}</p>

                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                              Investigation Objectives ({(formData.tasks || []).length})
                            </div>
                            {(formData.tasks || []).map((t, idx) => (
                              <div
                                key={t.id || idx}
                                className="p-2 rounded-lg bg-[#FAFBFD] border border-slate-200 text-[11px] text-slate-700 flex items-start gap-2"
                              >
                                <span className="h-4 w-4 rounded-full bg-white border border-slate-200 font-mono font-bold text-[9px] text-[#002D62] flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <span className="leading-snug">{t.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Live Flag Verification Test */}
                        <div className="pt-3 border-t border-slate-100 space-y-1.5">
                          <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                            Test Proof Submission
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const norm = (s) => String(s || "").replace(/\s+/g, "").toUpperCase();
                              if (!previewFlagInput.trim()) return;
                              const ok = norm(previewFlagInput) === norm(formData.flagSolution);
                              setPreviewFlagResult(ok ? "ok" : "err");
                            }}
                            className="flex gap-1.5"
                          >
                            <input
                              type="text"
                              value={previewFlagInput}
                              onChange={(e) => {
                                setPreviewFlagInput(e.target.value);
                                setPreviewFlagResult(null);
                              }}
                              placeholder="FLAG{...}"
                              className="flex-1 text-[11px] font-mono px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#002D62]"
                            />
                            <Button
                              type="submit"
                              size="sm"
                              className="h-7 px-2.5 text-[11px] bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold rounded-lg cursor-pointer"
                            >
                              Verify
                            </Button>
                          </form>
                          {previewFlagResult && (
                            <div
                              className={`text-[11px] font-mono px-2 py-1 rounded border ${
                                previewFlagResult === "ok"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  : "bg-rose-50 border-rose-200 text-rose-700"
                              }`}
                            >
                              {previewFlagResult === "ok" ? "Verified: Proof matches." : "Invalid proof flag."}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Real Interactive Unassisted Linux Terminal */}
                      <div
                        className="lg:col-span-7 rounded-2xl bg-[#0a0d12] border border-slate-800 overflow-hidden flex flex-col font-mono text-xs min-h-[380px] max-h-[460px] cursor-text"
                        onClick={() => {
                          if (!window.getSelection()?.toString()) previewInputRef.current?.focus();
                        }}
                      >
                        <div className="px-3.5 py-2 bg-[#12161f] border-b border-slate-800 flex items-center justify-between text-slate-300 select-none shrink-0">
                          <span className="flex items-center gap-2 font-semibold truncate">
                            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                            <span className="truncate">investigator@fsuu-forensics: {caseDir}</span>
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              resetInteractivePreview();
                              previewInputRef.current?.focus();
                            }}
                            className="text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded hover:bg-slate-800 cursor-pointer shrink-0"
                          >
                            Reset
                          </button>
                        </div>

                        <div
                          ref={previewViewportRef}
                          className="p-4 space-y-0.5 flex-1 overflow-y-auto leading-relaxed selection:bg-sky-500/35 selection:text-white"
                        >
                          {previewHistory.map((line, idx) => {
                            if (line.type === "boot") {
                              return (
                                <div key={idx} className="text-slate-500 text-[11.5px] leading-snug select-text">
                                  {line.text}
                                </div>
                              );
                            }
                            if (line.type === "prompt") {
                              return (
                                <div key={idx} className="pt-1.5 leading-snug select-text text-[11.5px]">
                                  <div className="text-[#00e5ff] font-bold select-none">
                                    ┌──(<span className="text-[#56b6ff]">investigator㉿fsuu-forensics</span>)-[<span className="text-white">{line.path}</span>]
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <span className="text-[#00e5ff] font-bold select-none shrink-0">└─$</span>
                                    <span className="text-[#f1f5f9] break-all whitespace-pre-wrap">
                                      {line.command}
                                      {line.interrupted && <span className="text-slate-500">^C</span>}
                                    </span>
                                  </div>
                                </div>
                              );
                            }
                            if (line.type === "error") {
                              return (
                                <pre key={idx} className="text-rose-400 whitespace-pre-wrap text-[11.5px] select-text">
                                  {line.text}
                                </pre>
                              );
                            }
                            return (
                              <pre key={idx} className="text-[#d6dde8] whitespace-pre-wrap text-[11.5px] select-text">
                                {line.text}
                              </pre>
                            );
                          })}

                          {/* Live Interactive Shell Input */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              runPreviewCommand(previewInput);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              previewInputRef.current?.focus();
                            }}
                            className="pt-1.5 text-[11.5px]"
                          >
                            <div className="text-[#00e5ff] font-bold select-none leading-snug">
                              ┌──(<span className="text-[#56b6ff]">investigator㉿fsuu-forensics</span>)-[<span className="text-white">{caseDir}</span>]
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[#00e5ff] font-bold select-none shrink-0">└─$</span>
                              <input
                                ref={previewInputRef}
                                type="text"
                                value={previewInput}
                                onChange={(e) => {
                                  setPreviewInput(e.target.value);
                                  previewTabAttemptRef.current = null;
                                }}
                                onKeyDown={handlePreviewKeyDown}
                                className="w-full bg-transparent text-[#f8fafc] font-mono focus:outline-none caret-[#00e5ff]"
                                autoComplete="off"
                                autoCorrect="off"
                                autoCapitalize="off"
                                spellCheck="false"
                                autoFocus
                              />
                            </div>
                          </form>
                        </div>

                        <div className="h-6 px-3.5 bg-[#0d1118] border-t border-slate-800/90 flex items-center justify-between text-[10px] text-slate-500 select-none shrink-0">
                          <span className="truncate">pts/0 · zsh · {caseDir}</span>
                          <span>investigator@fsuu-forensics</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Expert Footer */}
              <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveCase}
                  className="bg-[#002D62] hover:bg-[#001F44] text-[#C5A059] font-bold text-xs px-4"
                >
                  <Check className="h-4 w-4 mr-1" />
                  <span>Save Case Docket</span>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          CONFIRM DELETE DIALOG
         ========================================================================= */}
      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className="max-w-md p-5 bg-white rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold font-serif text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              <span>Delete Case Mission Docket</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Are you sure you want to delete this case mission? Students will no longer see this challenge in their terminal.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button size="sm" variant="outline" onClick={() => setDeleteConfirmId(null)} className="text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => handleDeleteCase(deleteConfirmId)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
            >
              Delete Case
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
