// Virtual Forensic Filesystem and Linux CLI Command Engine for Playground Terminal
// Aligned with ISO/IEC 27037 and Philippine Cybercrime & Environmental Statutes (RA 10175 / RA 10173 / PD 705)

export const INITIAL_VFS = {
  dirs: {
    "/": ["evidence", "logs", "tools", "home", "etc", "tmp", "root"],
    "/evidence": [
      "usb_image.dd",
      "memdump.raw",
      "suspect_traffic.pcap",
      "sensitive_pii_dump.sql",
      "drone_telemetry.log",
      "sawdust_specimen_batch04.dat",
      "ransom_note.txt",
      "chain_of_custody_receipt.txt",
      "evidence_hashes.sha256",
      "confidential_db.sqlite"
    ],
    "/logs": [
      "syslog",
      "auth.log",
      "snort_alerts.log",
      "apache2_access.log"
    ],
    "/tools": [
      "volatility",
      "tshark",
      "sha256sum",
      "xxd",
      "reg-query",
      "prefetch-dump",
      "exiftool",
      "strings",
      "binwalk",
      "parse-sawdust",
      "statute-check"
    ],
    "/home": ["investigator"],
    "/home/investigator": [
      ".bashrc",
      ".zshrc",
      "notes.txt",
      "case_checklist.md",
      "statute_quickref.txt",
      "investigation_report.txt"
    ],
    "/etc": [
      "os-release",
      "motd",
      "hosts",
      "passwd",
      "forensics-policy.conf"
    ],
    "/tmp": [],
    "/root": [".zshrc"]
  },
  files: {
    "/evidence/ransom_note.txt": {
      size: 442,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Extortion text file recovered from compromised Butuan medical laboratory workstation.",
      content: `!!! ATTENTION INVESTIGATOR - EVIDENCE ITEM #4 !!!
All critical hospital dossiers & biometric records have been encrypted with AES-256-CBC.
To recover your private decryption keys, transmit 2.5 XMR (Monero) to:
888tNkZrPN6JsEgekjMnABU4TBzc2Dt29EPAvkFxbANsAnJYPbb3iQ1YBRk1UXCDRSiKc9dhwMVgZeA9G265vQgbBF4Q62X

Darknet Portal: http://lockbit3caraga49281.onion
Deadline: 72 hours before private key deletion.
Affiliation: Caraga Extortion Syndicate (Tracking under RA 10175 Sec. 4(a)(4))`
    },
    "/evidence/chain_of_custody_receipt.txt": {
      size: 1120,
      perms: "-r--r--r--",
      owner: "root",
      description: "Official PNP-ACG transmittal document certifying evidence integrity.",
      content: `PNP ANTI-CYBERCRIME GROUP (ACG) - REGIONAL FIELD UNIT 13
EVIDENCE TRANSMITTAL & CHAIN OF CUSTODY LOG
--------------------------------------------------------------------------------
Case Docket:          CDI-409-PNP-2026-0812
Seizing Officer:      PSSg. R. Lucintes / PCPT J. Alviola (PNP-ACG Caraga)
Location of Seizure:  Km. 3, J.C. Aquino Ave., Butuan City, Agusan del Norte
Seizure Authorization: Rule on Cybercrime Warrants (AM No. 17-11-03-SC)
Target Specimen:
  [1] SanDisk Ultra USB 3.0 (32GB) - Hardware Serial: 4C530001230415112041
  [2] Physical RAM Dump (8.0 GB DDR4) acquired via LiME kernel module
  [3] DJI Mavic 3 Enterprise Drone & MicroSD - Contraband Aerial Scout
Tamper Seal Status:   Tamper-Evident Security Tape #PH-89102-INTACT
Receiving Examiner:   FSUU Criminal Justice Education - Forensic Lab Desk`
    },
    "/evidence/evidence_hashes.sha256": {
      size: 340,
      perms: "-r--r--r--",
      owner: "root",
      description: "Cryptographic baseline hashes calculated immediately upon evidence seizure.",
      content: `7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069  usb_image.dd
9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08  memdump.raw
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  suspect_traffic.pcap
8c7219d92e59174092b109381029381029381029381029381029381029381029  drone_telemetry.log
f1a2b3c4d5e6f708192837465019283746501928374650192837465019283746  sawdust_specimen_batch04.dat`
    },
    "/evidence/drone_telemetry.log": {
      size: 580,
      perms: "-r--r--r--",
      owner: "root",
      description: "DJI Mavic flight log recording GPS coordinates and hover altitudes over illegal timber caches.",
      content: `[DRONE TELEMETRY LOG - DJI MAVIC 3 ENTERPRISE]
Serial: 1581F4Z782910 | Firmware: v01.02.0400
Waypoint #1 | 2026-10-12 17:15:02 UTC | Lat: 8.9812° N | Lon: 125.3380° E | Alt: 120m | Speed: 14.2 m/s
Waypoint #2 | 2026-10-12 17:21:40 UTC | Lat: 8.9842° N | Lon: 125.3401° E | Alt:  85m | Speed:  0.0 m/s (HOVER OVER LOGGING SITE)
Waypoint #3 | 2026-10-12 17:35:10 UTC | Lat: 8.9860° N | Lon: 125.3425° E | Alt: 140m | Speed: 11.5 m/s
Location Analysis: Mount Mayapay Watershed Protected Forest Reserve (PD 705 Timber Prohibited Zone)`
    },
    "/evidence/confidential_db.sqlite": {
      size: 4096,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "SQLite database extracted from seized suspect phone containing accomplice communications.",
      content: `SQLite format 3\x00[Caraga Syndicate Contacts DB]
id=1 | alias="ShadowRecon"   | phone="+63-917-555-0192" | btc="bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"
id=2 | alias="TimberBrokerX"  | phone="+63-928-555-0481" | email="timber_nasipit@proton.me"
id=3 | alias="ExfilNode_C2"   | phone="+63-908-555-0773" | server="192.168.10.144:8443"`
    },
    "/evidence/usb_image.dd": {
      size: 4294967296,
      perms: "-r--r--r--",
      owner: "root",
      description: "Raw bit-stream image (4.2 GB) of SanDisk Ultra USB 3.0 flash drive.",
      content: "[RAW DISK IMAGE - 4.2 GB REMOVABLE STORAGE. Run 'sha256sum', 'file', 'strings', or 'xxd' to inspect.]"
    },
    "/evidence/memdump.raw": {
      size: 8589934592,
      perms: "-r--r--r--",
      owner: "root",
      description: "Physical RAM dump (8.0 GB DDR4) acquired from live ransomware victim workstation.",
      content: "[VOLATILE PHYSICAL MEMORY DUMP - 8.0 GB DDR4. Run 'volatility -f memdump.raw <plugin>' or 'strings' to carve.]"
    },
    "/evidence/suspect_traffic.pcap": {
      size: 16777216,
      perms: "-r--r--r--",
      owner: "root",
      description: "Packet capture containing 1,428 frames captured from rogue Wi-Fi pineapple tap.",
      content: "[LIBPCAP NETWORK PACKET CAPTURE - 1,428 FRAMES. Run 'tshark -r suspect_traffic.pcap' or 'pcap-info' to dissect.]"
    },
    "/evidence/sensitive_pii_dump.sql": {
      size: 26004684,
      perms: "-r--r--r--",
      owner: "root",
      description: "Exfiltrated SQL dump containing sensitive personal information (SSS, TIN, medical diagnoses) under RA 10173.",
      content: `-- EXFILTRATED DATABASE SNAPSHOT (EVIDENCE ITEM #5 — ANONYMIZED FOR LAB)
-- Table: patient_records (14,820 rows impacted)
INSERT INTO patient_records (id, full_name, sss_no, tin_no, medical_status) VALUES
(1001, 'Dela Cruz, Juan R.', '34-8910293-4', '219-401-882-000', 'Confidential — Cardiac Outpatient'),
(1002, 'Santos, Maria L.',   '34-7721904-1', '408-192-310-000', 'Confidential — Diagnostic Panel'),
(1003, 'Reyes, Carlo M.',    '34-6610482-9', '311-904-771-000', 'Confidential — Laboratory Clearance');
-- CLASSIFICATION: Sensitive Personal Information (RA 10173 Sec. 3(l)) -> Mandatory 72-Hour NPC Breach Notification.`
    },
    "/evidence/sawdust_specimen_batch04.dat": {
      size: 16384,
      perms: "-r--r--r--",
      owner: "root",
      description: "Microscopic stereomicroscopy cellular data from seized timber shipment at Nasipit Seaport.",
      content: "[FORENSIC BOTANICAL SAWDUST SPECIMEN. Run 'parse-sawdust sawdust_specimen_batch04.dat' to identify species morphology.]"
    },
    "/logs/auth.log": {
      size: 1420,
      perms: "-rw-r-----",
      owner: "root",
      description: "Authentication and hardware insertion kernel log.",
      content: `Oct 12 21:10:02 fsuu-ws sshd[1021]: Failed password for invalid user root from 192.168.10.144 port 44821 ssh2
Oct 12 21:10:05 fsuu-ws sshd[1024]: Failed password for invalid user admin from 192.168.10.144 port 44823 ssh2
Oct 12 21:10:09 fsuu-ws sshd[1028]: Accepted password for investigator from 192.168.10.45 port 51200 ssh2
Oct 12 23:14:02 fsuu-ws kernel: [81204.120] usb 2-1: new high-speed USB device number 4 using xhci_hcd
Oct 12 23:14:02 fsuu-ws kernel: [81204.250] usb-storage 2-1:1.0: USB Mass Storage device detected (Vendor: SanDisk)
Oct 12 23:14:05 fsuu-ws kernel: [81204.380] sd 4:0:0:0: [sdb] 62533632 512-byte logical blocks: (32.0 GB/29.8 GiB)
Oct 12 23:14:05 fsuu-ws kernel: [81204.390] sd 4:0:0:0: [sdb] Attached SCSI removable disk`
    },
    "/logs/snort_alerts.log": {
      size: 890,
      perms: "-rw-r-----",
      owner: "root",
      description: "Intrusion Detection System alerts highlighting malicious network signatures.",
      content: `[**] [1:100201:3] ET MALWARE Cobalt Strike Beacon Malleable C2 HTTP Checkin [**]
[Classification: Network Trojan Detected] [Priority: 1]
10/12-23:42:01.810291 192.168.10.45:49712 -> 192.168.10.144:8443
[**] [1:200392:2] POLICY-OTHER Suspicious Cleartext HTTP POST of Credentials [**]
10/12-22:05:14.052100 192.168.1.105:49821 -> 172.67.142.12:80
POST /auth/login HTTP/1.1 (Payload: username=admin&password=AlphaCriminology2026!)`
    },
    "/logs/syslog": {
      size: 980,
      perms: "-rw-r-----",
      owner: "root",
      description: "Operating system daemon and process execution log.",
      content: `Oct 12 20:00:01 fsuu-ws CRON[901]: (root) CMD (/usr/local/bin/backup_evidence.sh)
Oct 12 21:00:00 fsuu-ws systemd[1]: Started FSUU Digital Forensics Environment.
Oct 12 23:14:02 fsuu-ws udisksd[650]: Mounted /dev/sdb1 at /media/investigator/PERSONAL_DRIVE on behalf of uid 1001
Oct 12 23:16:45 fsuu-ws systemd[1]: Process WINRAR.EXE executed by suspect (PID 3410)`
    },
    "/logs/apache2_access.log": {
      size: 610,
      perms: "-rw-r--r--",
      owner: "www-data",
      description: "Web server request access logs.",
      content: `192.168.1.105 - - [12/Oct/2026:22:04:12 +0000] "GET /index.html HTTP/1.1" 200 4812
192.168.1.105 - - [12/Oct/2026:22:05:14 +0000] "POST /auth/login HTTP/1.1" 302 240
192.168.10.144 - - [12/Oct/2026:23:42:01 +0000] "POST /c2/beacon HTTP/1.1" 200 1024`
    },
    "/home/investigator/notes.txt": {
      size: 530,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Investigator's personal investigation scratchpad notes.",
      content: `FSUU INVESTIGATION NOTES (CCJE)
--------------------------------------------------------------------------------
1. Remember: RFC 3227 Order of Volatility:
   Registers/Cache -> Physical RAM -> Network State -> Storage Disks -> Archival Media.
2. In courtroom direct examination, verify SHA-256 hash before and after triage.
3. Applicable Warrant: Rule on Cybercrime Warrants (WSCD / WDCD).
4. For illegal logging: Verify Shorea contorta (White Lauan) under PD 705 Sec. 68.`
    },
    "/home/investigator/case_checklist.md": {
      size: 680,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Standard operating procedure checklist under ISO/IEC 27037.",
      content: `# DIGITAL FORENSICS INVESTIGATION CHECKLIST (ISO/IEC 27037)
- [x] Scene isolation & Faraday bagging
- [x] Hardware write-blocker verification (Tableau T8u)
- [ ] Memory dump extraction (Order of Volatility: RFC 3227)
- [ ] Non-volatile bit-stream image acquisition (.dd)
- [ ] Cryptographic hash integrity calculation (SHA-256)
- [ ] Legal compliance verification (RA 10175 / PD 705)
- [ ] Formal Chain of Custody transmittal receipt signed`
    },
    "/home/investigator/statute_quickref.txt": {
      size: 820,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Philippine statutory legal definitions and penalty references.",
      content: `PHILIPPINE LEGAL BASES QUICK REFERENCE
--------------------------------------------------------------------------------
* RA 10175 Sec. 4(a)(1): Illegal Access (Penalty: Prision Mayor / Fine PHP 200k+)
* RA 10175 Sec. 4(a)(2): Illegal Interception (Packet sniffing, taps)
* RA 10175 Sec. 4(a)(3): Data Interference (Timestomping, alteration)
* RA 10175 Sec. 4(a)(4): System Interference (Ransomware, malware injection)
* RA 10175 Sec. 15: Search, Seizure & Examination of Computer Data (WSCD)
* RA 10173: Data Privacy Act of 2012 (Privileged information & breach notice)
* PD 705 Sec. 68: Cutting, Gathering and/or Collecting Timber without License
* RA 9147 Sec. 27: Prohibited Acts on Threatened Wildlife Resources`
    },
    "/home/investigator/investigation_report.txt": {
      size: 380,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Initial case summary draft ready for submission to faculty or prosecutor.",
      content: `DRAFT INVESTIGATION REPORT
Lead Examiner: Investigator (FSUU BS Criminology)
Subject: Incident Triage of Seized Digital Artifacts
Status: PENDING LABORATORY ANALYSIS
Findings Summary: Active forensic examination in progress on FSUU Forensic Workstation.`
    },
    "/home/investigator/.bashrc": {
      size: 214,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Bourne-Again SHell startup script.",
      content: `# ~/.bashrc: executed by bash(1) for non-login shells.
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/tools"
export EDITOR="nano"
alias ll='ls -la'
alias la='ls -A'`
    },
    "/home/investigator/.zshrc": {
      size: 198,
      perms: "-rw-r--r--",
      owner: "investigator",
      description: "Z shell configuration.",
      content: `# ~/.zshrc - FSUU Forensic Workstation
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/tools"
export EDITOR="nano"
setopt HIST_IGNORE_DUPS
alias ll='ls -la'`
    },
    "/root/.zshrc": {
      size: 96,
      perms: "-rw-------",
      owner: "root",
      description: "Root shell configuration.",
      content: `export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/tools"
alias ll='ls -la'`
    },
    "/etc/hosts": {
      size: 182,
      perms: "-rw-r--r--",
      owner: "root",
      description: "Static table lookup for hostnames.",
      content: `127.0.0.1       localhost
127.0.1.1       fsuu-forensics
192.168.10.45   fsuu-ws.local
192.168.10.144  suspect-node.lab
::1             localhost ip6-localhost ip6-loopback`
    },
    "/etc/passwd": {
      size: 312,
      perms: "-rw-r--r--",
      owner: "root",
      description: "System user account information.",
      content: `root:x:0:0:root:/root:/usr/bin/zsh
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
sshd:x:108:65534::/run/sshd:/usr/sbin/nologin
investigator:x:1000:1000:FSUU CCJE Examiner,,,:/home/investigator:/usr/bin/zsh`
    },
    "/etc/forensics-policy.conf": {
      size: 278,
      perms: "-r--r--r--",
      owner: "root",
      description: "Forensic evidence mount and write-blocker configuration.",
      content: `# FSUU CCJE DFIR Workstation Policy
EVIDENCE_MOUNT=/evidence
MOUNT_OPTIONS=ro,noexec,nodev,noatime
HASH_ALGORITHM=sha256
STANDARD=ISO/IEC-27037
WARRANT_RULE=AM-17-11-03-SC`
    },
    "/etc/os-release": {
      size: 320,
      perms: "-r--r--r--",
      owner: "root",
      description: "Kali Linux rolling release identification file.",
      content: `PRETTY_NAME="Kali GNU/Linux Rolling"
NAME="Kali GNU/Linux"
VERSION_ID="2026.1"
VERSION="2026.1"
VERSION_CODENAME="kali-rolling"
ID=kali
ID_LIKE=debian
HOME_URL="https://www.kali.org/"
SUPPORT_URL="https://forums.kali.org/"
BUG_REPORT_URL="https://bugs.kali.org/"
ANSI_COLOR="1;31"
KALI_EDITION="FSUU Criminology & Cybercrime Forensics Laboratory"`
    },
    "/etc/motd": {
      size: 420,
      perms: "-r--r--r--",
      owner: "root",
      description: "Message of the day displayed upon terminal initialization.",
      content: `               ..............
            ..,;:cccccccccc:;..
        .,cccccccccccccccccccccc:..
      .:cccccccccccccccccccccccccccc:.
    .;ccccccccccccc;.:cccccccccccccccc;.   KALI GNU/LINUX ROLLING (2026.1)
   .:ccccccccccccc;   .ccccccccccccccccc:  FSUU Criminology Cybercrime Lab
  .:ccccccccccccc;     .ccccccccccccccccc:.Host: kali-fsuu-dfir
  .cccccccccccccc;     .cccccccccccccccccc.Kernel: 6.8.0-kali1-amd64
  .cccccccccccccc;     .cccccccccccccccccc.Desktop: XFCE 4.18 (OffSec)
  .cccccccccccccc;     .cccccccccccccccccc."The Quieter You Become,
   :ccccccccccccc;     .ccccccccccccccccc:  The More You Are Able To Hear"`
    }
  }
};

// Normalize and resolve paths
export function resolvePath(target, currentDir = "/home/investigator", user = "investigator") {
  const homeDir = user === "root" ? "/root" : "/home/investigator";
  if (!target || target === "~" || target === "") return homeDir;
  if (target === "~/") return homeDir;
  if (target.startsWith("~/")) return cleanPath(homeDir + target.slice(1));
  if (target.startsWith("/")) {
    return cleanPath(target);
  }
  return cleanPath(`${currentDir}/${target}`);
}

function cleanPath(fullPath) {
  const parts = fullPath.split("/").filter(Boolean);
  const stack = [];
  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(part);
    }
  }
  return "/" + stack.join("/");
}

export function formatPromptPath(dirPath, user = "investigator") {
  const homeDir = user === "root" ? "/root" : "/home/investigator";
  if (dirPath === homeDir) return "~";
  if (dirPath.startsWith(homeDir + "/")) {
    return "~" + dirPath.slice(homeDir.length);
  }
  return dirPath;
}

// Synchronous pure-JS SHA-256 (FIPS 180-4) so user-edited files compute real cryptographic digests
function sha256Hex(str = "") {
  const utf8 = unescape(encodeURIComponent(str));
  const msgLen = utf8.length;
  const words = [];
  for (let i = 0; i < msgLen; i++) {
    words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << ((3 - (i % 4)) * 8);
  }
  words[msgLen >> 2] |= 0x80 << ((3 - (msgLen % 4)) * 8);
  const totalWords = (((msgLen + 8) >> 6) + 1) << 4;
  while (words.length < totalWords) words.push(0);
  const bitLen = msgLen * 8;
  words[totalWords - 2] = Math.floor(bitLen / 0x100000000);
  words[totalWords - 1] = bitLen >>> 0;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

  const rotr = (n, x) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let i = 0; i < words.length; i += 16) {
    for (let j = 0; j < 16; j++) w[j] = words[i + j] | 0;
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(7, w[j - 15]) ^ rotr(18, w[j - 15]) ^ (w[j - 15] >>> 3);
      const s1 = rotr(17, w[j - 2]) ^ rotr(19, w[j - 2]) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}

const KNOWN_EXHIBIT_SHA256 = {
  "/evidence/usb_image.dd": "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
  "/evidence/memdump.raw": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  "/evidence/suspect_traffic.pcap": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "/evidence/drone_telemetry.log": "8c7219d92e59174092b109381029381029381029381029381029381029381029",
  "/evidence/sawdust_specimen_batch04.dat": "f1a2b3c4d5e6f708192837465019283746501928374650192837465019283746"
};

function computeFileHash(filePath, fileObj, algo = "sha256sum") {
  const initialContent = INITIAL_VFS.files[filePath]?.content;
  const isUnmodifiedExhibit = KNOWN_EXHIBIT_SHA256[filePath] && fileObj?.content === initialContent;
  const fullSha = isUnmodifiedExhibit ? KNOWN_EXHIBIT_SHA256[filePath] : sha256Hex(fileObj?.content ?? "");
  if (algo === "md5sum") return fullSha.slice(0, 32);
  if (algo === "sha1sum") return fullSha.slice(0, 40);
  return fullSha;
}

function formatHumanSize(bytes = 0) {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)}G`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)}M`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)}K`;
  return `${bytes}`;
}

function globToRegex(glob) {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`);
}

// Quote-aware tokenizer (preserves strings inside single/double quotes)
function tokenizeCommand(input) {
  const tokens = [];
  let current = "";
  let quote = null;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

// Split chained commands on unquoted ;, &&, ||
function splitShellChain(input) {
  const segments = [];
  let current = "";
  let quote = null;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      current += ch;
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ";") {
      if (current.trim()) segments.push({ cmd: current.trim(), op: ";" });
      current = "";
      continue;
    }
    if (ch === "&" && input[i + 1] === "&") {
      if (current.trim()) segments.push({ cmd: current.trim(), op: "&&" });
      current = "";
      i++;
      continue;
    }
    if (ch === "|" && input[i + 1] === "|") {
      if (current.trim()) segments.push({ cmd: current.trim(), op: "||" });
      current = "";
      i++;
      continue;
    }
    current += ch;
  }
  if (current.trim()) segments.push({ cmd: current.trim(), op: null });
  return segments;
}

// Split unquoted single pipes | (excluding ||)
function splitPipes(input) {
  const parts = [];
  let current = "";
  let quote = null;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      current += ch;
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "|" && input[i + 1] !== "|" && input[i - 1] !== "|") {
      parts.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

// Find top-level unquoted output redirection (> or >>)
function extractRedirection(input) {
  let quote = null;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === ">") {
      const isAppend = input[i + 1] === ">";
      const left = input.slice(0, i).trim();
      const right = input.slice(i + (isAppend ? 2 : 1)).trim();
      const targetTokens = tokenizeCommand(right);
      return { cmdPart: left, targetFile: targetTokens[0] || "", isAppend };
    }
  }
  return null;
}

function expandEnvVars(str, envMap) {
  let out = "";
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      out += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ch;
      continue;
    }
    if (ch === "$" && !inSingle) {
      const rest = str.slice(i + 1);
      const braceMatch = rest.match(/^\{([A-Za-z_][A-Za-z0-9_]*)\}/);
      if (braceMatch) {
        out += envMap[braceMatch[1]] ?? "";
        i += braceMatch[0].length;
        continue;
      }
      const varMatch = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
      if (varMatch) {
        out += envMap[varMatch[1]] ?? "";
        i += varMatch[1].length;
        continue;
      }
    }
    out += ch;
  }
  return out;
}

function expandGlobArg(arg, currentPath, vfs, user) {
  if (!arg.includes("*") && !arg.includes("?")) return [arg];
  const lastSlash = arg.lastIndexOf("/");
  const dirPart = lastSlash === -1 ? "" : arg.slice(0, lastSlash) || "/";
  const patternPart = lastSlash === -1 ? arg : arg.slice(lastSlash + 1);
  const resolvedDir = dirPart ? resolvePath(dirPart, currentPath, user) : currentPath;
  const entries = vfs.dirs[resolvedDir];
  if (!entries) return [arg];
  const regex = globToRegex(patternPart);
  const matches = entries.filter((name) => {
    if (name.startsWith(".") && !patternPart.startsWith(".")) return false;
    return regex.test(name);
  });
  if (matches.length === 0) return [arg];
  return matches.map((name) => (dirPart ? (dirPart === "/" ? `/${name}` : `${dirPart}/${name}`) : name));
}

function parseCombinedFlags(args) {
  const flags = new Set();
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--") && a.length > 2) {
      flags.add(a);
    } else if (a.startsWith("-") && a.length > 1 && !/^-\d+$/.test(a)) {
      for (let j = 1; j < a.length; j++) flags.add(a[j]);
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}

function encodeBase64Browser(str) {
  if (typeof btoa === "function") {
    return btoa(unescape(encodeURIComponent(str)));
  }
  return Buffer.from(str, "utf8").toString("base64");
}

function decodeBase64Browser(b64) {
  const clean = b64.replace(/\s+/g, "");
  if (typeof atob === "function") {
    return decodeURIComponent(escape(atob(clean)));
  }
  return Buffer.from(clean, "base64").toString("utf8");
}

function formatHexDump(text = "", maxBytes = 256) {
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

// Installed shell builtins & CLI tools for authentic bash/zsh Tab completion
export const REAL_SHELL_COMMANDS = [
  "alias", "apt", "apt-get", "arp", "autopsy", "awk", "b2sum", "base64", "basename", "binwalk",
  "blkid", "cal", "capinfos", "cat", "cd", "chain-of-custody", "chmod", "chown", "clear", "cp",
  "curl", "cut", "date", "dd", "df", "diff", "dig", "dir", "dirname", "dmesg", "drone-gps",
  "du", "echo", "env", "evtx-dump", "exiftool", "exit", "export", "false", "fdisk", "file",
  "find", "fls", "foremost", "free", "fsstat", "grep", "head", "help", "hexdump", "history",
  "host", "hostname", "hostnamectl", "htop", "icat", "id", "ifconfig", "ip", "ipconfig",
  "iptables", "journalctl", "kali", "kill", "last", "less", "logout", "ls", "lsb_release",
  "lsblk", "lscpu", "lspci", "lsusb", "macchanger", "man", "md5sum", "mft-compare", "mft-dump",
  "mkdir", "mmls", "more", "mount", "mv", "nano", "nc", "neofetch", "netcat", "netstat", "nl",
  "nmap", "npc-check", "nslookup", "parse-sawdust", "pcap-info", "pico", "ping", "pkill",
  "prefetch-dump", "printf", "ps", "pstree", "pwd", "realpath", "reboot", "reg-query", "reset",
  "rev", "rm", "rmdir", "route", "scalpel", "seq", "service", "sha1sum", "sha256sum", "sort",
  "sqlite3", "ss", "stat", "statute", "statute-check", "strings", "su", "sudo", "systemctl",
  "tail", "tcpdump", "tee", "top", "touch", "tr", "traceroute", "tracert", "tree", "true",
  "tshark", "type", "ufw", "unalias", "uname", "uniq", "unset", "uptime", "vi", "vim", "vol",
  "volatility", "w", "warrant-check", "wc", "wget", "whereis", "which", "who", "whoami", "whois",
  "xxd", "yara"
];

function longestCommonPrefix(list) {
  if (!list || list.length === 0) return "";
  let prefix = list[0];
  for (let i = 1; i < list.length; i++) {
    while (!list[i].startsWith(prefix) && prefix.length > 0) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

// Authentic bash/zsh Tab completion (binaries + live VFS paths, NO cheat hints)
export function getTabCompletions(inputValue, currentPath, vfs, user = "investigator") {
  const raw = inputValue || "";
  const endsWithSpace = /\s$/.test(raw);
  const lastSpaceIdx = raw.lastIndexOf(" ");
  const isFirstWord = lastSpaceIdx === -1 && !endsWithSpace;

  if (isFirstWord) {
    const token = raw;
    if (!token) return { matches: [], completed: raw };
    // If starts with ./ or /, complete executable/path instead of command list
    if (!token.includes("/")) {
      const matches = REAL_SHELL_COMMANDS.filter((c) => c.startsWith(token)).sort();
      if (matches.length === 0) return { matches: [], completed: raw };
      if (matches.length === 1) return { matches, completed: matches[0] + " " };
      const lcp = longestCommonPrefix(matches);
      return { matches, completed: lcp.length > token.length ? lcp : raw };
    }
  }

  // Path completion for current argument
  const tokenStart = endsWithSpace ? raw.length : lastSpaceIdx + 1;
  const prefix = raw.slice(tokenStart);
  const slashIdx = prefix.lastIndexOf("/");
  const dirPart = slashIdx === -1 ? "" : prefix.slice(0, slashIdx + 1);
  const basePrefix = slashIdx === -1 ? prefix : prefix.slice(slashIdx + 1);

  let targetDir = currentPath;
  if (dirPart) {
    const dirNoTrail = dirPart === "/" ? "/" : dirPart.replace(/\/+$/, "");
    targetDir = resolvePath(dirNoTrail || "/", currentPath, user);
  }

  const entries = vfs?.dirs?.[targetDir] || [];
  const matches = entries
    .filter((name) => {
      if (name.startsWith(".") && !basePrefix.startsWith(".")) return false;
      return name.startsWith(basePrefix);
    })
    .sort()
    .map((name) => {
      const full = cleanPath(`${targetDir}/${name}`);
      return vfs?.dirs?.[full] ? `${name}/` : name;
    });

  if (matches.length === 0) return { matches: [], completed: raw };
  if (matches.length === 1) {
    const match = matches[0];
    const trailingSpace = match.endsWith("/") ? "" : " ";
    return {
      matches,
      completed: raw.slice(0, tokenStart) + dirPart + match + trailingSpace
    };
  }
  const lcp = longestCommonPrefix(matches);
  const completed = lcp.length > basePrefix.length ? raw.slice(0, tokenStart) + dirPart + lcp : raw;
  return { matches, completed };
}

function writeVfsFileMutable(vfsObj, filePath, content, isAppend, owner = "investigator", description = "User file") {
  const parent = cleanPath(filePath.substring(0, filePath.lastIndexOf("/")) || "/");
  const name = filePath.split("/").pop();
  if (!vfsObj.dirs[parent]) return false;
  const existing = vfsObj.files[filePath]?.content || "";
  const nextContent = isAppend && existing ? `${existing}\n${content}` : content;
  if (!vfsObj.dirs[parent].includes(name)) {
    vfsObj.dirs[parent] = [...vfsObj.dirs[parent], name];
  }
  vfsObj.files[filePath] = {
    size: nextContent.length,
    perms: vfsObj.files[filePath]?.perms || "-rw-r--r--",
    owner: vfsObj.files[filePath]?.owner || owner,
    description: vfsObj.files[filePath]?.description || description,
    content: nextContent
  };
  return true;
}

function cloneVfs(vfs) {
  const dirs = {};
  Object.keys(vfs.dirs || {}).forEach((k) => {
    dirs[k] = [...vfs.dirs[k]];
  });
  const files = {};
  Object.keys(vfs.files || {}).forEach((k) => {
    files[k] = { ...vfs.files[k] };
  });
  return { dirs, files };
}

// Apply a single pipe stage to stdin text
function applyPipeStage(stageCmd, stdinText, ctx) {
  const tokens = tokenizeCommand(stageCmd);
  if (tokens.length === 0) return { type: "output", text: stdinText };
  const op = tokens[0].toLowerCase();
  const args = tokens.slice(1);
  const { flags, positional } = parseCombinedFlags(args);
  const lines = stdinText === "" ? [] : stdinText.split("\n");

  if (op === "grep") {
    const isCaseInsensitive = flags.has("i");
    const isLineNumber = flags.has("n");
    const isInvert = flags.has("v");
    const isCount = flags.has("c");
    const pattern = positional.join(" ");
    const matched = [];
    lines.forEach((line, idx) => {
      let hit = !pattern
        ? true
        : isCaseInsensitive
        ? line.toLowerCase().includes(pattern.toLowerCase())
        : line.includes(pattern);
      if (isInvert) hit = !hit;
      if (hit) matched.push(isLineNumber ? `${idx + 1}:${line}` : line);
    });
    if (isCount) return { type: "output", text: String(matched.length) };
    return matched.length > 0 ? { type: "output", text: matched.join("\n") } : null;
  }

  if (op === "head") {
    let count = 10;
    const nIdx = args.indexOf("-n");
    if (nIdx !== -1 && args[nIdx + 1]) count = Math.max(0, parseInt(args[nIdx + 1], 10) || 10);
    else {
      const dashNum = args.find((a) => /^-\d+$/.test(a));
      if (dashNum) count = Math.max(0, parseInt(dashNum.slice(1), 10) || 10);
    }
    return { type: "output", text: lines.slice(0, count).join("\n") };
  }

  if (op === "tail") {
    let count = 10;
    const nIdx = args.indexOf("-n");
    if (nIdx !== -1 && args[nIdx + 1]) count = Math.max(0, parseInt(args[nIdx + 1], 10) || 10);
    else {
      const dashNum = args.find((a) => /^-\d+$/.test(a));
      if (dashNum) count = Math.max(0, parseInt(dashNum.slice(1), 10) || 10);
    }
    return { type: "output", text: lines.slice(Math.max(0, lines.length - count)).join("\n") };
  }

  if (op === "wc") {
    const lineCount = lines.length;
    const wordCount = stdinText.trim() ? stdinText.trim().split(/\s+/).length : 0;
    const byteCount = stdinText.length;
    if (flags.has("l") && !flags.has("w") && !flags.has("c")) return { type: "output", text: `${lineCount}` };
    if (flags.has("w") && !flags.has("l") && !flags.has("c")) return { type: "output", text: `${wordCount}` };
    if (flags.has("c") && !flags.has("l") && !flags.has("w")) return { type: "output", text: `${byteCount}` };
    return { type: "output", text: `${String(lineCount).padStart(7)} ${String(wordCount).padStart(7)} ${String(byteCount).padStart(7)}` };
  }

  if (op === "sort") {
    let out = [...lines];
    if (flags.has("n")) {
      out.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0));
    } else if (flags.has("f")) {
      out.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    } else {
      out.sort();
    }
    if (flags.has("r")) out.reverse();
    if (flags.has("u")) out = Array.from(new Set(out));
    return { type: "output", text: out.join("\n") };
  }

  if (op === "uniq") {
    const out = [];
    let prev = null;
    let count = 0;
    const flush = () => {
      if (prev !== null) {
        out.push(flags.has("c") ? `${String(count).padStart(7)} ${prev}` : prev);
      }
    };
    for (const l of lines) {
      if (l === prev) {
        count++;
      } else {
        flush();
        prev = l;
        count = 1;
      }
    }
    flush();
    return { type: "output", text: out.join("\n") };
  }

  if (op === "cut") {
    let delim = "\t";
    let fieldSpec = "1";
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-d" && args[i + 1] !== undefined) { delim = args[++i]; }
      else if (args[i].startsWith("-d") && args[i].length > 2) { delim = args[i].slice(2); }
      else if (args[i] === "-f" && args[i + 1] !== undefined) { fieldSpec = args[++i]; }
      else if (args[i].startsWith("-f") && args[i].length > 2) { fieldSpec = args[i].slice(2); }
    }
    const indices = fieldSpec.split(",").map((n) => parseInt(n, 10) - 1).filter((n) => n >= 0);
    const out = lines.map((line) => {
      const parts = line.split(delim);
      return indices.map((idx) => parts[idx] ?? "").join(delim);
    });
    return { type: "output", text: out.join("\n") };
  }

  if (op === "tr") {
    const set1 = positional[0] || "";
    const set2 = positional[1] || "";
    if (flags.has("d") && set1) {
      const chars = new Set(set1.split(""));
      return { type: "output", text: Array.from(stdinText).filter((c) => !chars.has(c)).join("") };
    }
    if (set1 === "a-z" && set2 === "A-Z") return { type: "output", text: stdinText.toUpperCase() };
    if (set1 === "A-Z" && set2 === "a-z") return { type: "output", text: stdinText.toLowerCase() };
    if (set1 && set2) {
      let res = stdinText;
      for (let i = 0; i < set1.length; i++) {
        res = res.split(set1[i]).join(set2[Math.min(i, set2.length - 1)]);
      }
      return { type: "output", text: res };
    }
    return { type: "output", text: stdinText };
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
      const out = lines.map((line) => {
        const cols = delim ? line.split(delim) : line.trim().split(/\s+/);
        return fieldMatches.map((idx) => (idx === 0 ? line : cols[idx - 1] ?? "")).join(" ");
      });
      return { type: "output", text: out.join("\n") };
    }
    return { type: "output", text: stdinText };
  }

  if (op === "nl") {
    return { type: "output", text: lines.map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join("\n") };
  }

  if (op === "rev") {
    return { type: "output", text: lines.map((l) => l.split("").reverse().join("")).join("\n") };
  }

  if (op === "strings") {
    const out = lines.filter((l) => /[a-zA-Z0-9_\-.]{4,}/.test(l));
    return { type: "output", text: out.join("\n") };
  }

  if (op === "xxd" || op === "hexdump") {
    return { type: "output", text: formatHexDump(stdinText, 512) };
  }

  if (op === "base64") {
    try {
      const out = flags.has("d") ? decodeBase64Browser(stdinText) : encodeBase64Browser(stdinText);
      return { type: "output", text: out };
    } catch {
      return { type: "error", text: "base64: invalid input" };
    }
  }

  if (op === "tee") {
    const isAppend = flags.has("a");
    const target = positional[0];
    if (target) {
      const fp = resolvePath(target, ctx.currentPath, ctx.user);
      writeVfsFileMutable(ctx.vfs, fp, stdinText, isAppend, ctx.user);
      ctx.vfsDirty = true;
    }
    return { type: "output", text: stdinText };
  }

  if (op === "cat") {
    if (flags.has("n")) {
      return { type: "output", text: lines.map((l, i) => `${String(i + 1).padStart(6)}\t${l}`).join("\n") };
    }
    return { type: "output", text: stdinText };
  }

  return { type: "output", text: stdinText };
}

// Playground & Real Terminal Command Dispatcher
export function executePlaygroundCommand(rawCmd, currentPath, setCurrentPath, vfs, setVfs, options = {}) {
  const rawInput = (rawCmd || "").trim();
  if (!rawInput) return null;

  const rawMode = Boolean(options.rawMode);
  const initialUser = options.user || "investigator";
  const host = options.host || "fsuu-forensics";
  const commandHistory = Array.isArray(options.commandHistory) ? options.commandHistory : [];
  const defaultEnv = {
    SHELL: "/usr/bin/zsh",
    USER: initialUser,
    LOGNAME: initialUser,
    HOSTNAME: host,
    PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/tools",
    HOME: initialUser === "root" ? "/root" : "/home/investigator",
    PWD: currentPath,
    OLDPWD: options.prevDir || currentPath,
    LANG: "en_US.UTF-8",
    TERM: "xterm-256color",
    EDITOR: "nano",
    ...(options.envVars || {})
  };
  const defaultAliases = {
    ll: "ls -la",
    la: "ls -A",
    ...(options.aliases || {})
  };

  // Handle bash/zsh history expansion: !! and !n
  let expandedInput = rawInput;
  if (expandedInput === "!!") {
    if (commandHistory.length === 0) {
      return { type: "error", text: "zsh: no previous command" };
    }
    expandedInput = commandHistory[commandHistory.length - 1];
  } else if (/^!\d+$/.test(expandedInput)) {
    const idx = parseInt(expandedInput.slice(1), 10) - 1;
    if (idx < 0 || idx >= commandHistory.length) {
      return { type: "error", text: `zsh: no such event: ${expandedInput.slice(1)}` };
    }
    expandedInput = commandHistory[idx];
  }

  // Shared mutable state across chained commands (;, &&, ||) so `mkdir a && cd a && touch b` works cleanly
  const ctx = {
    rawMode,
    user: initialUser,
    userDirty: false,
    host,
    currentPath,
    pathDirty: false,
    prevDir: options.prevDir || currentPath,
    prevDirDirty: false,
    vfs: cloneVfs(vfs),
    vfsDirty: false,
    env: { ...defaultEnv },
    envDirty: false,
    aliases: { ...defaultAliases },
    aliasesDirty: false,
    commandHistory,
    onClearHistory: options.onClearHistory
  };

  const commitState = () => {
    if (ctx.vfsDirty && setVfs) setVfs(ctx.vfs);
    if (ctx.pathDirty && setCurrentPath) setCurrentPath(ctx.currentPath);
    if (ctx.prevDirDirty && options.onPrevDirChange) options.onPrevDirChange(ctx.prevDir);
    if (ctx.userDirty && options.onUserChange) options.onUserChange(ctx.user);
    if (ctx.envDirty && options.onEnvChange) options.onEnvChange(ctx.env);
    if (ctx.aliasesDirty && options.onAliasesChange) options.onAliasesChange(ctx.aliases);
  };

  // Support ;, &&, || chaining
  const chain = splitShellChain(expandedInput);
  if (chain.length > 1) {
    const outputs = [];
    let lastFailed = false;
    let lastRes = null;

    for (let i = 0; i < chain.length; i++) {
      const seg = chain[i];
      if (i > 0) {
        const prevOp = chain[i - 1].op;
        if (prevOp === "&&" && lastFailed) continue;
        if (prevOp === "||" && !lastFailed) continue;
      }
      const res = executePipelineOrSingle(seg.cmd, ctx);
      if (res && (res.type === "clear" || res.type === "nano" || res.type === "exit")) {
        commitState();
        return res;
      }
      lastFailed = Boolean(res && res.type === "error");
      lastRes = res;
      if (res && res.text !== undefined && res.text !== "") {
        outputs.push(res.text);
      }
    }

    commitState();
    if (outputs.length === 0) return null;
    return {
      type: lastFailed && outputs.length === 1 ? "error" : lastRes?.type || "output",
      text: outputs.join("\n")
    };
  }

  const singleRes = executePipelineOrSingle(expandedInput, ctx);
  commitState();
  return singleRes;
}

function executePipelineOrSingle(cmdStr, ctx) {
  // Handle output redirection at end of pipeline or single command
  const redir = extractRedirection(cmdStr);
  if (redir && redir.cmdPart && redir.targetFile) {
    const res = executePipelineOrSingle(redir.cmdPart, ctx);
    if (res && res.type === "error") return res;
    const textToWrite = (res && res.text) || "";
    const filePath = resolvePath(redir.targetFile, ctx.currentPath, ctx.user);
    const ok = writeVfsFileMutable(ctx.vfs, filePath, textToWrite, redir.isAppend, ctx.user, `Output redirected from '${redir.cmdPart}'`);
    if (!ok) {
      return { type: "error", text: `zsh: no such file or directory: ${redir.targetFile}` };
    }
    ctx.vfsDirty = true;
    return ctx.rawMode ? null : { type: "success", text: `Written to ${filePath.split("/").pop()} (${textToWrite.length} bytes)` };
  }

  // Handle multi-stage pipes
  const stages = splitPipes(cmdStr);
  if (stages.length > 1) {
    let currentRes = executeSingleCommand(stages[0], ctx);
    if (currentRes && currentRes.type === "error") return currentRes;
    for (let i = 1; i < stages.length; i++) {
      const stdinText = (currentRes && currentRes.text) || "";
      currentRes = applyPipeStage(stages[i], stdinText, ctx);
      if (currentRes && currentRes.type === "error") return currentRes;
    }
    return currentRes;
  }

  return executeSingleCommand(cmdStr, ctx);
}

function executeSingleCommand(rawSegment, ctx) {
  ctx.env.PWD = ctx.currentPath;
  ctx.env.OLDPWD = ctx.prevDir;
  ctx.env.USER = ctx.user;
  ctx.env.LOGNAME = ctx.user;
  ctx.env.HOME = ctx.user === "root" ? "/root" : "/home/investigator";

  let segment = (rawSegment || "").trim();
  if (!segment || segment.startsWith("#")) return null;

  // Expand environment variables ($VAR, ${VAR})
  segment = expandEnvVars(segment, ctx.env);

  // Expand first-word alias
  const rawFirst = segment.split(/\s+/)[0];
  if (ctx.aliases[rawFirst] && rawFirst !== "alias" && rawFirst !== "unalias") {
    segment = ctx.aliases[rawFirst] + segment.slice(rawFirst.length);
  }

  const tokens = tokenizeCommand(segment);
  if (tokens.length === 0) return null;

  const cmd = tokens[0].toLowerCase();
  const rawArgs = tokens.slice(1);
  // Expand simple globs (* / ?) on arguments except grep/find patterns
  const skipGlob = cmd === "grep" || cmd === "find" || cmd === "echo" || cmd === "printf" || cmd === "alias" || cmd === "export";
  const args = skipGlob
    ? rawArgs
    : rawArgs.flatMap((a) => (a.startsWith("-") ? [a] : expandGlobArg(a, ctx.currentPath, ctx.vfs, ctx.user)));

  const currentPath = ctx.currentPath;
  const vfs = ctx.vfs;
  const rawMode = ctx.rawMode;
  const user = ctx.user;
  const rawCmd = segment;

  // Helper wrappers so legacy handlers below also mutate ctx.vfs / ctx.currentPath cleanly
  const setCurrentPath = (next) => {
    ctx.prevDir = ctx.currentPath;
    ctx.prevDirDirty = true;
    ctx.currentPath = next;
    ctx.pathDirty = true;
  };
  const setVfs = (updater) => {
    ctx.vfs = typeof updater === "function" ? updater(ctx.vfs) : updater;
    ctx.vfsDirty = true;
  };

  // Helper to resolve file path (strict in rawMode, convenience /evidence/ fallback in guided mode)
  const resolveReadableFile = (arg) => {
    const direct = resolvePath(arg, currentPath, user);
    if (vfs.files[direct]) return direct;
    if (!rawMode && !arg.includes("/")) {
      const fb = `/evidence/${arg}`;
      if (vfs.files[fb]) return fb;
    }
    return direct;
  };

  // 0. Shell Builtins (export, unset, alias, unalias, true, false, which, type, hostname, basename, dirname, realpath, printf, seq)
  if (cmd === "true" || cmd === ":") return null;
  if (cmd === "false") return { type: "error", text: "" };

  if (cmd === "hostname") {
    return { type: "output", text: ctx.host };
  }

  if (cmd === "export") {
    if (args.length === 0) {
      return {
        type: "output",
        text: Object.entries(ctx.env).map(([k, v]) => `declare -x ${k}="${v}"`).join("\n")
      };
    }
    for (const a of args) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        const key = a.slice(0, eq);
        const val = a.slice(eq + 1);
        ctx.env[key] = val;
        ctx.envDirty = true;
      }
    }
    return null;
  }

  if (cmd === "unset") {
    for (const a of args) {
      delete ctx.env[a];
      ctx.envDirty = true;
    }
    return null;
  }

  if (cmd === "alias") {
    if (args.length === 0) {
      return {
        type: "output",
        text: Object.entries(ctx.aliases).map(([k, v]) => `${k}='${v}'`).join("\n")
      };
    }
    for (const a of args) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        ctx.aliases[a.slice(0, eq)] = a.slice(eq + 1);
        ctx.aliasesDirty = true;
      } else if (ctx.aliases[a]) {
        return { type: "output", text: `${a}='${ctx.aliases[a]}'` };
      } else {
        return { type: "error", text: `alias: ${a}: not found` };
      }
    }
    return null;
  }

  if (cmd === "unalias") {
    for (const a of args) {
      delete ctx.aliases[a];
      ctx.aliasesDirty = true;
    }
    return null;
  }

  if (cmd === "which" || cmd === "type") {
    if (!args[0]) return { type: "error", text: `${cmd}: missing operand` };
    const out = [];
    let anyErr = false;
    for (const target of args) {
      if (ctx.aliases[target]) {
        out.push(`${target}: aliased to ${ctx.aliases[target]}`);
      } else if (["cd", "pwd", "echo", "export", "unset", "alias", "unalias", "history", "exit", "logout", "type", "true", "false"].includes(target)) {
        out.push(cmd === "which" ? `${target}: shell built-in command` : `${target} is a shell builtin`);
      } else if (vfs.dirs["/tools"]?.includes(target)) {
        out.push(`/tools/${target}`);
      } else if (REAL_SHELL_COMMANDS.includes(target)) {
        out.push(`/usr/bin/${target}`);
      } else {
        out.push(`${target} not found`);
        anyErr = true;
      }
    }
    return { type: anyErr && out.length === 1 ? "error" : "output", text: out.join("\n") };
  }

  if (cmd === "basename") {
    if (!args[0]) return { type: "error", text: "basename: missing operand" };
    const base = args[0].replace(/\/+$/, "").split("/").pop() || "/";
    const suffix = args[1];
    return { type: "output", text: suffix && base.endsWith(suffix) ? base.slice(0, -suffix.length) : base };
  }

  if (cmd === "dirname") {
    if (!args[0]) return { type: "error", text: "dirname: missing operand" };
    const cleaned = args[0].replace(/\/+$/, "");
    const idx = cleaned.lastIndexOf("/");
    return { type: "output", text: idx === -1 ? "." : idx === 0 ? "/" : cleaned.slice(0, idx) };
  }

  if (cmd === "realpath") {
    if (!args[0]) return { type: "error", text: "realpath: missing operand" };
    return { type: "output", text: resolvePath(args[0], currentPath, user) };
  }

  if (cmd === "seq") {
    const nums = args.map((a) => parseInt(a, 10)).filter((n) => !Number.isNaN(n));
    let start = 1, step = 1, end = 1;
    if (nums.length === 1) { end = nums[0]; }
    else if (nums.length === 2) { start = nums[0]; end = nums[1]; }
    else if (nums.length >= 3) { start = nums[0]; step = nums[1] || 1; end = nums[2]; }
    const out = [];
    for (let v = start; step > 0 ? v <= end : v >= end; v += step) {
      out.push(String(v));
      if (out.length >= 200) break;
    }
    return { type: "output", text: out.join("\n") };
  }

  if (cmd === "cal") {
    const now = new Date();
    const monthName = now.toLocaleString("en-US", { month: "long", year: "numeric" });
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const header = `${monthName.padStart(Math.floor((20 + monthName.length) / 2))}\nSu Mo Tu We Th Fr Sa`;
    const cells = Array(firstDay).fill("  ");
    for (let d = 1; d <= daysInMonth; d++) cells.push(String(d).padStart(2));
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7).join(" "));
    return { type: "output", text: `${header}\n${rows.join("\n")}` };
  }

  if (cmd === "du") {
    const { flags, positional } = parseCombinedFlags(args);
    const target = positional[0] ? resolvePath(positional[0], currentPath, user) : currentPath;
    const isHuman = flags.has("h");
    if (vfs.files[target]) {
      const sz = vfs.files[target].size || 0;
      return { type: "output", text: `${isHuman ? formatHumanSize(sz) : Math.max(4, Math.ceil(sz / 1024))}\t${positional[0] || target}` };
    }
    if (!vfs.dirs[target]) return { type: "error", text: `du: cannot access '${positional[0] || target}': No such file or directory` };
    const totalBytes = Object.entries(vfs.files)
      .filter(([p]) => target === "/" || p.startsWith(target + "/"))
      .reduce((acc, [, f]) => acc + (f.size || 0), 4096);
    return { type: "output", text: `${isHuman ? formatHumanSize(totalBytes) : Math.ceil(totalBytes / 1024)}\t${positional[0] || "."}` };
  }

  if (cmd === "lsblk") {
    return {
      type: "output",
      text: `NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS
sda      8:0    0   50G  0 disk
└─sda1   8:1    0   50G  0 part /
sdb      8:16   1   30G  1 disk
└─sdb1   8:17   1   30G  1 part /evidence`
    };
  }

  if (cmd === "mount") {
    return {
      type: "output",
      text: `/dev/sda1 on / type ext4 (rw,relatime,errors=remount-ro)
/dev/sdb1 on /evidence type ntfs3 (ro,nosuid,nodev,noexec,noatime)
tmpfs on /tmp type tmpfs (rw,nosuid,nodev)`
    };
  }

  if (cmd === "lscpu") {
    return {
      type: "output",
      text: `Architecture:            x86_64
CPU op-mode(s):          32-bit, 64-bit
Address sizes:           48 bits physical, 48 bits virtual
Byte Order:              Little Endian
CPU(s):                  8
Model name:              AMD EPYC 7763 64-Core Processor
Thread(s) per core:      2
Core(s) per socket:      4`
    };
  }

  // Standalone text filters (sort, uniq, cut, tr, nl, rev, awk) when called directly with a file
  if (["sort", "uniq", "cut", "tr", "nl", "rev", "awk"].includes(cmd)) {
    const fileCandidate = args.slice().reverse().find((a) => !a.startsWith("-") && vfs.files[resolveReadableFile(a)]);
    if (fileCandidate) {
      const fp = resolveReadableFile(fileCandidate);
      const stageWithoutFile = rawCmd.replace(fileCandidate, "").trim();
      return applyPipeStage(stageWithoutFile, vfs.files[fp].content || "", ctx);
    }
    return { type: "error", text: `${cmd}: missing file operand` };
  }

  if (cmd === "sqlite3") {
    const targetArg = args.find((a) => !a.startsWith("-"));
    if (!targetArg) return { type: "error", text: "Usage: sqlite3 <database_file> [sql_query]" };
    const fp = resolveReadableFile(targetArg);
    if (!vfs.files[fp]) return { type: "error", text: `Error: unable to open database "${targetArg}"` };
    const query = args.slice(args.indexOf(targetArg) + 1).join(" ").trim();
    if (query === ".tables") return { type: "output", text: "contacts" };
    if (query === ".schema") {
      return { type: "output", text: "CREATE TABLE contacts (id INTEGER PRIMARY KEY, alias TEXT, phone TEXT, detail TEXT);" };
    }
    return { type: "output", text: vfs.files[fp].content };
  }

  // 1. Directory Navigation & Filesystem Utilities
  if (cmd === "pwd") {
    return { type: "output", text: currentPath };
  }

  if (cmd === "cd") {
    const target = args[0] || "~";
    if (target === "-") {
      const prev = ctx.prevDir || currentPath;
      setCurrentPath(prev);
      return { type: "output", text: prev };
    }
    const resolved = resolvePath(target, currentPath, user);
    if (vfs.dirs[resolved]) {
      setCurrentPath(resolved);
      return null;
    }
    if (vfs.files[resolved]) {
      return { type: "error", text: `cd: not a directory: ${target}` };
    }
    return { type: "error", text: `cd: no such file or directory: ${target}` };
  }

  if (cmd === "ls" || cmd === "dir") {
    const { flags, positional } = parseCombinedFlags(args);
    const isLong = flags.has("l");
    const isAll = flags.has("a") || flags.has("A");
    const isHuman = flags.has("h");
    const isOnePerLine = flags.has("1");
    const isRecursive = flags.has("R");

    const targets = positional.length > 0 ? positional : [currentPath];
    const blocks = [];

    const listDir = (dirPath, showHeader) => {
      const rawItems = vfs.dirs[dirPath] || [];
      const items = isAll ? rawItems : rawItems.filter((n) => !n.startsWith("."));
      const header = showHeader ? `${dirPath}:\n` : "";

      if (!isLong) {
        const formatted = items.map((name) => {
          const full = cleanPath(`${dirPath}/${name}`);
          return vfs.dirs[full] ? `${name}/` : name;
        });
        const sep = isOnePerLine ? "\n" : "  ";
        let out = header + formatted.join(sep);
        if (isRecursive) {
          const subDirs = items
            .map((name) => cleanPath(`${dirPath}/${name}`))
            .filter((full) => Boolean(vfs.dirs[full]));
          for (const sub of subDirs) {
            out += `\n\n${listDir(sub, true)}`;
          }
        }
        return out;
      }

      const lines = [`total ${Math.max(4, items.length * 4)}`];
      if (flags.has("a")) {
        lines.push(`drwxr-xr-x 2 ${user} ${user} ${isHuman ? "4.0K".padStart(6) : "4096".padStart(10)} Oct 13 00:00 .`);
        lines.push(`drwxr-xr-x 4 root root ${isHuman ? "4.0K".padStart(6) : "4096".padStart(10)} Oct 13 00:00 ..`);
      }
      for (const name of items) {
        const full = cleanPath(`${dirPath}/${name}`);
        if (vfs.dirs[full]) {
          lines.push(`drwxr-xr-x 2 root root ${isHuman ? "4.0K".padStart(6) : "4096".padStart(10)} Oct 13 00:00 ${name}/`);
        } else if (vfs.files[full]) {
          const f = vfs.files[full];
          const sz = isHuman ? formatHumanSize(f.size).padStart(6) : String(f.size).padStart(10);
          lines.push(`${f.perms} 1 ${f.owner} ${f.owner} ${sz} Oct 13 00:00 ${name}`);
        } else if (dirPath === "/tools") {
          lines.push(`-rwxr-xr-x 1 root root ${isHuman ? "128K".padStart(6) : "131072".padStart(10)} Oct 13 00:00 ${name}`);
        }
      }
      let out = header + lines.join("\n");
      if (isRecursive) {
        const subDirs = items
          .map((name) => cleanPath(`${dirPath}/${name}`))
          .filter((full) => Boolean(vfs.dirs[full]));
        for (const sub of subDirs) {
          out += `\n\n${listDir(sub, true)}`;
        }
      }
      return out;
    };

    for (const t of targets) {
      const resolved = resolvePath(t, currentPath, user);
      if (vfs.dirs[resolved]) {
        blocks.push(listDir(resolved, targets.length > 1 || isRecursive));
      } else if (vfs.files[resolved]) {
        const f = vfs.files[resolved];
        const sz = isHuman ? formatHumanSize(f.size).padStart(6) : String(f.size).padStart(10);
        blocks.push(isLong ? `${f.perms} 1 ${f.owner} ${f.owner} ${sz} Oct 13 00:00 ${t}` : t);
      } else {
        return { type: "error", text: `ls: cannot access '${t}': No such file or directory` };
      }
    }

    const joined = blocks.filter(Boolean).join("\n\n");
    if (!joined && rawMode) return null;
    return { type: "output", text: joined || (rawMode ? "" : "(empty directory)") };
  }

  if (cmd === "cat" || cmd === "less" || cmd === "more") {
    const { flags, positional } = parseCombinedFlags(args);
    if (positional.length === 0) return { type: "error", text: "cat: missing file operand" };
    const chunks = [];
    for (const target of positional) {
      const filePath = resolveReadableFile(target);
      if (vfs.files[filePath]) {
        chunks.push(vfs.files[filePath].content);
      } else if (vfs.dirs[filePath]) {
        return { type: "error", text: `cat: ${target}: Is a directory` };
      } else {
        return { type: "error", text: `cat: ${target}: No such file or directory` };
      }
    }
    const combined = chunks.join("\n");
    if (flags.has("n")) {
      const numbered = combined.split("\n").map((line, i) => `${String(i + 1).padStart(6)}\t${line}`).join("\n");
      return { type: "output", text: numbered };
    }
    return { type: "output", text: combined };
  }

  if (cmd === "head" || cmd === "tail") {
    let count = 10;
    const files = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-n" && args[i + 1] !== undefined) {
        count = Math.max(0, parseInt(args[++i], 10) || 10);
      } else if (/^-\d+$/.test(args[i])) {
        count = Math.max(0, parseInt(args[i].slice(1), 10) || 10);
      } else if (!args[i].startsWith("-")) {
        files.push(args[i]);
      }
    }
    if (files.length === 0) return { type: "error", text: `${cmd}: missing file operand` };
    const outputs = [];
    for (const target of files) {
      const filePath = resolveReadableFile(target);
      if (!vfs.files[filePath]) {
        return { type: "error", text: `${cmd}: cannot open '${target}' for reading: No such file or directory` };
      }
      const all = vfs.files[filePath].content.split("\n");
      const sliced = cmd === "head" ? all.slice(0, count) : all.slice(Math.max(0, all.length - count));
      outputs.push(files.length > 1 ? `==> ${target} <==\n${sliced.join("\n")}` : sliced.join("\n"));
    }
    return { type: "output", text: outputs.join("\n\n") };
  }

  if (cmd === "wc") {
    const { flags, positional } = parseCombinedFlags(args);
    if (positional.length === 0) return { type: "error", text: "wc: missing file operand" };
    const linesOut = [];
    for (const target of positional) {
      const filePath = resolveReadableFile(target);
      if (!vfs.files[filePath]) {
        return { type: "error", text: `wc: ${target}: No such file or directory` };
      }
      const text = vfs.files[filePath].content || "";
      const l = text ? text.split("\n").length : 0;
      const w = text.trim() ? text.trim().split(/\s+/).length : 0;
      const c = vfs.files[filePath].size ?? text.length;
      if (flags.has("l") && !flags.has("w") && !flags.has("c")) linesOut.push(`${l} ${target}`);
      else if (flags.has("w") && !flags.has("l") && !flags.has("c")) linesOut.push(`${w} ${target}`);
      else if (flags.has("c") && !flags.has("l") && !flags.has("w")) linesOut.push(`${c} ${target}`);
      else linesOut.push(` ${l}  ${w} ${c} ${target}`);
    }
    return { type: "output", text: linesOut.join("\n") };
  }

  if (cmd === "touch") {
    const { positional } = parseCombinedFlags(args);
    if (positional.length === 0) return { type: "error", text: "touch: missing file operand" };
    const created = [];
    for (const target of positional) {
      const filePath = resolvePath(target, currentPath, user);
      const parent = cleanPath(filePath.substring(0, filePath.lastIndexOf("/")) || "/");
      const name = filePath.split("/").pop();
      if (!vfs.dirs[parent]) {
        return { type: "error", text: `touch: cannot touch '${target}': No such file or directory` };
      }
      if (!vfs.dirs[parent].includes(name)) {
        vfs.dirs[parent] = [...vfs.dirs[parent], name];
      }
      if (!vfs.files[filePath]) {
        vfs.files[filePath] = { size: 0, perms: "-rw-r--r--", owner: user, content: "" };
      }
      ctx.vfsDirty = true;
      created.push(name);
    }
    return rawMode ? null : { type: "success", text: `Created file: ${created.join(", ")}` };
  }

  if (cmd === "mkdir") {
    const { flags, positional } = parseCombinedFlags(args);
    if (positional.length === 0) return { type: "error", text: "mkdir: missing operand" };
    const makeParents = flags.has("p");
    const verbose = flags.has("v");
    const messages = [];

    for (const target of positional) {
      const dirPath = resolvePath(target, currentPath, user);
      if (vfs.dirs[dirPath]) {
        if (!makeParents) return { type: "error", text: `mkdir: cannot create directory '${target}': File exists` };
        continue;
      }
      if (makeParents) {
        const parts = dirPath.split("/").filter(Boolean);
        let acc = "";
        for (const part of parts) {
          const parent = acc || "/";
          acc += "/" + part;
          if (!vfs.dirs[acc]) {
            if (!vfs.dirs[parent].includes(part)) vfs.dirs[parent] = [...vfs.dirs[parent], part];
            vfs.dirs[acc] = [];
            if (verbose) messages.push(`mkdir: created directory '${acc}'`);
          }
        }
      } else {
        const parent = cleanPath(dirPath.substring(0, dirPath.lastIndexOf("/")) || "/");
        const name = dirPath.split("/").pop();
        if (!vfs.dirs[parent]) {
          return { type: "error", text: `mkdir: cannot create directory '${target}': No such file or directory` };
        }
        if (!vfs.dirs[parent].includes(name)) vfs.dirs[parent] = [...vfs.dirs[parent], name];
        vfs.dirs[dirPath] = [];
        if (verbose) messages.push(`mkdir: created directory '${target}'`);
      }
      ctx.vfsDirty = true;
    }

    if (rawMode) {
      return messages.length > 0 ? { type: "output", text: messages.join("\n") } : null;
    }
    return { type: "success", text: `Created directory: ${resolvePath(positional[0], currentPath, user)}` };
  }

  if (cmd === "rm") {
    const { flags, positional } = parseCombinedFlags(args);
    const recursive = flags.has("r") || flags.has("R");
    const force = flags.has("f");
    const verbose = flags.has("v");
    if (positional.length === 0) return force ? null : { type: "error", text: "rm: missing operand" };
    const messages = [];

    for (const target of positional) {
      const targetPath = resolvePath(target, currentPath, user);
      if (targetPath === "/") return { type: "error", text: "rm: it is dangerous to operate recursively on '/'" };
      const isDir = Boolean(vfs.dirs[targetPath]);
      const isFile = Boolean(vfs.files[targetPath]);
      if (!isDir && !isFile) {
        if (!force) return { type: "error", text: `rm: cannot remove '${target}': No such file or directory` };
        continue;
      }
      if (isDir && !recursive) {
        return { type: "error", text: `rm: cannot remove '${target}': Is a directory` };
      }

      const parent = cleanPath(targetPath.substring(0, targetPath.lastIndexOf("/")) || "/");
      const name = targetPath.split("/").pop();
      if (isDir) {
        Object.keys(vfs.files).forEach((p) => {
          if (p.startsWith(targetPath + "/")) delete vfs.files[p];
        });
        Object.keys(vfs.dirs).forEach((p) => {
          if (p === targetPath || p.startsWith(targetPath + "/")) delete vfs.dirs[p];
        });
      } else {
        delete vfs.files[targetPath];
      }
      if (vfs.dirs[parent]) {
        vfs.dirs[parent] = vfs.dirs[parent].filter((n) => n !== name);
      }
      ctx.vfsDirty = true;
      if (verbose) messages.push(`removed '${target}'`);
    }

    if (rawMode) {
      return messages.length > 0 ? { type: "output", text: messages.join("\n") } : null;
    }
    return { type: "info", text: `Removed: ${positional.join(", ")}` };
  }

  if (cmd === "echo" || cmd === "printf") {
    const enableEscapes = cmd === "printf" || args[0] === "-e";
    const textArgs = cmd === "echo" && (args[0] === "-e" || args[0] === "-n") ? args.slice(1) : args;
    let out = textArgs.join(" ");
    if (enableEscapes) {
      out = out.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
    }
    return { type: "output", text: out };
  }

  if (cmd === "find") {
    let targetDir = currentPath;
    let namePattern = null;
    let typeFilter = null;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-name" || args[i] === "-iname") {
        namePattern = { pat: args[++i] || "*", insensitive: args[i - 1] === "-iname" };
      } else if (args[i] === "-type") {
        typeFilter = args[++i];
      } else if (!args[i].startsWith("-") && i === 0) {
        targetDir = resolvePath(args[i], currentPath, user);
      }
    }
    if (!vfs.dirs[targetDir] && !vfs.files[targetDir]) {
      return { type: "error", text: `find: '${args[0]}': No such file or directory` };
    }
    const matchesDir = (p) => targetDir === "/" || p === targetDir || p.startsWith(targetDir + "/");
    let entries = [];
    if (typeFilter !== "f") {
      entries.push(...Object.keys(vfs.dirs).filter(matchesDir));
    }
    if (typeFilter !== "d") {
      entries.push(...Object.keys(vfs.files).filter(matchesDir));
    }
    if (namePattern) {
      const rx = globToRegex(namePattern.insensitive ? namePattern.pat.toLowerCase() : namePattern.pat);
      entries = entries.filter((p) => {
        const base = p.split("/").pop() || "/";
        return rx.test(namePattern.insensitive ? base.toLowerCase() : base);
      });
    }
    const sorted = Array.from(new Set(entries)).sort();
    return sorted.length > 0 ? { type: "output", text: sorted.join("\n") } : null;
  }

  // Interactive Text Editors (nano, pico, vim, vi)
  if (cmd === "nano" || cmd === "pico" || cmd === "vim" || cmd === "vi") {
    const filename = args.find((a) => !a.startsWith("-")) || "untitled.txt";
    const filePath = resolvePath(filename, currentPath, user);
    const parent = cleanPath(filePath.substring(0, filePath.lastIndexOf("/")) || "/");
    if (!vfs.dirs[parent]) {
      return { type: "error", text: `${cmd}: ${filename}: No such directory` };
    }
    if (vfs.dirs[filePath]) {
      return { type: "error", text: `${cmd}: '${filename}' is a directory` };
    }
    const existingFile = vfs.files[filePath];
    const initialContent = existingFile ? existingFile.content : "";
    return {
      type: "nano",
      filename: filename.split("/").pop(),
      filePath: filePath,
      content: initialContent,
      isNew: !existingFile,
      text: `[ GNU nano 7.2 - Opening '${filename.split("/").pop()}' ]`
    };
  }

  // File Copy (cp)
  if (cmd === "cp") {
    const { flags, positional } = parseCombinedFlags(args);
    const recursive = flags.has("r") || flags.has("R");
    if (positional.length < 2) {
      return { type: "error", text: "cp: missing destination file operand after '" + (positional[0] || "") + "'" };
    }
    const srcPath = resolvePath(positional[0], currentPath, user);
    const dstPath = resolvePath(positional[1], currentPath, user);

    if (vfs.dirs[srcPath]) {
      if (!recursive) return { type: "error", text: `cp: -r not specified; omitting directory '${positional[0]}'` };
      const dstParent = cleanPath(dstPath.substring(0, dstPath.lastIndexOf("/")) || "/");
      if (!vfs.dirs[dstParent]) return { type: "error", text: `cp: cannot create directory '${positional[1]}': No such file or directory` };
      const dstName = dstPath.split("/").pop();
      if (!vfs.dirs[dstParent].includes(dstName)) vfs.dirs[dstParent] = [...vfs.dirs[dstParent], dstName];
      Object.keys(vfs.dirs).forEach((d) => {
        if (d === srcPath || d.startsWith(srcPath + "/")) {
          const rel = d.slice(srcPath.length);
          vfs.dirs[cleanPath(dstPath + rel)] = [...vfs.dirs[d]];
        }
      });
      Object.keys(vfs.files).forEach((f) => {
        if (f.startsWith(srcPath + "/")) {
          const rel = f.slice(srcPath.length);
          vfs.files[cleanPath(dstPath + rel)] = { ...vfs.files[f] };
        }
      });
      ctx.vfsDirty = true;
      return null;
    }

    if (!vfs.files[srcPath]) return { type: "error", text: `cp: cannot stat '${positional[0]}': No such file or directory` };

    let finalDst = dstPath;
    let dstName = dstPath.split("/").pop();
    let dstParent = cleanPath(dstPath.substring(0, dstPath.lastIndexOf("/")) || "/");
    if (vfs.dirs[dstPath]) {
      dstParent = dstPath;
      dstName = srcPath.split("/").pop();
      finalDst = cleanPath(`${dstPath}/${dstName}`);
    }
    if (!vfs.dirs[dstParent]) return { type: "error", text: `cp: cannot create regular file '${positional[1]}': No such file or directory` };
    if (!vfs.dirs[dstParent].includes(dstName)) vfs.dirs[dstParent] = [...vfs.dirs[dstParent], dstName];
    vfs.files[finalDst] = { ...vfs.files[srcPath] };
    ctx.vfsDirty = true;
    return null;
  }

  // File Move / Rename (mv)
  if (cmd === "mv") {
    const { positional } = parseCombinedFlags(args);
    if (positional.length < 2) {
      return { type: "error", text: "mv: missing destination file operand after '" + (positional[0] || "") + "'" };
    }
    const srcPath = resolvePath(positional[0], currentPath, user);
    const dstPath = resolvePath(positional[1], currentPath, user);
    if (!vfs.files[srcPath] && !vfs.dirs[srcPath]) {
      return { type: "error", text: `mv: cannot stat '${positional[0]}': No such file or directory` };
    }

    const srcName = srcPath.split("/").pop();
    const srcParent = cleanPath(srcPath.substring(0, srcPath.lastIndexOf("/")) || "/");

    let finalDst = dstPath;
    let dstName = dstPath.split("/").pop();
    let dstParent = cleanPath(dstPath.substring(0, dstPath.lastIndexOf("/")) || "/");
    if (vfs.dirs[dstPath]) {
      dstParent = dstPath;
      dstName = srcName;
      finalDst = cleanPath(`${dstPath}/${dstName}`);
    }
    if (!vfs.dirs[dstParent]) {
      return { type: "error", text: `mv: cannot move '${positional[0]}' to '${positional[1]}': No such file or directory` };
    }

    if (vfs.dirs[srcParent]) vfs.dirs[srcParent] = vfs.dirs[srcParent].filter((n) => n !== srcName);
    if (!vfs.dirs[dstParent].includes(dstName)) vfs.dirs[dstParent] = [...vfs.dirs[dstParent], dstName];

    if (vfs.files[srcPath]) {
      vfs.files[finalDst] = vfs.files[srcPath];
      delete vfs.files[srcPath];
    } else if (vfs.dirs[srcPath]) {
      const movedDirs = Object.keys(vfs.dirs).filter((d) => d === srcPath || d.startsWith(srcPath + "/"));
      const movedFiles = Object.keys(vfs.files).filter((f) => f.startsWith(srcPath + "/"));
      movedDirs.forEach((d) => {
        vfs.dirs[cleanPath(finalDst + d.slice(srcPath.length))] = [...vfs.dirs[d]];
        delete vfs.dirs[d];
      });
      movedFiles.forEach((f) => {
        vfs.files[cleanPath(finalDst + f.slice(srcPath.length))] = { ...vfs.files[f] };
        delete vfs.files[f];
      });
    }
    ctx.vfsDirty = true;
    return null;
  }

  // Remove Directory (rmdir)
  if (cmd === "rmdir") {
    if (!args[0]) return { type: "error", text: "rmdir: missing operand" };
    const dirPath = resolvePath(args[0], currentPath, user);
    if (!vfs.dirs[dirPath]) return { type: "error", text: `rmdir: failed to remove '${args[0]}': No such directory` };
    if ((vfs.dirs[dirPath] || []).length > 0) return { type: "error", text: `rmdir: failed to remove '${args[0]}': Directory not empty` };
    const parent = cleanPath(dirPath.substring(0, dirPath.lastIndexOf("/")) || "/");
    const name = dirPath.split("/").pop();
    delete vfs.dirs[dirPath];
    if (vfs.dirs[parent]) vfs.dirs[parent] = vfs.dirs[parent].filter((n) => n !== name);
    ctx.vfsDirty = true;
    return null;
  }

  // File Permissions (chmod)
  if (cmd === "chmod") {
    if (args.length < 2) return { type: "error", text: "chmod: missing operand" };
    const mode = args[0];
    const target = resolvePath(args[1], currentPath, user);
    if (!vfs.files[target] && !vfs.dirs[target]) {
      return { type: "error", text: `chmod: cannot access '${args[1]}': No such file or directory` };
    }
    if (vfs.files[target]) {
      const octalMap = {
        "600": "-rw-------",
        "644": "-rw-r--r--",
        "444": "-r--r--r--",
        "700": "-rwx------",
        "755": "-rwxr-xr-x",
        "777": "-rwxrwxrwx"
      };
      let nextPerms = octalMap[mode];
      if (!nextPerms) {
        if (mode.includes("+x")) nextPerms = "-rwxr-xr-x";
        else if (mode.includes("-x")) nextPerms = "-rw-r--r--";
        else if (mode.includes("-w")) nextPerms = "-r--r--r--";
        else nextPerms = "-rw-r--r--";
      }
      vfs.files[target] = { ...vfs.files[target], perms: nextPerms };
      ctx.vfsDirty = true;
    }
    return null;
  }

  // File Ownership (chown)
  if (cmd === "chown") {
    if (args.length < 2) return { type: "error", text: "chown: missing operand" };
    const owner = args[0].split(":")[0] || user;
    const target = resolvePath(args[1], currentPath, user);
    if (!vfs.files[target]) return { type: "error", text: `chown: cannot access '${args[1]}': No such file or directory` };
    vfs.files[target] = { ...vfs.files[target], owner };
    ctx.vfsDirty = true;
    return null;
  }

  // Tree View (tree)
  if (cmd === "tree") {
    const target = args[0] ? resolvePath(args[0], currentPath, user) : currentPath;
    if (!vfs.dirs[target]) return { type: "error", text: `tree: '${args[0]}': No such file or directory` };
    let dirCount = 0;
    let fileCount = 0;
    const buildTree = (dir, indent = "") => {
      const items = (vfs.dirs[dir] || []).filter((n) => !n.startsWith("."));
      let out = "";
      items.forEach((item, i) => {
        const isLast = i === items.length - 1;
        const prefix = isLast ? "└── " : "├── ";
        const full = cleanPath(`${dir}/${item}`);
        if (vfs.dirs[full]) {
          dirCount++;
          out += `${indent}${prefix}${item}/\n`;
          out += buildTree(full, indent + (isLast ? "    " : "│   "));
        } else {
          fileCount++;
          out += `${indent}${prefix}${item}\n`;
        }
      });
      return out;
    };
    const body = buildTree(target);
    return { type: "output", text: `${target}\n${body}\n${dirCount} directories, ${fileCount} files`.trim() };
  }

  // Detailed File Metadata & Inode (stat)
  if (cmd === "stat") {
    if (!args[0]) return { type: "error", text: "stat: missing operand" };
    const filePath = resolveReadableFile(args[0]);
    const f = vfs.files[filePath];
    if (!f) {
      if (vfs.dirs[filePath]) {
        return {
          type: "output",
          text: `  File: ${args[0]}
  Size: 4096       Blocks: 8          IO Block: 4096   directory
Device: 0801h/2049d Inode: 1048576    Links: 2
Access: (0755/drwxr-xr-x)  Uid: ( 1000/investigator)   Gid: ( 1000/investigator)
Access: 2026-10-13 00:00:00.000000000 +0800
Modify: 2026-10-13 00:00:00.000000000 +0800
Change: 2026-10-13 00:00:00.000000000 +0800
 Birth: 2026-10-12 23:00:00.000000000 +0800`
        };
      }
      return { type: "error", text: `stat: cannot stat '${args[0]}': No such file or directory` };
    }
    return {
      type: "output",
      text: `  File: ${args[0]}
  Size: ${f.size.toString().padEnd(10)} Blocks: ${Math.ceil(f.size / 512)}          IO Block: 4096   regular file
Device: 0801h/2049d Inode: 2097152    Links: 1
Access: (0644/${f.perms})  Uid: ( 1000/${f.owner})   Gid: ( 1000/${f.owner})
Access: 2026-10-13 00:00:00.000000000 +0800
Modify: 2026-10-12 23:45:00.000000000 +0800
Change: 2026-10-12 23:45:00.000000000 +0800
 Birth: 2026-10-12 23:14:02.000000000 +0800`
    };
  }

  // Standalone File & Recursive Grep (grep)
  if (cmd === "grep") {
    if (!args[0]) return { type: "error", text: "Usage: grep [OPTION]... PATTERNS [FILE]..." };
    const { flags, positional } = parseCombinedFlags(args);
    const isCaseInsensitive = flags.has("i");
    const isLineNumber = flags.has("n");
    const isInvert = flags.has("v");
    const isCount = flags.has("c");
    const isRecursive = flags.has("r") || flags.has("R");
    const pattern = positional[0] || "";
    const rawTargets = positional.slice(1);

    if (rawTargets.length === 0 && !isRecursive) {
      return { type: "error", text: "grep: missing file operand" };
    }

    const targets = rawTargets.length > 0
      ? rawTargets.flatMap((t) => expandGlobArg(t, currentPath, vfs, user))
      : [currentPath];

    const filesToSearch = [];
    for (const t of targets) {
      const resolved = resolveReadableFile(t);
      if (vfs.files[resolved]) {
        filesToSearch.push({ label: t, path: resolved });
      } else if (vfs.dirs[resolved]) {
        if (!isRecursive) {
          return { type: "error", text: `grep: ${t}: Is a directory` };
        }
        Object.keys(vfs.files)
          .filter((p) => resolved === "/" || p.startsWith(resolved + "/"))
          .sort()
          .forEach((p) => filesToSearch.push({ label: p, path: p }));
      } else {
        return { type: "error", text: `grep: ${t}: No such file or directory` };
      }
    }

    const multi = filesToSearch.length > 1 || isRecursive;
    const results = [];
    for (const item of filesToSearch) {
      const content = vfs.files[item.path]?.content || "";
      const lines = content.split("\n");
      let fileHits = 0;
      lines.forEach((line, idx) => {
        let matches = isCaseInsensitive
          ? line.toLowerCase().includes(pattern.toLowerCase())
          : line.includes(pattern);
        if (isInvert) matches = !matches;
        if (matches) {
          fileHits++;
          if (!isCount) {
            const prefix = `${multi ? `${item.label}:` : ""}${isLineNumber ? `${idx + 1}:` : ""}`;
            results.push(`${prefix}${line}`);
          }
        }
      });
      if (isCount) {
        results.push(`${multi ? `${item.label}:` : ""}${fileHits}`);
      }
    }

    if (results.length === 0) {
      if (rawMode) return null;
      return {
        type: "info",
        text: `No exact matches for "${pattern}" in ${targets[0]}. Tip: add -i for case-insensitive search (e.g., grep -i "${pattern}" ${targets[0]}).`
      };
    }

    return { type: "output", text: results.join("\n") };
  }

  // File Diff (diff)
  if (cmd === "diff") {
    if (args.length < 2) return { type: "error", text: "diff: missing operand after '" + (args[0] || "") + "'" };
    const f1 = resolveReadableFile(args[0]);
    const f2 = resolveReadableFile(args[1]);
    if (!vfs.files[f1]) return { type: "error", text: `diff: ${args[0]}: No such file or directory` };
    if (!vfs.files[f2]) return { type: "error", text: `diff: ${args[1]}: No such file or directory` };
    if (vfs.files[f1].content === vfs.files[f2].content) return null;
    const l1 = vfs.files[f1].content.split("\n");
    const l2 = vfs.files[f2].content.split("\n");
    const diffLines = [`--- ${args[0]}`, `+++ ${args[1]}`];
    const maxLen = Math.max(l1.length, l2.length);
    for (let i = 0; i < maxLen; i++) {
      if (l1[i] !== l2[i]) {
        if (l1[i] !== undefined) diffLines.push(`- ${l1[i]}`);
        if (l2[i] !== undefined) diffLines.push(`+ ${l2[i]}`);
      }
    }
    return { type: "output", text: diffLines.join("\n") };
  }

  // 2. Cryptographic Integrity & Hashing
  if (cmd === "sha256sum" || cmd === "sha1sum" || cmd === "md5sum" || cmd === "b2sum") {
    const { flags, positional } = parseCombinedFlags(args);
    if (positional.length === 0) return { type: "error", text: `${cmd}: missing file operand` };

    // Support `sha256sum -c <checksum_file>`
    if (flags.has("c")) {
      const checkFile = resolveReadableFile(positional[0]);
      if (!vfs.files[checkFile]) return { type: "error", text: `${cmd}: ${positional[0]}: No such file or directory` };
      const baseDir = cleanPath(checkFile.substring(0, checkFile.lastIndexOf("/")) || "/");
      const out = [];
      let failedCount = 0;
      for (const line of vfs.files[checkFile].content.split("\n")) {
        const m = line.trim().match(/^([a-fA-F0-9]+)\s+\*?(.+)$/);
        if (!m) continue;
        const expectedHash = m[1].toLowerCase();
        const fname = m[2].trim();
        const fp = vfs.files[resolvePath(fname, currentPath, user)]
          ? resolvePath(fname, currentPath, user)
          : resolvePath(fname, baseDir, user);
        if (!vfs.files[fp]) {
          out.push(`${fname}: FAILED open or read`);
          failedCount++;
        } else {
          const actual = computeFileHash(fp, vfs.files[fp], cmd);
          if (actual === expectedHash) {
            out.push(`${fname}: OK`);
          } else {
            out.push(`${fname}: FAILED`);
            failedCount++;
          }
        }
      }
      if (failedCount > 0) out.push(`${cmd}: WARNING: ${failedCount} computed checksum did NOT match`);
      return { type: failedCount > 0 ? "error" : "output", text: out.join("\n") };
    }

    const linesOut = [];
    for (const argTarget of positional) {
      const target = resolveReadableFile(argTarget);
      if (!vfs.files[target]) {
        if (vfs.dirs[target]) return { type: "error", text: `${cmd}: ${argTarget}: Is a directory` };
        return { type: "error", text: `${cmd}: ${argTarget}: No such file or directory` };
      }
      const hash = computeFileHash(target, vfs.files[target], cmd);
      linesOut.push(rawMode ? `${hash}  ${argTarget}` : `${hash}  ${argTarget} [VERIFIED COURT HASH - EVIDENCE UNALTERED]`);
    }
    return {
      type: rawMode ? "output" : "success",
      text: linesOut.join("\n")
    };
  }

  if (cmd === "file") {
    if (!args[0]) return { type: "error", text: "file: missing operand" };
    const out = [];
    for (const arg of args.filter((a) => !a.startsWith("-"))) {
      const target = resolveReadableFile(arg);
      if (vfs.dirs[target]) {
        out.push(`${arg}: directory`);
      } else if (!vfs.files[target]) {
        out.push(`${arg}: cannot open \`${arg}' (No such file or directory)`);
      } else if (target.includes("memdump.raw")) {
        out.push(`${arg}: Windows 64-bit physical memory dump, 8388608 pages, Little-Endian`);
      } else if (target.includes("usb_image.dd")) {
        out.push(`${arg}: DOS/MBR boot sector; partition 1: ID=0x7, start-sector 2048, 62531584 sectors, NTFS`);
      } else if (target.includes(".pcap")) {
        out.push(`${arg}: tcpdump capture file (little-endian) - version 2.4 (Ethernet, capture length 262144)`);
      } else if (target.includes(".sqlite")) {
        out.push(`${arg}: SQLite 3.x database, last written using SQLite 3.39.2`);
      } else if (vfs.files[target].content.length === 0) {
        out.push(`${arg}: empty`);
      } else if (target.endsWith(".sh")) {
        out.push(`${arg}: Bourne-Again shell script, ASCII text executable`);
      } else if (target.endsWith(".sql") || target.endsWith(".log") || target.endsWith(".txt") || target.endsWith(".md") || target.endsWith(".conf") || target.endsWith(".sha256") || target.includes("/etc/")) {
        out.push(`${arg}: UTF-8 Unicode text`);
      } else {
        out.push(`${arg}: ASCII text`);
      }
    }
    return { type: "output", text: out.join("\n") };
  }

  if (cmd === "strings") {
    const targetArg = args.find((a) => !a.startsWith("-"));
    if (!targetArg) return { type: "error", text: "strings: missing file operand" };
    const target = resolveReadableFile(targetArg);
    if (!vfs.files[target]) return { type: "error", text: `strings: '${targetArg}': No such file` };
    if (target.includes("memdump.raw") || target.includes("usb_image.dd")) {
      return {
        type: "output",
        text: `MZ
This program cannot be run in DOS mode.
HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Services\\EventLog
password=AlphaCriminology2026!#
BitLocker-Key: 419201-582910-192837-991823
C2_SERVER=192.168.10.144:8443
WINRAR.EXE-A92B3C11.pf
API_SECRET=caraga_syndicate_token_99182
Shorea contorta specimen Nasipit batch #04`
      };
    }
    const content = vfs.files[target].content || "";
    const extracted = content.split("\n").filter((l) => /[ -~]{4,}/.test(l));
    return { type: "output", text: extracted.join("\n") };
  }

  if (cmd === "xxd" || cmd === "hexdump") {
    const targetArg = args.find((a) => !a.startsWith("-"));
    if (!targetArg) return { type: "error", text: `${cmd}: missing file operand` };
    const target = resolveReadableFile(targetArg);
    if (!vfs.files[target]) return { type: "error", text: `${cmd}: ${targetArg}: No such file or directory` };
    if (target.includes("memdump.raw") || target.includes("usb_image.dd")) {
      return {
        type: "output",
        text: `00000000: 4d5a 9000 0300 0000 0400 0000 ffff 0000  MZ..............
00000010: b800 0000 0000 0000 4000 0000 0000 0000  ........@.......
00000020: 0000 0000 0000 0000 0000 0000 0000 0000  ................
00000030: 0000 0000 0000 0000 0000 0000 f000 0000  ................
00000040: 0e1f ba0e 00b4 09cd 21b8 014c cd21 5468  ........!..L.!Th
00000050: 6973 2070 726f 6772 616d 2063 616e 6e6f  is program canno
00000060: 7420 6265 2072 756e 2069 6e20 444f 5320  t be run in DOS 
00000070: 6d6f 6465 2e0d 0d0a 2400 0000 0000 0000  mode....$.......`
      };
    }
    return { type: "output", text: formatHexDump(vfs.files[target].content || "", 512) };
  }

  if (cmd === "exiftool") {
    return {
      type: "output",
      text: `ExifTool Version Number         : 12.65
File Name                       : drone_telemetry.log
File Size                       : 580 bytes
Camera Model Name               : DJI Mavic 3 Enterprise (Hasselblad L2D-20c)
GPS Latitude                    : 8 deg 59' 2.76" N
GPS Longitude                   : 125 deg 20' 24.36" E
GPS Altitude                    : 85.4 m Above Sea Level
GPS Position                    : 8.9841 N, 125.3401 E (Mt. Mayapay Watershed)
Create Date                     : 2026:10:12 17:21:40 UTC`
    };
  }

  if (cmd === "binwalk") {
    return {
      type: "output",
      text: `DECIMAL       HEXADECIMAL     DESCRIPTION
--------------------------------------------------------------------------------
0             0x0             Microsoft executable, portable (PE)
512           0x200           Zip archive data, at least v2.0 to extract
1048576       0x100000        OpenPGP Secret Key - RSA 4096 bits
4194304       0x400000        SQLite 3.x database`
    };
  }

  // 3. Volatility Framework (Memory Forensics)
  if (cmd === "volatility" || cmd === "vol") {
    if (rawCmd.includes("windows.pslist") || rawCmd.includes("pslist")) {
      return {
        type: "output",
        text: `VOLATILITY 3 FRAMEWORK (Windows Memory Profile: x64_19041)
PID      PPID     ImageFileName        Offset(V)          Threads  Handles  CreateTime (UTC)
----------------------------------------------------------------------------------------------------
4        0        System               0xfa800102e040     142      0        2026-10-12 21:00:02
480      4        smss.exe             0xfa8001421040     3        32       2026-10-12 21:00:04
640      612      csrss.exe            0xfa8001650040     11       480      2026-10-12 21:00:06
720      612      wininit.exe          0xfa8001712040     4        82       2026-10-12 21:00:06
1024     720      services.exe         0xfa8001850040     9        280      2026-10-12 21:00:08
1420     720      lsass.exe            0xfa8001920040     8        940      2026-10-12 21:00:09
2810     1024     explorer.exe         0xfa8002140040     34       1280     2026-10-12 21:02:14
3200     2810     winword.exe          0xfa8002950040     18       412      2026-10-12 23:40:11
3824     3200     beacon.exe           0xfa8003180040     4        110      2026-10-12 23:42:01 <-- ANOMALOUS SPAWN

[SUSPICIOUS PROCESS DETECTED]:
PID 3824 (beacon.exe) spawned by winword.exe (PID 3200) via weaponized Office macro execution.`
      };
    }

    if (rawCmd.includes("windows.netscan") || rawCmd.includes("netscan")) {
      return {
        type: "output",
        text: `VOLATILITY 3 NETWORK SCANNER (Active Network Sockets)
Offset(P)          Proto    LocalAddr:Port         ForeignAddr:Port       State        PID    Owner
----------------------------------------------------------------------------------------------------
0xd12e40           TCPv4    192.168.10.45:49712    192.168.10.144:8443    ESTABLISHED  3824   beacon.exe
0xd15a20           TCPv4    0.0.0.0:135            0.0.0.0:0              LISTENING    1024   services.exe
0xd18f10           UDPv4    127.0.0.1:5353         *:*                                 1420   lsass.exe

[C2 TUNNEL IDENTIFIED]:
PID 3824 (beacon.exe) has active outbound TLS connection to 192.168.10.144 on port 8443!`
      };
    }

    if (rawCmd.includes("windows.malfind") || rawCmd.includes("malfind")) {
      return {
        type: "output",
        text: `VOLATILITY 3 MALFIND (Injected Executable Memory Pages)
Process: beacon.exe Pid: 3824 Address: 0x00d10000 Vad Tag: VadS Permissions: PAGE_EXECUTE_READWRITE
0x00d10000  4d 5a 90 00 03 00 00 00 04 00 00 00 ff ff 00 00  MZ..............
0x00d10010  b8 00 00 00 00 00 00 00 40 00 00 00 00 00 00 00  ........@.......
Disassembly:
0x00d10040  55                      PUSH RBP
0x00d10041  48 89 E5                MOV RBP, RSP
0x00d10044  48 83 EC 20             SUB RSP, 0x20
0x00d10048  E8 00 00 00 00          CALL 0x00d1004D`
      };
    }

    if (rawCmd.includes("windows.cmdline") || rawCmd.includes("cmdline")) {
      return {
        type: "output",
        text: `VOLATILITY 3 CMDLINE PARSER:
PID 4: System
PID 3200: "C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE" /n "E:\\CONFIDENTIAL_INVESTIGATION_DOSSIER.docm"
PID 3824: "C:\\Users\\Victim\\AppData\\Local\\Temp\\beacon.exe" -s 192.168.10.144 -p 8443 -k caraga2026`
      };
    }

    if (rawCmd.includes("windows.hashdump") || rawCmd.includes("hashdump")) {
      return {
        type: "output",
        text: `VOLATILITY 3 SAM HASH EXTRACTION:
Administrator:500:aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0:::
Guest:501:aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0:::
investigator:1001:aad3b435b51404eeaad3b435b51404ee:8846f7eaee8fb117ad06bdd830b7586c:::`
      };
    }

    return {
      type: "output",
      text: `Volatility 3 usage:
  volatility -f <memdump.raw> windows.pslist
  volatility -f <memdump.raw> windows.netscan
  volatility -f <memdump.raw> windows.malfind
  volatility -f <memdump.raw> windows.cmdline
  volatility -f <memdump.raw> windows.hashdump`
    };
  }

  // 4. Network Forensics (tshark, tcpdump, nmap)
  if (cmd === "pcap-info") {
    return {
      type: "output",
      text: `PCAP HEADER ANALYSIS: suspect_traffic.pcap
--------------------------------------------------------------------------------
Capture Format:         Wireshark / Libpcap (Little-Endian)
Total Packets Captured: 1,428 frames
Capture Window:         2026-10-12 22:04:12 UTC - 2026-10-12 22:09:44 UTC
Protocols Present:      Ethernet II, IPv4, TCP (88%), HTTP (12%), DNS (2%)
Source IP:              192.168.1.105 (Victim Terminal)
Destination IP:         192.168.1.1 (Gateway) -> 172.67.142.12 (Spoofed Portal)`
    };
  }

  if (cmd === "tshark" || cmd === "tcpdump") {
    if (rawCmd.includes("POST") || rawCmd.includes("follow") || rawCmd.includes("http")) {
      return {
        type: "output",
        text: `================================================================================
RECONSTRUCTED TCP STREAM #2 (UNENCRYPTED HTTP POST TRANSMISSION)
===============================================================================
POST /auth/login HTTP/1.1
Host: secure-urios-edu-ph.serveo.net
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
Content-Type: application/x-www-form-urlencoded
Content-Length: 58

username=admin&password=AlphaCriminology2026!&client_token=9281

HTTP/1.1 302 Found
Location: /portal/dashboard.php?session=compromised`
      };
    }
    return {
      type: "output",
      text: `tshark frame capture sample:
1   0.000000 192.168.1.105 -> 1.1.1.1      DNS Standard query 0x12a4 A secure-urios-edu-ph.serveo.net
2   0.021040 1.1.1.1       -> 192.168.1.105 DNS Standard query response 0x12a4 A 172.67.142.12
3   0.034010 192.168.1.105 -> 172.67.142.12 TCP 49821 -> 80 [SYN] Seq=0
4   0.052020 172.67.142.12 -> 192.168.1.105 TCP 80 -> 49821 [SYN, ACK] Seq=0 Ack=1
5   0.052100 192.168.1.105 -> 172.67.142.12 HTTP POST /auth/login HTTP/1.1 (application/x-www-form-urlencoded)
6   0.089410 172.67.142.12 -> 192.168.1.105 HTTP/1.1 302 Found (text/html)`
    };
  }

  if (cmd === "nmap") {
    const target = args[args.length - 1] || "192.168.10.144";
    return {
      type: "output",
      text: `Starting Nmap 7.94 ( https://nmap.org ) at 2026-10-13 00:00 UTC
Nmap scan report for ${target}
Host is up (0.0012s latency).
PORT     STATE SERVICE VERSION
22/tcp   open  ssh     OpenSSH 8.9p1 Ubuntu
80/tcp   open  http    nginx 1.18.0 (Phishing Portal)
8443/tcp open  ssl/c2  Cobalt Strike Malleable C2 Beacon Listener
MAC Address: 08:00:27:1A:BC:44 (Oracle VirtualBox NIC)`
    };
  }

  if (cmd === "ping") {
    const target = args[0] || "192.168.10.144";
    return {
      type: "output",
      text: `PING ${target} (${target}) 56(84) bytes of data.
64 bytes from ${target}: icmp_seq=1 ttl=64 time=0.412 ms
64 bytes from ${target}: icmp_seq=2 ttl=64 time=0.380 ms
64 bytes from ${target}: icmp_seq=3 ttl=64 time=0.395 ms
--- ${target} ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2004ms`
    };
  }

  // GNU Wget File Downloader (wget)
  if (cmd === "wget") {
    if (!args[0]) {
      return {
        type: "error",
        text: `wget: missing URL\nUsage: wget [OPTION]... [URL]...\n\nTry 'wget --help' for more options.`
      };
    }
    const url = args.find(a => !a.startsWith("-")) || "http://repo.urios.edu.ph/forensics/tool.py";
    let filename = url.split("/").pop() || "downloaded_file";
    if (filename.includes("?")) filename = filename.split("?")[0];
    if (!filename || filename === "" || filename === "http:" || filename === "https:") {
      filename = "index.html";
    }
    const customOutIdx = args.indexOf("-O");
    if (customOutIdx !== -1 && args[customOutIdx + 1]) {
      filename = args[customOutIdx + 1];
    }

    const targetPath = resolvePath(filename, currentPath);
    const parent = cleanPath(targetPath.substring(0, targetPath.lastIndexOf("/")) || "/");
    const name = targetPath.split("/").pop();
    const host = url.replace(/^https?:\/\//, "").split("/")[0] || "cyberlearn.urios.edu.ph";
    const ip = "172.67.142.12";
    const dateStr = new Date().toISOString().replace("T", " ").substring(0, 19);
    const simulatedSize = Math.floor(1024 + Math.random() * 8192);

    let sampleContent = `#!/bin/bash\n# Downloaded via GNU Wget from ${url} on ${dateStr}\n# FSUU CCJE Forensic Sandbox Tool\necho "Loaded ${name} successfully."\n`;
    if (name.endsWith(".txt") || name.endsWith(".log")) {
      sampleContent = `[FORENSIC EVIDENCE DUMP - DOWNLOADED VIA WGET]\nSource: ${url}\nTimestamp: ${dateStr} UTC\nIntegrity: SHA-256 Bitstream Authenticated\nPayload: Sample forensic trace and IOC artifacts.\n`;
    } else if (name.endsWith(".json")) {
      sampleContent = JSON.stringify({ source: url, downloaded_at: dateStr, status: "verified", integrity_hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" }, null, 2);
    } else if (name.endsWith(".sql")) {
      sampleContent = `-- SQL Dump downloaded from ${url}\nCREATE TABLE IF NOT EXISTS forensic_audit (id SERIAL PRIMARY KEY, note TEXT);\nINSERT INTO forensic_audit (note) VALUES ('Seized via Wget at ${dateStr}');\n`;
    }

    if (setVfs) {
      setVfs(prev => {
        const newDirs = { ...prev.dirs };
        if (!newDirs[parent]) newDirs[parent] = [];
        if (!newDirs[parent].includes(name)) newDirs[parent] = [...newDirs[parent], name];
        return {
          ...prev,
          dirs: newDirs,
          files: {
            ...prev.files,
            [targetPath]: {
              size: simulatedSize,
              perms: "-rw-r--r--",
              owner: "investigator",
              description: `Asset retrieved via wget from ${url}`,
              content: sampleContent
            }
          }
        };
      });
    }

    return {
      type: "output",
      text: `--${dateStr}--  ${url}
Resolving ${host} (${host})... ${ip}
Connecting to ${host} (${host})|${ip}|:80... connected.
HTTP request sent, awaiting response... 200 OK
Length: ${simulatedSize} (${(simulatedSize / 1024).toFixed(1)}K) [application/octet-stream]
Saving to: ‘${name}’

${name.padEnd(20, " ")} 100%[===================>]   ${(simulatedSize / 1024).toFixed(1)}K  --.-KB/s    in 0.03s

${dateStr} (14.2 MB/s) - ‘${name}’ saved [${simulatedSize}/${simulatedSize}]`
    };
  }

  // Enhanced cURL Client (curl)
  if (cmd === "curl") {
    if (!args[0]) {
      return {
        type: "error",
        text: "curl: try 'curl --help' for more information"
      };
    }
    const isHead = args.includes("-I") || args.includes("--head");
    const isSave = args.includes("-O") || args.includes("-o");
    const url = args.find(a => !a.startsWith("-")) || "http://192.168.10.144";
    const dateStr = new Date().toUTCString();

    if (isSave) {
      let filename = "curl_output.txt";
      const oIdx = args.indexOf("-o");
      if (oIdx !== -1 && args[oIdx + 1]) {
        filename = args[oIdx + 1];
      } else {
        filename = url.split("/").pop() || "index.html";
      }
      const targetPath = resolvePath(filename, currentPath);
      const parent = cleanPath(targetPath.substring(0, targetPath.lastIndexOf("/")) || "/");
      const name = targetPath.split("/").pop();

      if (setVfs) {
        setVfs(prev => {
          const newDirs = { ...prev.dirs };
          if (!newDirs[parent]) newDirs[parent] = [];
          if (!newDirs[parent].includes(name)) newDirs[parent] = [...newDirs[parent], name];
          return {
            ...prev,
            dirs: newDirs,
            files: {
              ...prev.files,
              [targetPath]: {
                size: 2048,
                perms: "-rw-r--r--",
                owner: "investigator",
                description: `Asset saved via curl from ${url}`,
                content: `<!DOCTYPE html>\n<html>\n<head><title>FSUU Forensic Target</title></head>\n<body>\n<h1>Endpoint response from ${url}</h1>\n<p>Timestamp: ${dateStr}</p>\n</body>\n</html>`
              }
            }
          };
        });
      }
      return {
        type: "output",
        text: `  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100  2048  100  2048    0     0   102k      0 --:--:-- --:--:-- --:--:--  105k
[+] Saved to ${name}`
      };
    }

    if (isHead) {
      return {
        type: "output",
        text: `HTTP/1.1 200 OK
Server: nginx/1.18.0 (Ubuntu)
Date: ${dateStr}
Content-Type: text/html; charset=UTF-8
Content-Length: 2048
Connection: keep-alive
X-Forensic-Advisory: PNP-ACG Cyber Threat Advisory 2026-08
Set-Cookie: SESSIONID=s%3AqW91kL9m8.Z28vL; Path=/; HttpOnly`
      };
    }

    return {
      type: "output",
      text: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Target Service Endpoint</title>
</head>
<body>
  <h2>Urios CCJE Forensic Investigation Sandbox</h2>
  <div class="banner">Target: ${url}</div>
  <p>Status: Active Listener on Port 80 (HTTP 200 OK)</p>
  <!-- Comment: Flag candidate or forensic artifact -->
</body>
</html>`
    };
  }

  // Address Resolution Protocol (arp)
  if (cmd === "arp") {
    return {
      type: "output",
      text: `Address                  HWtype  HWaddress           Flags Mask            Iface
192.168.10.1             ether   52:54:00:12:34:56   C                     eth0
192.168.10.144           ether   00:0c:29:8a:4f:b1   C                     eth0
192.168.10.254           ether   00:50:56:c0:00:08   C                     eth0`
    };
  }

  // Route Tracer (traceroute, tracert)
  if (cmd === "traceroute" || cmd === "tracert") {
    const host = args[0] || "172.67.142.12";
    return {
      type: "output",
      text: `traceroute to ${host} (172.67.142.12), 30 hops max, 60 byte packets
 1  _gateway (192.168.10.1)  0.412 ms  0.380 ms  0.362 ms
 2  10.200.14.1 (10.200.14.1)  1.284 ms  1.250 ms  1.218 ms (PLDT Butuan POP)
 3  122.54.12.18 (122.54.12.18)  12.420 ms  12.380 ms  12.350 ms (Caraga Fiber Backbone)
 4  172.67.142.12 (172.67.142.12)  18.910 ms  18.840 ms  18.790 ms (Target Cloudflare Edge)`
    };
  }

  // Domain Whois (whois)
  if (cmd === "whois") {
    const domain = args[0] || "urios.edu.ph";
    return {
      type: "output",
      text: `Domain Name: ${domain.toUpperCase()}
Registrar: dotPH Domains Inc.
Domain Status: clientTransferProhibited
Registry Domain ID: DOTPH-REG-2026-UR10S
Registrant Organization: Father Saturnino Urios University
Registrant Province: Agusan del Norte, Caraga Region XIII
Registrant Country: PH
Name Server: NS1.URIOS.EDU.PH
Name Server: NS2.URIOS.EDU.PH
DNSSEC: unsigned`
    };
  }

  // Netcat Swiss Army Knife (nc, netcat)
  if (cmd === "nc" || cmd === "netcat") {
    const target = args[0] || "192.168.10.144";
    const port = args[1] || "80";
    return {
      type: "output",
      text: `(UNKNOWN) [${target}] ${port} (?) open\nSSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6\nProtocol mismatch.`
    };
  }

  // 5. Windows Artifact & Registry Forensics
  if (cmd === "reg-query" || cmd === "reg") {
    return {
      type: "output",
      text: `HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Enum\\USBSTOR
--------------------------------------------------------------------------------
Key: Disk&Ven_SanDisk&Prod_Ultra_USB_3.0&Rev_1.00
  Subkey (Hardware Serial Number): 4C530001230415112041
  DeviceDesc:       @disk.inf,%disk_devdesc%;Disk drive
  FriendlyName:     SanDisk Ultra USB 3.0 Device
  ContainerID:      {4a83910c-5128-48f1-9128-892182019283}
  FirstInstallDate: 2026-10-12 23:14:02 UTC
  LastArrivalDate:  2026-10-12 23:14:05 UTC

MountedDevices Correlation:
  Drive Letter:     E:\\ (Volume GUID: {a1b2c3d4-e5f6-7890-1234-56789abcdef0})
  Volume Label:     PERSONAL_DRIVE

[INVESTIGATIVE FINDING]:
Removable flash drive (Serial: 4C530001230415112041) was physically connected at 23:14:02 UTC.`
    };
  }

  if (cmd === "prefetch-dump" || rawCmd.includes("WINRAR.EXE")) {
    return {
      type: "output",
      text: `WINDOWS PREFETCH PARSER (SCCA Format)
File: C:\\Windows\\Prefetch\\WINRAR.EXE-A92B3C11.pf
--------------------------------------------------------------------------------
Header Signature:      SCCA (Windows 10/11)
Executable:            WINRAR.EXE
Run Count:             14
First Run Time:        2026-09-15 08:30:12 UTC
Last Run Timestamp:    2026-10-12 23:16:45 UTC
Previous Run Times:    2026-10-12 23:14:50 UTC, 2026-10-11 14:10:00 UTC
Execution Path:        \\DEVICE\\HARDDISKVOLUME3\\PROGRAM FILES\\WINRAR\\WINRAR.EXE

Referenced Files:
  [1] \\DEVICE\\HARDDISKVOLUME3\\USERS\\SUSPECT\\DOCUMENTS\\PATENT_DOSSIERS_2026\\
  [2] \\DEVICE\\HARDDISKVOLUME4\\TARGET_EXPORT\\dossier_archive.rar -> MOUNTED ON DRIVE E:\\`
    };
  }

  if (cmd === "mft-compare") {
    return {
      type: "output",
      text: `NTFS $MFT ATTRIBUTE CONTRAST (Anti-Forensics Timestomp Audit)
Target File: E:\\dossier_archive.rar
--------------------------------------------------------------------------------
Attribute                      Created (UTC)         Modified (UTC)        MFT Altered (UTC)
$STANDARD_INFORMATION (SIA):   2019-01-15 10:00:00   2019-01-15 10:00:00   2026-10-12 23:20:15
$FILE_NAME (FNA):              2026-10-12 23:19:30   2026-10-12 23:19:30   2026-10-12 23:19:30

ANALYSIS FINDING:
DIVERGENCE DETECTED. $STANDARD_INFORMATION was deliberately backdated to 2019 using timestomping,
while immutable $FILE_NAME retains true creation timestamp of 2026-10-12 23:19:30 UTC.`
    };
  }

  if (cmd === "mft-dump") {
    return {
      type: "output",
      text: `NTFS $MFT RECORD PARSER:
Record #14021:
  Filename: dossier_archive.rar
  Parent Directory: #14018 (\\TARGET_EXPORT\\)
  Flags: In-Use | Archive
  Data Streams: $DATA (Non-resident, 4,210,480 bytes, 1,028 clusters allocated)`
    };
  }

  if (cmd === "evtx-dump") {
    return {
      type: "output",
      text: `WINDOWS SECURITY EVENT LOG PARSER:
Event ID 4624 (Successful Logon):
  TargetUserName: suspect | LogonType: 2 (Interactive) | Time: 2026-10-12 21:05:00 UTC
Event ID 7045 (New Service Installed):
  ServiceName: CobaltBeacon | ImagePath: C:\\Windows\\Temp\\beacon.exe | Time: 2026-10-12 23:42:01 UTC`
    };
  }

  // 6. Green Forensics & Environmental Law Utilities
  if (cmd === "parse-sawdust") {
    return {
      type: "output",
      text: `GREEN FORENSICS BOTANY REPORT (Stereomicroscopic Morphology)
Specimen: Nasipit Seaport Carton Batch #04 Sawdust Residue
--------------------------------------------------------------------------------
Anatomical Features:
  - Vessel Elements: Solitary & radial multiples of 2-3 pores (Pore diameter: 220 µm)
  - Axial Resin Canals: Concentric tangential bands observed
  - Ray Geometry: Multiseriate rays (3-5 cells wide), Heterocellular

BOTANICAL ATTRIBUTION:
  Scientific Name:   Shorea contorta (White Lauan)
  Family:            Dipterocarpaceae (Native Philippine Hardwood)
  Conservation Code: CRITICALLY ENDANGERED (IUCN Red List / Philippine Red List)
  Harvest Ban:       PD 705 Section 68 & Executive Order 23 (Total Logging Ban)`
    };
  }

  if (cmd === "drone-gps") {
    return {
      type: "output",
      text: `DRONE FLIGHT LOG RECORDER (DJI Mavic 3 Enterprise Triage)
Waypoint #1:  Lat 8.9812° N, Lon 125.3380° E | Alt: 120m | Time: 2026-10-12 17:15:02
Waypoint #2:  Lat 8.9842° N, Lon 125.3401° E | Alt:  85m | Time: 2026-10-12 17:21:40 <-- HOVER (LOGGING SITE)
Waypoint #3:  Lat 8.9860° N, Lon 125.3425° E | Alt: 140m | Time: 2026-10-12 17:35:10
GIS Location: Mount Mayapay Watershed Reserve, Butuan City boundary (PD 705 Protected Area)`
    };
  }

  if (cmd === "statute-check" || cmd === "denr-lookup") {
    return {
      type: "output",
      text: `PHILIPPINE ENVIRONMENTAL LAW COMPLIANCE CHECK:
Species: Shorea contorta (White Lauan)
Status:  CRITICALLY ENDANGERED (DENR Administrative Order DAO 2017-11)
Statute: Presidential Decree No. 705 (Revised Forestry Code of the Philippines) Section 68
Violation: Cutting, gathering and/or collecting timber or other forest products without license.
Penalty: Penalized under Articles 309 and 310 of the Revised Penal Code (Qualified Theft).`
    };
  }

  // 7. Statutory & Legal Queries
  if (cmd === "statute") {
    const law = (args[0] || "").toLowerCase();
    if (law.includes("10175") || law.includes("cyber")) {
      return {
        type: "output",
        text: `REPUBLIC ACT NO. 10175 (Cybercrime Prevention Act of 2012):
Section 4(a)(1): Illegal Access - Accessing a computer system without right.
Section 4(a)(2): Illegal Interception - Interception by technical means of non-public transmissions.
Section 4(a)(3): Data Interference - Intentional alteration, damaging, deletion or deterioration.
Section 4(a)(4): System Interference - Intentional hindering of computer systems (e.g. ransomware).
Section 15: Search, Seizure and Examination of Computer Data under Warrant (WSCD / WDCD).`
      };
    }
    if (law.includes("10173") || law.includes("privacy")) {
      return {
        type: "output",
        text: `REPUBLIC ACT NO. 10173 (Data Privacy Act of 2012):
Section 20: Security of Personal Information (Integrity & confidentiality obligations).
Section 21: Principle of Accountability.
Section 25: Unauthorized Processing of Personal Information and Sensitive Personal Information.`
      };
    }
    if (law.includes("705") || law.includes("forest")) {
      return {
        type: "output",
        text: `PRESIDENTIAL DECREE NO. 705 (Revised Forestry Code):
Section 68: Cutting, Gathering and/or Collecting Timber without Authority.
Confiscation of timber contraband, conveying machinery, and tools utilized in forest reserves.`
      };
    }
    return {
      type: "output",
      text: `Available statutes:
  statute ra10175    (Cybercrime Prevention Act)
  statute ra10173    (Data Privacy Act)
  statute pd705      (Revised Forestry Code)
  statute ra9147     (Wildlife Resources Conservation and Protection Act)`
    };
  }

  if (cmd === "warrant-check") {
    return {
      type: "output",
      text: `SUPREME COURT RULE ON CYBERCRIME WARRANTS (A.M. No. 17-11-03-SC):
Warrant Type: WSCD (Warrant to Search, Seize and Examine Computer Data)
Issuing Court: Regional Trial Court (Cybercrime Special Court - Butuan City)
Chain of Custody Rule: Requires hash generation (SHA-256) immediately upon seizure.`
    };
  }

  if (cmd === "npc-check") {
    const target = args[0] || "/evidence/sensitive_pii_dump.sql";
    return {
      type: "success",
      text: `NATIONAL PRIVACY COMMISSION (NPC) BREACH TRIAGE — RA 10173 (NPC Circular 16-03):
Target Exhibit:        ${target}
Sensitive PII Found:   SSS Numbers, TIN, Medical Diagnoses (14,820 data subjects)
Notification Window:   MANDATORY WITHIN 72 HOURS of knowledge/reasonable belief
Required Recipients:   [1] National Privacy Commission (NPC)  [2] Affected Data Subjects
Recommended Action:    Preserve hash, isolate compromised DB, file NPC DBNAMS report.`
    };
  }

  if (cmd === "chain-of-custody") {
    return {
      type: "success",
      text: `EVIDENCE CHAIN OF CUSTODY VERIFICATION:
- Primary Bag Seal: #PH-89102 [VERIFIED INTACT]
- Image SHA-256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069 [MATCH]
- Acquired Under: ISO/IEC 27037 Standard Practice for Digital Evidence Handling`
    };
  }

  // 8. Kali Linux Offensive & Defensive Tool Suite
  if (cmd === "kali" || cmd === "dragon") {
    return {
      type: "output",
      text: `
..............
            ..,;:cccccccccc:;..
        .,cccccccccccccccccccccc:..
      .:cccccccccccccccccccccccccccc:.
    .;ccccccccccccc;.:cccccccccccccccc;.
   .:ccccccccccccc;   .ccccccccccccccccc:   KALI LINUX 2026.1 (ROLLING)
  .:ccccccccccccc;     .ccccccccccccccccc:. FSUU Criminal Justice Education
  .cccccccccccccc;     .cccccccccccccccccc. FSUU Cybercrime & DFIR Lab
  .cccccccccccccc;     .cccccccccccccccccc.
  .cccccccccccccc;     .cccccccccccccccccc. "The Quieter You Become,
   :ccccccccccccc;     .ccccccccccccccccc:   The More You Are Able To Hear"
    ;cccccccccccc;     .cccccccccccccccc;
     :cccccccccccc:.   .cccccccccccccccc:   Type 'help' to view all Kali tools.
      .ccccccccccccc:;.:cccccccccccccccc.
        .:cccccccccccccccccccccccccccc:.
          ..,;:cccccccccccccccccccc:;..`
    };
  }

  if (cmd === "neofetch") {
    return {
      type: "output",
      text: `       ..............                  ${user}@${ctx.host}
            ..,;:cccccccccc:;..        --------------------
        .,cccccccccccccccccccccc:..    OS: Kali GNU/Linux Rolling x86_64
      .:cccccccccccccccccccccccccccc:. Host: FSUU Forensic Cyber Lab
    .;ccccccccccccc;.:cccccccccccccccc;.Kernel: 6.8.0-kali1-amd64
   .:ccccccccccccc;   .ccccccccccccccccc:Uptime: 2 hours, 48 mins
  .:ccccccccccccc;     .ccccccccccccccccc:.Packages: 2,914 (dpkg)
  .cccccccccccccc;     .cccccccccccccccccc.Shell: zsh 5.9
  .cccccccccccccc;     .cccccccccccccccccc.Resolution: 1920x1080
  .cccccccccccccc;     .cccccccccccccccccc.DE: XFCE 4.18 (OffSec Edition)
   :ccccccccccccc;     .ccccccccccccccccc:WM: Xfwm4
    ;cccccccccccc;     .cccccccccccccccc; Theme: Kali-Dark [GTK2/3]
     :cccccccccccc:.   .cccccccccccccccc: Icons: Flat-Remix-Blue-Dark
      .ccccccccccccc:;.:cccccccccccccccc. Terminal: qterminal / zsh
        .:cccccccccccccccccccccccccccc:. CPU: AMD EPYC 7763 64-Core (8) @ 2.45GHz
          ..,;:cccccccccccccccccccc:;.. GPU: VMware SVGA II Adapter
                                       Memory: 3840MiB / 16384MiB (DDR4)`
    };
  }

  if (cmd === "msfconsole" || cmd === "msf" || cmd === "metasploit") {
    return {
      type: "output",
      text: `
  + -- --=[ Metasploit Framework 6.4.12-dev (Kali Linux)               ]=-- +
  + -- --=[ 2,410 exploits - 1,248 auxiliary - 428 post               ]=-- +
  + -- --=[ 1,465 payloads - 46 encoders - 13 nops                    ]=-- +
  + -- --=[ Free Software Foundation • Rapid7 LLC                      ]=-- +

       =[ metamodule  : forensic-triage/criminology-cdi409            ]
       =[ target      : 192.168.10.144 (Caraga Syndicate C2 Server)   ]
       =[ status      : Active forensic triage listener ready         ]

msf6 > [*] Loaded forensic correlation rules under RA 10175 Sec. 4(a)(1)
msf6 > type 'help' or examine artifacts in Thunar / Autopsy.`
    };
  }

  if (cmd === "john" || cmd === "johntheripper") {
    const target = args[args.length - 1] || "hash.txt";
    return {
      type: "output",
      text: `Loaded 1 password hash (sha512crypt, crypt(3) $6$ [SHA512 256/256 AVX2 4x])
Cost 1 (iteration count) is 5000 for all loaded hashes
Will run 8 OpenMP threads
Press 'q' or Ctrl-C to abort, almost any other key for status
AlphaCriminology2026!# (investigator)     
1g 0:00:00:00 DONE (2026-10-13 00:00) 14.28g/s 2410p/s 2410c/s 2410C/s Alpha2026..AlphaCriminology2026!#
Use the "--show" option to display all of the cracked passwords reliably
Session completed.`
    };
  }

  if (cmd === "hashcat") {
    return {
      type: "output",
      text: `hashcat (v6.2.6) starting in benchmark / forensic cracking mode...

OpenCL API (OpenCL 3.0 PoCL 3.0+git) - Platform #1 [The pocl project]
================================================================================
* Device #1: pthread-AMD EPYC 7763, 4096/16384 MB (1024 MB allocatable), 8MCU

Hash.Mode........: 1000 (NTLM)
Speed.#1.........:  1,428.4 MH/s (34.12ms) @ Accel:1024 Loops:1024 Thr:1 Vec:8
Status...........: Cracked
Hash.Target......: 31d6cfe0d16ae931b73c59d7e0c089c0
Hash.Cracked.....: AlphaCriminology2026!#
Recovered........: 1/1 (100.00%) Digests`
    };
  }

  if (cmd === "aircrack-ng") {
    return {
      type: "output",
      text: `Aircrack-ng 1.7 (WPA/WPA2 Handshake Cracker - Kali Linux)

                               [00:00:04] 1420/2840 keys tested (352.1 k/s)

                               Time left: 0 seconds              50.00%

                         KEY FOUND! [ cybersec2026 ]

      Master Key     : B4 A1 90 28 17 CD 98 12 EF 44 91 82 73 64 55 10
      Transient Key  : 7F 83 B1 65 7F F1 FC 53 B9 2D C1 81 48 A1 D6 5D
      EAPOL HMAC     : 24 10 98 12 EF 77 12 34 AC BD 12 99 81 23 45 67`
    };
  }

  if (cmd === "sqlmap") {
    return {
      type: "output",
      text: `        ___
       __H__
 ___ ___[.]_____ ___ ___  {1.7.11#stable}
|_ -| . ["]     | .'| . |
|___|_  ["]_|_|_|__,|  _|
      |_|V...       |_|   https://sqlmap.org

[*] starting @ 00:00:01 /2026-10-13/
[INFO] testing connection to the target URL
[INFO] checking if the target is protected by some WAF/IPS
[INFO] testing if the parameter 'id' is dynamic
[INFO] confirming that parameter 'id' is dynamic
[+] Parameter 'id' is vulnerable!
Type: boolean-based blind
Title: AND boolean-based blind - WHERE or HAVING clause
Payload: id=1 AND 8912=8912
[INFO] back-end DBMS: SQLite 3.x
[INFO] fetching tables for database: 'confidential_db'
[+] Database: main
Table: contacts (4 entries)
Table: c2_transactions (12 entries)`
    };
  }

  if (cmd === "hydra") {
    return {
      type: "output",
      text: `Hydra v9.5 (c) 2026 by van Hauser / THC & David Maciejak - Please do not use in military or secret service organizations!
Hydra (https://github.com/vanhauser-thc/thc-hydra) starting at 2026-10-13 00:00:01
[DATA] max 16 tasks per 1 server, overall 16 tasks, 14 login tries (l:1/p:14), ~1 try per task
[DATA] attacking ssh://192.168.10.144:22/
[22][ssh] host: 192.168.10.144   login: investigator   password: AlphaCriminology2026!#
1 of 1 target successfully completed, 1 valid password found`
    };
  }

  if (cmd === "nikto") {
    return {
      type: "output",
      text: `- Nikto v2.5.0
---------------------------------------------------------------------------
+ Target IP:          192.168.10.144
+ Target Hostname:    c2-beacon.phishing.lab
+ Target Port:        80
---------------------------------------------------------------------------
+ Server: nginx/1.18.0 (Ubuntu)
+ /auth/login.php: HTTP POST form transmits credentials in cleartext.
+ /portal/admin: Default administrative interface exposed without MFA.
+ OSVDB-3092: /etc/shadow or confidential backups discovered in /.git/ directory.
+ 7524 requests: 0 error(s) and 3 item(s) reported on remote host`
    };
  }

  if (cmd === "ipconfig") {
    const showAll = args.some((a) => a.toLowerCase() === "/all" || a.toLowerCase() === "-a");
    if (showAll) {
      return {
        type: "output",
        text: `IP Configuration

   Host Name . . . . . . . . . . . . : ${ctx.host}
   Primary Dns Suffix  . . . . . . . : fsuu.local
   Node Type . . . . . . . . . . . . : Hybrid
   IP Routing Enabled. . . . . . . . : No

Ethernet adapter eth0:

   Connection-specific DNS Suffix  . : fsuu.local
   Description . . . . . . . . . . . : Intel(R) PRO/1000 MT Desktop Adapter
   Physical Address. . . . . . . . . : 08-00-27-1A-BC-44
   DHCP Enabled. . . . . . . . . . . : Yes
   Link-local IPv6 Address . . . . . : fe80::a00:27ff:fe1a:bc44%2
   IPv4 Address. . . . . . . . . . . : 192.168.10.45(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.10.1
   DNS Servers . . . . . . . . . . . : 1.1.1.1
                                       8.8.8.8`
      };
    }
    return {
      type: "output",
      text: `IP Configuration

Ethernet adapter eth0:

   Connection-specific DNS Suffix  . : fsuu.local
   Link-local IPv6 Address . . . . . : fe80::a00:27ff:fe1a:bc44%2
   IPv4 Address. . . . . . . . . . . : 192.168.10.45
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.10.1`
    };
  }

  if (cmd === "ip") {
    const sub = (args[0] || "a").toLowerCase();
    if (sub === "r" || sub === "route") {
      return {
        type: "output",
        text: `default via 192.168.10.1 dev eth0 proto dhcp src 192.168.10.45 metric 100
192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.45 metric 100`
      };
    }
    if (sub === "n" || sub === "neigh" || sub === "neighbor") {
      return {
        type: "output",
        text: `192.168.10.1 dev eth0 lladdr 52:54:00:12:34:56 REACHABLE
192.168.10.144 dev eth0 lladdr 00:0c:29:8a:4f:b1 STALE
192.168.10.254 dev eth0 lladdr 00:50:56:c0:00:08 REACHABLE`
      };
    }
    return {
      type: "output",
      text: `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
    inet6 ::1/128 scope host
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000
    link/ether 08:00:27:1a:bc:44 brd ff:ff:ff:ff:ff:ff
    inet 192.168.10.45/24 brd 192.168.10.255 scope global dynamic eth0
    inet6 fe80::a00:27ff:fe1a:bc44/64 scope link
3: wlan0mon: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP group default qlen 1000
    link/ieee802.11/radiotap 00:c0:ca:98:12:34 brd ff:ff:ff:ff:ff:ff`
    };
  }

  if (cmd === "route") {
    return {
      type: "output",
      text: `Kernel IP routing table
Destination     Gateway         Genmask         Flags Metric Ref    Use Iface
0.0.0.0         192.168.10.1    0.0.0.0         UG    100    0        0 eth0
192.168.10.0    0.0.0.0         255.255.255.0   U     100    0        0 eth0`
    };
  }

  if (cmd === "host") {
    const target = args.find((a) => !a.startsWith("-")) || "urios.edu.ph";
    return {
      type: "output",
      text: `${target} has address 172.67.142.12
${target} mail is handled by 10 mx1.${target}.`
    };
  }

  if (cmd === "ufw") {
    return {
      type: "output",
      text: `Status: active

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW       192.168.10.0/24
80/tcp                     DENY        Anywhere
8443/tcp                   DENY OUT    Anywhere`
    };
  }

  if (cmd === "iptables") {
    return {
      type: "output",
      text: `Chain INPUT (policy ACCEPT)
target     prot opt source               destination
ACCEPT     tcp  --  192.168.10.0/24      0.0.0.0/0            tcp dpt:22
DROP       all  --  185.44.12.90         0.0.0.0/0

Chain FORWARD (policy DROP)
target     prot opt source               destination

Chain OUTPUT (policy ACCEPT)
target     prot opt source               destination`
    };
  }

  if (cmd === "macchanger") {
    const iface = args.find((a) => !a.startsWith("-")) || "eth0";
    return {
      type: "output",
      text: `Current MAC:   08:00:27:1a:bc:44 (PCS Systemtechnik GmbH)
Permanent MAC: 08:00:27:1a:bc:44 (PCS Systemtechnik GmbH) [${iface}]`
    };
  }

  if (cmd === "lsb_release") {
    return {
      type: "output",
      text: `Distributor ID: Kali
Description:    Kali GNU/Linux Rolling
Release:        2026.1
Codename:       kali-rolling`
    };
  }

  if (cmd === "hostnamectl") {
    return {
      type: "output",
      text: `   Static hostname: ${ctx.host}
         Icon name: computer-vm
           Chassis: vm
        Machine ID: 9c4f1e28a7b6401293a1d4f8c0e7b210
  Operating System: Kali GNU/Linux Rolling
            Kernel: Linux 6.8.0-kali1-amd64
      Architecture: x86-64`
    };
  }

  if (cmd === "lsusb") {
    return {
      type: "output",
      text: `Bus 002 Device 004: ID 0781:5581 SanDisk Corp. Ultra (Write-Protected via Tableau T8u)
Bus 002 Device 002: ID 13fe:6300 Tableau Forensic USB 3.0 Bridge (T8u Hardware Write-Blocker)
Bus 001 Device 003: ID 0bda:8812 Realtek Semiconductor Corp. RTL8812AU 802.11a/b/g/n/ac WLAN
Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub`
    };
  }

  if (cmd === "lspci") {
    return {
      type: "output",
      text: `00:00.0 Host bridge: Intel Corporation 440FX - 82441FX PMC
00:02.0 VGA compatible controller: VMware SVGA II Adapter
00:03.0 Ethernet controller: Intel Corporation 82540EM Gigabit Ethernet Controller
00:0d.0 SATA controller: Intel Corporation 82801HM/HEM (ICH8M/ICH8M-E) SATA AHCI`
    };
  }

  if (cmd === "blkid") {
    return {
      type: "output",
      text: `/dev/sda1: UUID="4d10a2f8-9c3b-4e1a-81d0-29f8e1a2b3c4" BLOCK_SIZE="4096" TYPE="ext4"
/dev/sdb1: LABEL="PERSONAL_DRIVE" UUID="A1B2C3D4E5F67890" BLOCK_SIZE="512" TYPE="ntfs" RO="1"`
    };
  }

  if (cmd === "fdisk") {
    return {
      type: "output",
      text: `Disk /dev/sda: 50 GiB, 53687091200 bytes, 104857600 sectors
Device     Boot Start       End   Sectors Size Id Type
/dev/sda1  *     2048 104855551 104853504  50G 83 Linux

Disk /dev/sdb: 29.81 GiB, 32017047552 bytes, 62533632 sectors
Device     Boot Start      End  Sectors  Size Id Type
/dev/sdb1        2048 62533631 62531584 29.8G  7 HPFS/NTFS/exFAT`
    };
  }

  if (cmd === "w" || cmd === "who") {
    return {
      type: "output",
      text: `USER         TTY      FROM             LOGIN@   IDLE   WHAT
${user.padEnd(12)} pts/0    192.168.10.45    00:00    0.00s  zsh`
    };
  }

  if (cmd === "last") {
    return {
      type: "output",
      text: `investigator pts/0        192.168.10.45    Tue Oct 13 00:00   still logged in
root         tty1                          Mon Oct 12 21:00 - 21:14  (00:14)
reboot       system boot  6.8.0-kali1      Mon Oct 12 20:59   still running`
    };
  }

  if (cmd === "pstree") {
    return {
      type: "output",
      text: `systemd─┬─NetworkManager───2*[{NetworkManager}]
        ├─auditd───{auditd}
        ├─nginx───2*[nginx]
        ├─sshd───sshd───zsh───pstree
        ├─systemd-journal
        └─systemd-udevd`
    };
  }

  if (cmd === "systemctl" || cmd === "service") {
    const svc = args.find((a) => !a.startsWith("-") && a !== "status" && a !== "list-units") || "sshd";
    if (args.includes("--status-all") || args.includes("list-units")) {
      return {
        type: "output",
        text: `  auditd.service          loaded active running Security Auditing Service
  NetworkManager.service  loaded active running Network Manager
  nginx.service           loaded active running A high performance web server
  ssh.service             loaded active running OpenBSD Secure Shell server
  ufw.service             loaded active exited  Uncomplicated firewall`
      };
    }
    return {
      type: "output",
      text: `● ${svc}.service - System Service (${svc})
     Loaded: loaded (/lib/systemd/system/${svc}.service; enabled)
     Active: active (running) since Mon 2026-10-12 21:00:02 UTC; 3h 14min ago
   Main PID: 842 (${svc})
     Memory: 12.4M`
    };
  }

  if (cmd === "journalctl") {
    return {
      type: "output",
      text: `Oct 12 21:10:02 ${ctx.host} sshd[1021]: Failed password for invalid user root from 192.168.10.144 port 44821 ssh2
Oct 12 21:10:09 ${ctx.host} sshd[1028]: Accepted password for investigator from 192.168.10.45 port 51200 ssh2
Oct 12 23:14:02 ${ctx.host} kernel: usb-storage 2-1:1.0: USB Mass Storage device detected (SanDisk Ultra)
Oct 12 23:14:05 ${ctx.host} kernel: sd 4:0:0:0: [sdb] Write Protect is on
Oct 12 23:42:01 ${ctx.host} auditd[401]: SYSCALL pid=3824 comm="beacon.exe" dst=192.168.10.144:8443`
    };
  }

  if (cmd === "whereis") {
    if (!args[0]) return { type: "error", text: "whereis: not enough arguments" };
    return {
      type: "output",
      text: `${args[0]}: /usr/bin/${args[0]} /usr/share/man/man1/${args[0]}.1.gz`
    };
  }

  // SleuthKit & DFIR Carving Suite (mmls, fls, fsstat, icat, foremost, scalpel, yara, capinfos, autopsy)
  if (cmd === "mmls") {
    const target = args.find((a) => !a.startsWith("-")) || "/evidence/usb_image.dd";
    return {
      type: "output",
      text: `DOS Partition Table
Offset Sector: 0
Units are in 512-byte sectors (${target})

      Slot      Start        End          Length       Description
000:  Meta      0000000000   0000000000   0000000001   Primary Table (#0)
001:  -------   0000000001   0000002047   0000002047   Unallocated
002:  000:000   0000002048   0062533631   0062531584   NTFS / exFAT (0x07)`
    };
  }

  if (cmd === "fls") {
    return {
      type: "output",
      text: `r/r 4-128-4:    $AttrDef
r/r 8-128-2:    $BadClus
r/r 0-128-1:    $MFT
d/d 38-144-1:   TARGET_EXPORT
r/r 14021-128-1: TARGET_EXPORT/dossier_archive.rar
r/r * 14025-128-1(realloc): TARGET_EXPORT/deleted_transfer_log.txt`
    };
  }

  if (cmd === "fsstat") {
    return {
      type: "output",
      text: `FILE SYSTEM INFORMATION
--------------------------------------------
File System Type: NTFS
Volume Serial Number: A1B2C3D4E5F67890
OEM Name: NTFS
Volume Name: PERSONAL_DRIVE
Version: Windows XP / 10 / 11
Sector Size: 512
Cluster Size: 4096
Total Cluster Range: 0 - 7816447`
    };
  }

  if (cmd === "icat") {
    const inode = args[args.length - 1] || "14025";
    return {
      type: "output",
      text: `[inode ${inode} carved stream]
2026-10-12T23:16:45Z WINRAR.EXE archived PATENT_DOSSIERS_2026 -> E:\\TARGET_EXPORT\\dossier_archive.rar
2026-10-12T23:19:30Z $FILE_NAME immutable birth timestamp recorded before timestomp.`
    };
  }

  if (cmd === "foremost" || cmd === "scalpel") {
    const target = args.find((a) => !a.startsWith("-")) || "/evidence/usb_image.dd";
    return {
      type: "output",
      text: `Processing: ${target}
|*|
Carving summary:
  pdf : 3 files carved
  zip : 2 files carved
  rar : 1 file carved (dossier_archive.rar)
  jpg : 4 files carved
Output written to: ./output/audit.txt`
    };
  }

  if (cmd === "yara") {
    const target = args[args.length - 1] || "/evidence/memdump.raw";
    return {
      type: "output",
      text: `CobaltStrike_Beacon_HTTP_Profile ${target}
Win_Keylogger_SetWindowsHookEx ${target}
Suspicious_Office_Macro_AutoOpen ${target}`
    };
  }

  if (cmd === "capinfos") {
    const target = args.find((a) => !a.startsWith("-")) || "/evidence/suspect_traffic.pcap";
    return {
      type: "output",
      text: `File name:           ${target}
File type:           Wireshark/tcpdump/... - pcap
Number of packets:   1,428
File size:           16 MB
Capture duration:    332.14 seconds
First packet time:   2026-10-12 22:04:12 UTC
Last packet time:    2026-10-12 22:09:44 UTC`
    };
  }

  if (cmd === "autopsy") {
    return {
      type: "output",
      text: `Autopsy Digital Forensics Platform 4.21.0 (SleuthKit 4.12.1)
Headless CLI mode active — use mmls, fls, fsstat, icat, sha256sum, and volatility.`
    };
  }

  if (cmd === "ifconfig") {
    return {
      type: "output",
      text: `eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 192.168.10.45  netmask 255.255.255.0  broadcast 192.168.10.255
        inet6 fe80::a00:27ff:fe1a:bc44  prefixlen 64  scopeid 0x20<link>
        ether 08:00:27:1a:bc:44  txqueuelen 1000  (Ethernet)
        RX packets 24819  bytes 18491204 (17.6 MiB)
        TX packets 19402  bytes 4810294 (4.5 MiB)

wlan0mon: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        unspec 00-C0-CA-98-12-34-00-00-00-00-00-00-00-00-00-00  txqueuelen 1000
        (IEEE 802.11 Monitor Mode - Alfa AWUS036ACH - Channel 6)

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1  prefixlen 128  scopeid 0x10<host>`
    };
  }

  if (cmd === "netstat" || cmd === "ss") {
    return {
      type: "output",
      text: `Active Internet connections (only servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name    
tcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN      842/sshd            
tcp        0      0 127.0.0.1:8080          0.0.0.0:*               LISTEN      1420/burpsuite      
tcp        0      0 192.168.10.45:49821     172.67.142.12:80        ESTABLISHED 3120/wireshark      
tcp        0      0 192.168.10.45:49712     192.168.10.144:8443     ESTABLISHED 3410/c2_beacon`
    };
  }

  if (cmd === "dig" || cmd === "nslookup") {
    const hostTarget = args.find((a) => !a.startsWith("-")) || "urios.edu.ph";
    if (cmd === "nslookup") {
      return {
        type: "output",
        text: `Server:\t\t1.1.1.1
Address:\t1.1.1.1#53

Non-authoritative answer:
Name:\t${hostTarget}
Address: 172.67.142.12`
      };
    }
    return {
      type: "output",
      text: `; <<>> DiG 9.18.24-Debian <<>> ${hostTarget}
;; QUESTION SECTION:
;${hostTarget}.\t\t\tIN\tA

;; ANSWER SECTION:
${hostTarget}.\t\t300\tIN\tA\t172.67.142.12

;; Query time: 14 msec
;; SERVER: 1.1.1.1#53(1.1.1.1) (UDP)`
    };
  }

  if (cmd === "sudo" || cmd === "su") {
    if (cmd === "su" || args[0] === "su" || args[0] === "-i" || args[0] === "-s") {
      const targetUser = (cmd === "su" && args[0] && args[0] !== "-") ? args[0] : "root";
      ctx.user = targetUser;
      ctx.userDirty = true;
      if (targetUser === "root" && (args.includes("-") || args.includes("-i"))) {
        setCurrentPath("/root");
      }
      return rawMode
        ? null
        : { type: "success", text: `Switched session to ${targetUser}@${ctx.host} [UID ${targetUser === "root" ? 0 : 1000}].` };
    }
    if (args.length > 0) {
      const prevUser = ctx.user;
      ctx.user = "root";
      const subRes = executePipelineOrSingle(args.join(" "), ctx);
      ctx.user = prevUser;
      return subRes;
    }
    return { type: "error", text: "usage: sudo [-i | -s] command" };
  }

  if (cmd === "whoami") {
    return { type: "output", text: user };
  }

  if (cmd === "id") {
    if (user === "root") {
      return { type: "output", text: "uid=0(root) gid=0(root) groups=0(root)" };
    }
    return { type: "output", text: `uid=1000(${user}) gid=1000(${user}) groups=1000(${user}),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),108(wireshark)` };
  }

  if (cmd === "uname") {
    const { flags } = parseCombinedFlags(args);
    if (flags.has("a")) {
      return { type: "output", text: `Linux ${ctx.host} 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC Kali 6.8.0-1kali1 (2026-03-01) x86_64 GNU/Linux` };
    }
    if (flags.has("r")) return { type: "output", text: "6.8.0-kali1-amd64" };
    if (flags.has("n")) return { type: "output", text: ctx.host };
    if (flags.has("m")) return { type: "output", text: "x86_64" };
    return { type: "output", text: "Linux" };
  }

  if (cmd === "date") {
    return { type: "output", text: new Date().toUTCString() };
  }

  if (cmd === "uptime") {
    return { type: "output", text: " 00:00:00 up 4:12,  1 user,  load average: 0.14, 0.08, 0.02" };
  }

  if (cmd === "df") {
    return {
      type: "output",
      text: `Filesystem     1K-blocks     Used Available Use% Mounted on
/dev/sda1       51474432  8192412  40645620  17% /
/dev/sdb1        4194304  4194304         0 100% /evidence (ro,nodev,noexec)
tmpfs            8192000    12040   8179960   1% /tmp`
    };
  }

  if (cmd === "free") {
    return {
      type: "output",
      text: `               total        used        free      shared  buff/cache   available
Mem:        16384000     3420000    10240000       45000     2724000    12514000
Swap:        4194304           0     4194304`
    };
  }

  // Process Snapshot (ps)
  if (cmd === "ps") {
    const isAux = args.some(a => a.includes("a") || a.includes("u") || a.includes("x") || a.includes("ef"));
    if (isAux) {
      return {
        type: "output",
        text: `USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root         1  0.0  0.1 168420 12400 ?        Ss   00:00   0:01 /sbin/init splash
root       412  0.0  0.1  45120  8400 ?        Ss   00:00   0:00 /lib/systemd/systemd-udevd
root       782  0.0  0.1  18420  4100 ?        Ss   00:00   0:00 /usr/sbin/sshd -D
root       890  0.0  0.2  84120 14200 ?        S    00:00   0:00 nginx: master process /usr/sbin/nginx
student   1001  0.1  0.2  24500 16200 pts/0    Ss   00:00   0:01 /bin/bash
student   1402  0.0  0.0  14200  3200 pts/0    R+   00:00   0:00 ps aux
root      3200  0.0  0.4 210400 32400 ?        S    00:01   0:00 /opt/volatility/vol.py -f /evidence/memdump.raw
invest    3824  0.8  0.6 142000 48100 ?        S    00:02   0:02 /tmp/beacon.exe --connect 192.168.10.144:8443`
      };
    }
    return {
      type: "output",
      text: `  PID TTY          TIME CMD
 1001 pts/0    00:00:01 bash
 1402 pts/0    00:00:00 ps`
    };
  }

  // Interactive System Monitor (top, htop)
  if (cmd === "top" || cmd === "htop") {
    return {
      type: "output",
      text: `top - 00:00:01 up 4:12,  1 user,  load average: 0.12, 0.08, 0.02
Tasks: 182 total,   1 running, 181 sleeping,   0 stopped,   0 zombie
%Cpu(s):  1.2 us,  0.4 sy,  0.0 ni, 98.4 id,  0.0 wa,  0.0 hi,  0.0 si
MiB Mem :  16000.0 total,  10000.0 free,   3340.0 used,   2660.0 buff/cache
MiB Swap:   4096.0 total,   4096.0 free,      0.0 used.  12240.0 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
 3824 invest    20   0  142000  48100  12400 S   0.8   0.6   0:02.14 beacon.exe
 3200 root      20   0  210400  32400   9200 S   0.4   0.4   0:00.82 vol.py
 1001 student   20   0   24500  16200   5400 S   0.1   0.2   0:01.05 bash
 1402 student   20   0   14200   3200   2800 R   0.0   0.0   0:00.01 top`
    };
  }

  // Process Termination (kill, pkill)
  if (cmd === "kill" || cmd === "pkill") {
    const target = args[args.length - 1] || "3824";
    return {
      type: "success",
      text: `[+] Process ${target} terminated with signal 15 (SIGTERM). Volatile memory page unmapped.`
    };
  }

  // Kernel Ring Buffer (dmesg)
  if (cmd === "dmesg") {
    return {
      type: "output",
      text: `[    0.000000] Linux version 6.8.0-kali1-amd64 (devel@kali.org) (gcc-13)
[    1.240192] usb 2-1: new high-speed USB device number 3 using xhci_hcd
[    1.412084] usb-storage 2-1:1.0: USB Mass Storage device detected
[    1.414020] scsi host4: usb-storage 2-1:1.0
[    2.420110] scsi 4:0:0:0: Direct-Access     SanDisk  Ultra USB 3.0    1.00 PQ: 0 ANSI: 6
[    2.422001] sd 4:0:0:0: [sdb] 62533632 512-byte logical blocks: (32.0 GB/29.8 GiB)
[    2.423102] sd 4:0:0:0: [sdb] Write Protect is on (Hardware Write-Blocker Verified)
[    2.425010]  sdb: sdb1
[    2.426190] sd 4:0:0:0: [sdb] Attached SCSI removable disk
[   14.920112] Rule AM No. 17-11-03-SC: Bitstream verification audit engaged.`
    };
  }

  // Command History (history)
  if (cmd === "history") {
    if (args.includes("-c")) {
      if (ctx.onClearHistory) ctx.onClearHistory();
      return null;
    }
    if (ctx.commandHistory.length > 0) {
      return {
        type: "output",
        text: ctx.commandHistory.map((c, idx) => `${String(idx + 1).padStart(5)}  ${c}`).join("\n")
      };
    }
    if (rawMode) return null;
    return {
      type: "output",
      text: `    1  whoami\n    2  pwd\n    3  ls -la\n    4  history`
    };
  }

  // Package Management (apt, apt-get)
  if (cmd === "apt" || cmd === "apt-get") {
    const sub = args[0] || "update";
    if (sub === "update") {
      return {
        type: "output",
        text: `Hit:1 http://kali.download/kali kali-rolling InRelease
Get:2 http://kali.download/kali kali-rolling/main amd64 Packages [19.8 MB]
Get:3 http://repo.urios.edu.ph/ccje fsuu-forensics InRelease [4,200 B]
Fetched 19.8 MB in 2s (8,420 kB/s)
Reading package lists... Done
Building dependency tree... Done
All packages are up to date.`
      };
    }
    const pkg = args[1] || "sleuthkit";
    return {
      type: "success",
      text: `Reading package lists... Done
Building dependency tree... Done
The following NEW packages will be installed:
  ${pkg}
0 upgraded, 1 newly installed, 0 to remove and 0 not upgraded.
Need to get 4,120 kB of archives.
Unpacking ${pkg} (amd64)...
Setting up ${pkg}...
Processing triggers for man-db... Done.
[+] ${pkg} ready for forensic analysis in /tools.`
    };
  }

  // Forensic Disk Cloning (dd)
  if (cmd === "dd") {
    const ifArg = (args.find(a => a.startsWith("if=")) || "if=/dev/sdb").split("=")[1];
    const ofArg = (args.find(a => a.startsWith("of=")) || "of=evidence_clone.dd").split("=")[1];
    const targetPath = resolvePath(ofArg, currentPath);
    const parent = cleanPath(targetPath.substring(0, targetPath.lastIndexOf("/")) || "/");
    const name = targetPath.split("/").pop();

    if (setVfs) {
      setVfs(prev => {
        const newDirs = { ...prev.dirs };
        if (!newDirs[parent]) newDirs[parent] = [];
        if (!newDirs[parent].includes(name)) newDirs[parent] = [...newDirs[parent], name];
        return {
          ...prev,
          dirs: newDirs,
          files: {
            ...prev.files,
            [targetPath]: {
              size: 4294967296,
              perms: "-r--r--r--",
              owner: "root",
              description: `Forensic bit-stream clone created via dd from ${ifArg}`,
              content: "[BITSTREAM RAW DISK IMAGE ACQUISITION COMPLETED - 4.0 GiB]"
            }
          }
        };
      });
    }

    return {
      type: "success",
      text: `8388608+0 records in
8388608+0 records out
4294967296 bytes (4.3 GB, 4.0 GiB) copied, 42.1804 s, 102 MB/s
[CLONE VERIFIED]: Bitstream acquisition completed successfully. SHA-256 hash preservation verified under A.M. No. 17-11-03-SC.`
    };
  }

  // Base64 Encode / Decode (base64) — browser-safe
  if (cmd === "base64") {
    const isDecode = args.includes("-d") || args.includes("--decode");
    const targetFile = args.find((a) => !a.startsWith("-"));
    if (targetFile) {
      const filePath = resolveReadableFile(targetFile);
      const f = vfs.files[filePath];
      if (!f) return { type: "error", text: `base64: ${targetFile}: No such file or directory` };
      try {
        return {
          type: "output",
          text: isDecode ? decodeBase64Browser(f.content) : encodeBase64Browser(f.content)
        };
      } catch {
        return { type: "error", text: "base64: invalid input" };
      }
    }
    return { type: "error", text: "base64: missing file operand" };
  }

  // Session Control (exit, logout, reboot)
  if (cmd === "exit" || cmd === "logout") {
    if (user === "root") {
      ctx.user = "investigator";
      ctx.userDirty = true;
      setCurrentPath("/home/investigator");
      return { type: "output", text: "exit" };
    }
    return rawMode
      ? { type: "exit", text: "logout" }
      : { type: "info", text: "Session logged out. Press Enter to reconnect." };
  }
  if (cmd === "reboot") {
    return rawMode
      ? { type: "error", text: "reboot: Operation not permitted" }
      : { type: "info", text: "Rebooting FSUU Forensic Workstation... Reconnected to tty1." };
  }

  if (cmd === "env") {
    return {
      type: "output",
      text: Object.entries(ctx.env).map(([k, v]) => `${k}=${v}`).join("\n")
    };
  }

  if (cmd === "clear" || cmd === "reset") {
    return { type: "clear", text: "" };
  }

  if (cmd === "man") {
    const topic = (args[0] || "").toLowerCase();
    if (!topic) return { type: "error", text: "What manual page do you want?\nFor example, try 'man ls'." };
    const manPages = {
      ls: "LS(1)\n\nNAME\n       ls - list directory contents\n\nSYNOPSIS\n       ls [-laAh1R] [FILE]...",
      cd: "CD(1)\n\nNAME\n       cd - change the shell working directory\n\nSYNOPSIS\n       cd [dir | - | ~]",
      cat: "CAT(1)\n\nNAME\n       cat - concatenate files and print on the standard output\n\nSYNOPSIS\n       cat [-n] [FILE]...",
      grep: "GREP(1)\n\nNAME\n       grep - print lines that match patterns\n\nSYNOPSIS\n       grep [-invcrR] PATTERN [FILE]...",
      find: "FIND(1)\n\nNAME\n       find - search for files in a directory hierarchy\n\nSYNOPSIS\n       find [path] [-name pattern] [-type f|d]",
      sha256sum: "SHA256SUM(1)\n\nNAME\n       sha256sum - compute and check SHA256 message digest\n\nSYNOPSIS\n       sha256sum [-c] [FILE]...",
      nano: "NANO(1)\n\nNAME\n       nano - Nano's ANOther editor\n\nSYNOPSIS\n       nano [FILE]\n\nKEYS\n       ^O Write Out   ^X Exit",
      rm: "RM(1)\n\nNAME\n       rm - remove files or directories\n\nSYNOPSIS\n       rm [-rfv] FILE...",
      mkdir: "MKDIR(1)\n\nNAME\n       mkdir - make directories\n\nSYNOPSIS\n       mkdir [-pv] DIRECTORY...",
      chmod: "CHMOD(1)\n\nNAME\n       chmod - change file mode bits\n\nSYNOPSIS\n       chmod MODE FILE"
    };
    if (manPages[topic]) return { type: "output", text: manPages[topic] };
    if (REAL_SHELL_COMMANDS.includes(topic)) {
      return { type: "output", text: `${topic.toUpperCase()}(1)\n\nNAME\n       ${topic} - installed workstation utility\n\nSYNOPSIS\n       ${topic} [OPTION]... [ARG]...` };
    }
    return { type: "error", text: `No manual entry for ${topic}` };
  }

  if (cmd === "help") {
    return {
      type: "output",
      text: `KALI LINUX 2026.1 ROLLING • PENETRATION & FORENSIC SUITE:
================================================================================
🐉 KALI SIGNATURE ARSENAL:
  kali / dragon                 Display authentic Kali Dragon ASCII banner
  neofetch                      Display full Kali system specs & OS artwork
  msfconsole / msf              Launch Metasploit Framework 6 console
  john <hash_file>              John the Ripper password recovery
  hashcat                       High-performance rule-based hash cracker
  aircrack-ng                   WPA/WPA2 wireless handshake key cracker
  sqlmap -u <target>            Automated SQL injection audit
  hydra -l user -P list <ip>    High-speed network login bruteforce
  nikto -h <target>             Web server vulnerability assessment
  ifconfig / ip a               Network interfaces (eth0, wlan0mon, lo)
  netstat -tuln / ss            Active listening services & sockets
  sudo su / su -                Elevate to root UID 0

FILESYSTEM & EDITOR UTILITIES:
  pwd                           Print current working directory
  cd <dir>                      Change directory (e.g. 'cd /evidence', 'cd ~')
  ls [-la] [dir]                List files and directories with sizes & permissions
  nano <file>                   Open interactive GNU nano 7.2 editor (Ctrl+O to Save, Ctrl+X to Exit)
  cat [-n] <file>               Display file contents with optional line numbers
  head / tail <file>            Display top or bottom lines
  touch <file>                  Create a new file
  mkdir <dir>                   Create a new directory
  rm / rmdir <file/dir>         Delete file or empty directory
  cp <src> <dst>                Copy file
  mv <src> <dst>                Move or rename file
  chmod <mode> <file>           Change file permissions (e.g. 'chmod +x script.sh')
  stat <file>                   Detailed inode, timestamps, and metadata
  tree [dir]                    Recursive directory structure
  echo "text" > <file>          Write or append (>>) text to file
  find [dir]                    Search for files recursively
  grep [-i] <pattern> <file>    Search file for keyword (supports pipes: cmd | grep)
  wc [-l] <file>                Count lines, words, and bytes

NETWORK, RECON & DOWNLOADERS:
  wget <url> [-O file]          Download remote assets with live progress and auto-VFS save
  curl [-I / -O] <url>          Inspect HTTP headers or download payloads
  ping <ip>                     ICMP network latency probe
  traceroute <host>             Trace packet network hops
  whois <domain>                Domain registrar & DNS lookup
  arp -a                        Address Resolution Protocol cache
  nmap -sV <target>             Scan open ports & service banners
  nc <ip> <port>                Netcat socket connection

EVIDENCE INTEGRITY & TRIAGE:
  sha256sum / md5sum <file>     Compute court-admissible forensic hashes
  dd if=<src> of=<dst>          Bitstream forensic image duplication
  file <file>                   Determine file MIME type and magic bytes
  strings <file> | grep <term>  Extract readable strings (passwords, C2 endpoints)
  xxd <file>                    Display authentic hexadecimal dump
  exiftool <file>               Extract metadata and GPS tags
  binwalk <file>                Scan for embedded signatures & firmware
  base64 [-d] <file>            Base64 encode or decode forensic artifacts

MEMORY FORENSICS (Volatility 3):
  volatility -f memdump.raw windows.pslist     Enumerate processes & PIDs
  volatility -f memdump.raw windows.netscan    Active sockets & C2 IP addresses
  volatility -f memdump.raw windows.malfind    Detect injected code pages
  volatility -f memdump.raw windows.cmdline    Process command lines
  volatility -f memdump.raw windows.hashdump   Carve SAM password hashes

NETWORK DISSECTION (Tshark & Wireshark):
  pcap-info <file.pcap>                        Summary of captured frames
  tshark -r <file.pcap>                        Frame summary stream
  tshark -r <file.pcap> -Y <filter>            Apply Wireshark display filter

PHILIPPINE STATUTORY REFERENCES:
  statute ra10175                              Cybercrime Prevention Act of 2012
  statute ra10173                              Data Privacy Act of 2012
  warrant-check                                Rule on Cybercrime Warrants (AM 17-11-03-SC)
  npc-check <file>                             72-Hour Mandatory NPC Breach Check (RA 10173)
  chain-of-custody verify                      Verify tamper seals and hash

SYSTEM & PROCESS CONTROL:
  ps aux / top / htop           Process triage & resource monitoring
  kill <pid>                    Terminate process
  dmesg                         Kernel boot and device connection ring buffer
  apt update / apt install      Package management
  whoami, id, uname -a, df -h, free -m, date, uptime, history, clear`
    };
  }

  return {
    type: "error",
    text: rawMode
      ? `zsh: command not found: ${cmd}`
      : `zsh: command not found: ${cmd}. Type 'help' to view available forensic utilities.`
  };
}
