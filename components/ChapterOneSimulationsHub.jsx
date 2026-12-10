"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Shield,
  ShieldAlert,
  Laptop,
  Smartphone,
  HardDrive,
  Wifi,
  Coffee,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Terminal as TerminalIcon,
  AlertTriangle,
  Globe,
  Mail,
  Bug,
  Play,
  Sparkles,
  Lock,
  Check,
  UserCheck,
  FolderOpen
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  getStudentLessonAttempt,
  saveStudentActivityAttempt
} from "@/lib/lessonAssessmentsService";

const SIM_LESSON_KEY = "sim-chapter-1";

function getInvestigatorRank(scorePct) {
  if (scorePct >= 90) return { label: "Lead Forensic Examiner", color: "bg-emerald-100 text-emerald-800" };
  if (scorePct >= 75) return { label: "Field Investigator", color: "bg-blue-100 text-[#002D62]" };
  return { label: "Rookie Responder", color: "bg-amber-100 text-amber-800" };
}

const SIMULATION_CATALOG = [
  {
    id: "sim-first-responder",
    title: "First Responder: Crime Scene Desk",
    badge: "Featured · 5 Scenes",
    topics: "Topics #3 & #4 · Digital Evidence, Chain of Custody & Forensic Triad",
    estTime: "~5 mins",
    xp: 50,
    icon: Shield,
    description:
      "Respond to a workplace fraud scene with a running laptop, disappearing live chat, USB drive, and office witness. Includes a guided 1-click SHA-256 terminal hash check."
  },
  {
    id: "sim-blotter-desk",
    title: "Cybercrime Blotter Desk",
    badge: "5 Case Dockets",
    topics: "Topics #2, #6 & #7 · RA 10175 Groups, Computer Roles, Offenders & Motives",
    estTime: "~4 mins",
    xp: 40,
    icon: FolderOpen,
    description:
      "Act as a duty officer classifying 5 realistic Philippine cybercrime complaints by RA 10175 category, role of the computer, offender tier, and motivation."
  },
  {
    id: "sim-scam-malware",
    title: "Scam & Malware Inspector",
    badge: "10 Visual Alerts",
    topics: "Topic #8 · Phishing Tactics (Spoofing, Pharming, Floating Windows) & Malware",
    estTime: "~4 mins",
    xp: 40,
    icon: Mail,
    description:
      "Inspect mock victim emails, fake floating browser windows, and plain-English PC symptoms to spot phishing tricks and malware types—no coding required."
  },
  {
    id: "sim-cross-border",
    title: "72-Hour Cross-Border Race",
    badge: "Timed Decisions",
    topics: "Topics #1 & #9 · Budapest Convention, G7 24/7 Network, DOJ-OOC & MLAT",
    estTime: "~3 mins",
    xp: 40,
    icon: Globe,
    description:
      "An overseas attacker hits a Philippine firm while foreign ISP logs auto-delete in 72 hours. Choose the fastest lawful channel before vital evidence expires."
  }
];

// ============================================================================
// SIMULATION 1 DATA: DIGITAL EVIDENCE FIRST RESPONDER
// ============================================================================
const DESK_ITEMS = [
  {
    id: "laptop",
    name: "Running Office Laptop",
    detail: "Logged in to payroll portal; active RAM & network session",
    isEvidence: true,
    icon: Laptop,
    reason: "Holds volatile RAM data, open sessions, and latent system logs."
  },
  {
    id: "phone",
    name: "Unlocked Smartphone",
    detail: "Showing live disappearing chat messages from an accomplice",
    isEvidence: true,
    icon: Smartphone,
    reason: "Contains ephemeral chat communications and call/SMS records."
  },
  {
    id: "usb",
    name: "SanDisk 32GB USB Drive",
    detail: "Sitting next to keyboard; may hold copied payroll files",
    isEvidence: true,
    icon: HardDrive,
    reason: "Removable storage that can hold deleted or copied files."
  },
  {
    id: "router",
    name: "Office Wi-Fi Router",
    detail: "Logs connected devices and IP addresses on the office network",
    isEvidence: true,
    icon: Wifi,
    reason: "Retains DHCP/IP logs corroborating which device connected and when."
  },
  {
    id: "mug",
    name: "Ceramic Coffee Mug",
    detail: "Half-empty mug on the corner of the desk",
    isEvidence: false,
    icon: Coffee,
    reason: "Not a digital device or digital evidence artifact."
  },
  {
    id: "blank-paper",
    name: "Blank Printer Paper Stack",
    detail: "Unopened ream of clean A4 bond paper beside the desk",
    isEvidence: false,
    icon: FileText,
    reason: "Unused office supply with no digital or investigative data."
  }
];

const ARTIFACT_ITEMS = [
  {
    id: "art-1",
    title: "Recovered Deleted File: payroll_tampered.xlsx (USB)",
    detail: "Recovered via digital forensics from the suspect's USB drive; shows ₱280,000 rerouted to an outside account.",
    correct: "inculpatory",
    explanation: "Inculpatory — directly links the recovered tampered spreadsheet to unauthorized fund diversion."
  },
  {
    id: "art-2",
    title: "Office Hallway CCTV Clip (2:14 PM)",
    detail: "Shows the suspect walking into a conference room with 4 coworkers at the exact minute the payroll file was edited.",
    correct: "exculpatory",
    explanation: "Exculpatory — suggests the suspect was physically away from the desk, requiring further corroboration before jumping to conclusions."
  },
  {
    id: "art-3",
    title: "Remote Desktop Login Log (2:14 PM)",
    detail: "Router & laptop logs show an authenticated remote session initiated from the suspect's registered mobile hotspot at 2:14 PM.",
    correct: "inculpatory",
    explanation: "Inculpatory — corroborates how the edit happened remotely even while the suspect was in the conference room."
  },
  {
    id: "art-4",
    title: "Reception Desk PC Antivirus & Login Audit",
    detail: "Confirms the front-desk computer had no malware and no payroll access during the incident window.",
    correct: "exculpatory",
    explanation: "Exculpatory — clears the reception PC and receptionist from suspicion."
  }
];

// ============================================================================
// SIMULATION 2 DATA: CYBERCRIME BLOTTER DESK
// ============================================================================
const BLOTTER_CASES = [
  {
    id: "case-1",
    docket: "BLOTTER #2026-01",
    title: "Deleted Accounting Records",
    summary:
      "An angry former accounting clerk uses an unrevoked password to log into the company server at midnight and permanently wipe three years of payroll records.",
    correct: {
      raGroup: "CIA Offense",
      role: "Target",
      offender: "Cracker",
      motive: "Revenge"
    },
    explanation:
      "Wiping data attacks Integrity & Availability (CIA Offense), making the computer system the Target. Unauthorized destructive access is Cracking driven by Revenge."
  },
  {
    id: "case-2",
    docket: "BLOTTER #2026-02",
    title: "Defaced Municipal Webpage",
    summary:
      "A teenager downloads a free point-and-click defacement script from an online forum and alters a local town's homepage banner just to brag to friends.",
    correct: {
      raGroup: "CIA Offense",
      role: "Target",
      offender: "Script Kiddie",
      motive: "Test of Skill"
    },
    explanation:
      "Using pre-made tools with low technical skill defines a Script Kiddie; altering a website attacks system Integrity (Target) for thrill / Test of Skill."
  },
  {
    id: "case-3",
    docket: "BLOTTER #2026-03",
    title: "Online Identity-Theft Ring",
    summary:
      "An organized group operates fake e-wallet verification pages to harvest victim credentials and siphon ₱450,000 from multiple bank accounts.",
    correct: {
      raGroup: "Computer-Related",
      role: "Tool",
      offender: "Cybercriminal Org",
      motive: "Greed"
    },
    explanation:
      "Computer-related fraud/identity theft uses the computer as a Tool by a Cybercriminal Organization motivated by financial gain (Greed)."
  },
  {
    id: "case-4",
    docket: "BLOTTER #2026-04",
    title: "Hired Corporate Blueprint Theft",
    summary:
      "A rival manufacturing company secretly pays a skilled hacker-for-hire to break into a competitor's network and copy confidential product designs.",
    correct: {
      raGroup: "CIA Offense",
      role: "Target",
      offender: "Cracker",
      motive: "Business Competitor"
    },
    explanation:
      "Stealing confidential data breaches Confidentiality (Target) via unauthorized Cracking commissioned by a Business Competitor."
  },
  {
    id: "case-5",
    docket: "BLOTTER #2026-05",
    title: "Cyberlibel Drafts & Location Trail",
    summary:
      "After an anonymous defamatory campaign spreads online, investigators recover draft messages and GPS records stored on the suspect's personal smartphone.",
    correct: {
      raGroup: "Content-Related",
      role: "Incidental",
      offender: "Cyberpunk",
      motive: "Revenge"
    },
    explanation:
      "Cyberlibel is a Content-Related offense under RA 10175, and the smartphone storing corroborating draft notes/GPS acts as an Incidental source of evidence."
  }
];

const BLOTTER_OPTIONS = {
  raGroup: ["CIA Offense", "Computer-Related", "Content-Related"],
  role: ["Target", "Tool", "Incidental"],
  offender: ["Script Kiddie", "Cyberpunk", "Cybercriminal Org", "Cracker"],
  motive: ["Revenge", "Greed", "Test of Skill", "Business Competitor"]
};

// ============================================================================
// SIMULATION 3 DATA: SCAM & MALWARE INSPECTOR
// ============================================================================
const SCAM_MALWARE_ITEMS = [
  {
    id: "sm-1",
    part: "Phishing Inspector",
    kind: "email",
    from: "security-alert@gcash-verify-ph.xyz",
    subject: "URGENT: Your account will be locked in 30 minutes!",
    body: "Dear Valued User, suspicious login detected. Click http://gcash-verify-ph.xyz/login now and enter your MPIN to avoid permanent suspension.",
    question: "Which phishing technique is being used here?",
    options: ["Spoofing", "Pharming", "Floating Window", "419 / Advance-Fee Fraud"],
    correctIndex: 0,
    explanation:
      "Spoofing impersonates a trusted brand (GCash) using a look-alike domain and urgency to trick victims into surrendering credentials."
  },
  {
    id: "sm-2",
    part: "Phishing Inspector",
    kind: "browser-floating",
    realUrl: "https://online.bank-ph.com/dashboard",
    popupText: "Session Timeout — Re-enter ATM PIN & OTP to continue",
    body: "The user typed the real bank URL correctly, but a rogue pop-up login box appeared hovering directly over the legitimate site.",
    question: "What specific phishing trick places a fake pop-up over a real address bar?",
    options: ["Pharming", "Floating Window", "Redirector", "Spoofing"],
    correctIndex: 1,
    explanation:
      "A Floating Window overlays a fake pop-up login prompt on top of a legitimate browser window/address bar to steal credentials."
  },
  {
    id: "sm-3",
    part: "Phishing Inspector",
    kind: "email",
    from: "barrister.okonkwo@foreign-trust.org",
    subject: "CONFIDENTIAL: ₱18,000,000 Unclaimed Inheritance Release",
    body: "You have been named beneficiary of an unclaimed estate. Please wire ₱8,500 processing fee via remittance today so our bank can release the funds.",
    question: "Which classic cybercrime scam does this message represent?",
    options: ["Pharming", "Redirector", "419 / Advance-Fee Fraud", "Floating Window"],
    correctIndex: 2,
    explanation:
      "Advance-fee / 419 fraud promises a huge payout or prize after the victim pays an upfront 'processing' or 'clearance' fee."
  },
  {
    id: "sm-4",
    part: "Phishing Inspector",
    kind: "alert",
    headline: "DNS Hijack Report — Silent Redirect",
    body: "An employee carefully typed the exact official university portal URL with zero typos, yet their browser silently loaded a cloned fake login server because the router's DNS entry was poisoned.",
    question: "What attack redirects users to a fake site via corrupted DNS even when the URL is typed correctly?",
    options: ["Spoofing", "Pharming", "Floating Window", "419 Fraud"],
    correctIndex: 1,
    explanation:
      "Pharming poisons DNS resolution or host files to redirect victims to fraudulent websites without needing them to click a bad link."
  },
  {
    id: "sm-5",
    part: "Phishing Inspector",
    kind: "alert",
    headline: "Suspicious Multi-Hop Link",
    body: "An SMS contains a shortened link on a real website that bounces through a disguised URL parameter before landing on a credential-harvesting page.",
    question: "What phishing component hides the final malicious destination behind a legitimate-looking link hop?",
    options: ["Redirector", "Pharming", "419 Fraud", "Floating Window"],
    correctIndex: 0,
    explanation:
      "Redirectors abuse URL shorteners or open redirects on legitimate websites to mask the true malicious destination."
  },
  {
    id: "sm-6",
    part: "Malware Symptom Board",
    kind: "malware",
    headline: "Office-Wide Outbreak Overnight",
    body: "At 3:00 AM, a malicious program replicated across 42 connected office PCs over the network automatically—nobody clicked an email or opened any file.",
    question: "Which malware type spreads automatically on its own with no user action?",
    options: ["Virus", "Worm", "Trojan", "Spyware"],
    correctIndex: 1,
    explanation:
      "A Worm self-replicates across networks without requiring user action (unlike a Virus, which attaches to a host file and needs a user to run it)."
  },
  {
    id: "sm-7",
    part: "Malware Symptom Board",
    kind: "malware",
    headline: "Free 'Cracked PDF Converter' Installer",
    body: "A student downloaded a free utility that worked normally as a PDF converter, while secretly installing hidden remote-control software packaged inside the installer.",
    question: "Which toolkit pair best describes malware disguised inside a legitimate-looking download?",
    options: ["Trojan / Bundler", "DoS / Botnet", "Sniffer / Worm", "Virus / Pharming"],
    correctIndex: 0,
    explanation:
      "Trojans disguise themselves as legitimate software, and Bundlers package malware invisibly alongside a real installer."
  },
  {
    id: "sm-8",
    part: "Malware Symptom Board",
    kind: "malware",
    headline: "Website Crashed by 50,000 Infected PCs",
    body: "A government portal becomes completely unreachable after an attacker ('botherder') commands 50,000 compromised 'zombie' computers to flood it with traffic simultaneously.",
    question: "What combination of cybercriminal tools is attacking the portal?",
    options: ["Keylogger & Backdoor", "Botnet launching a DDoS", "Virus & Bundler", "Spoofing & Sniffer"],
    correctIndex: 1,
    explanation:
      "A Botnet (network of compromised zombie computers controlled by a botherder) flooding a target causes a Distributed Denial-of-Service (DDoS) attack."
  },
  {
    id: "sm-9",
    part: "Malware Symptom Board",
    kind: "malware",
    headline: "Stolen Passwords After Typing on Shared PC",
    body: "Every time an employee logs into online banking on a compromised workstation, every keystroke is silently recorded and emailed to an attacker.",
    question: "Which specific type of Spyware silently records everything a user types?",
    options: ["Keylogger", "Worm", "DDoS", "Bundler"],
    correctIndex: 0,
    explanation:
      "Keyloggers (a primary type of Spyware alongside network Sniffers) covertly capture keystrokes such as passwords and PINs."
  },
  {
    id: "sm-10",
    part: "Malware Symptom Board",
    kind: "malware",
    headline: "Attacker Keeps Returning After Password Reset",
    body: "Even after IT changed all user passwords, the intruder re-entered the server effortlessly through a secret hidden access pathway planted during the first break-in.",
    question: "Which malware gives an attacker persistent, unauthorized secret re-entry?",
    options: ["Worm", "Backdoor", "419 Fraud", "Virus"],
    correctIndex: 1,
    explanation:
      "A Backdoor bypasses normal authentication so the attacker can regain unauthorized access anytime."
  }
];

// ============================================================================
// SIMULATION 4 DATA: 72-HOUR CROSS-BORDER PRESERVATION RACE
// ============================================================================
const CROSS_BORDER_ROUNDS = [
  {
    id: "cb-1",
    stage: "Step 1 of 4 · Hour 0 (Urgent Triage)",
    headline: "Foreign ISP Deletes Connection Logs in 72 Hours!",
    scenario:
      "An overseas suspect in Europe just breached a Butuan City credit cooperative's server. The European ISP's retention policy automatically wipes volatile IP logs in 72 hours. What is your FIRST move?",
    choices: [
      {
        label: "Wait and file a formal Mutual Legal Assistance Treaty (MLAT) request first",
        hoursCost: 60,
        points: 10,
        isBest: false,
        feedback:
          "Too slow! Formal MLATs travel through diplomatic channels and often take months—60 simulated hours burned, putting volatile logs at extreme risk of deletion."
      },
      {
        label: "Activate the G7 24/7 Network via DOJ-OOC to request an urgent Preservation Order",
        hoursCost: 4,
        points: 25,
        isBest: true,
        feedback:
          "Spot on! The G7 24/7 Network provides a round-the-clock point of contact specifically for urgent cross-border evidence preservation—only 4 hours elapsed!"
      },
      {
        label: "Email the foreign ISP directly from a personal Gmail asking them to send the logs",
        hoursCost: 36,
        points: 0,
        isBest: false,
        feedback:
          "Rejected! Foreign ISPs cannot release subscriber data to informal personal emails; precious time (36 hours) is wasted without lawful authority."
      }
    ]
  },
  {
    id: "cb-2",
    stage: "Step 2 of 4 · International Legal Authority",
    headline: "Foreign Point of Contact Requests Treaty Basis",
    scenario:
      "The European 24/7 contact confirms they can freeze the volatile IP logs, and asks you to cite the international cybercrime treaty that harmonizes laws and enables international cooperation (which the Philippines joined as the 57th party in 2018).",
    choices: [
      {
        label: "The Budapest Convention on Cybercrime (alongside RA 10175)",
        hoursCost: 2,
        points: 25,
        isBest: true,
        feedback:
          "Correct! Signed in 2001 and in force since 2004, the Budapest Convention (joined by the Philippines in 2018 as the 57th party) underpins cross-border preservation and cooperation."
      },
      {
        label: "The 1988 Morris Worm Protocol",
        hoursCost: 18,
        points: 0,
        isBest: false,
        feedback:
          "Incorrect! The Morris Worm (1988) was a landmark historical worm, not an international treaty. Clarifying the treaty cost 18 hours."
      },
      {
        label: "Local Barangay Ordinance Only",
        hoursCost: 24,
        points: 0,
        isBest: false,
        feedback:
          "Incorrect! Local ordinances have no cross-border reach; international cybercrime cooperation relies on the Budapest Convention and national law (RA 10175)."
      }
    ]
  },
  {
    id: "cb-3",
    stage: "Step 3 of 4 · Philippine Inter-Agency Coordination",
    headline: "Coordinate Domestic Enforcement in the Philippines",
    scenario:
      "Under RA 10175, which Philippine office serves as the official 24/7 Point of Contact to issue preservation orders and coordinate domestic investigation with law enforcement?",
    choices: [
      {
        label: "DOJ Office of Cybercrime (DOJ-OOC), coordinating with PNP & NBI",
        hoursCost: 3,
        points: 25,
        isBest: true,
        feedback:
          "Correct! Under RA 10175, the DOJ-OOC acts as the Philippine 24/7 contact, issues preservation orders, and coordinates with the PNP and NBI."
      },
      {
        label: "Local Barangay Hall & City Treasurer's Office",
        hoursCost: 20,
        points: 0,
        isBest: false,
        feedback:
          "Incorrect! Under RA 10175, cybercrime international coordination is handled by the DOJ-OOC together with the PNP and NBI."
      }
    ]
  },
  {
    id: "cb-4",
    stage: "Step 4 of 4 · Securing Admissible Evidence for Court",
    headline: "Logs Frozen for 90 Days — What Is the Next Legal Step?",
    scenario:
      "Great news! The foreign ISP froze the connection logs so they won't auto-delete. Preservation only holds the data in place—it does not hand it over yet. How do you lawfully obtain the preserved logs for Philippine court prosecution?",
    choices: [
      {
        label: "Follow up with a formal MLAT request through DOJ-OOC to obtain the preserved data",
        hoursCost: 2,
        points: 25,
        isBest: true,
        feedback:
          "Exactly right! Urgent preservation via the G7 24/7 Network buys time so the slower, formal MLAT can legally deliver court-admissible evidence."
      },
      {
        label: "Stop here — preservation automatically sends the suspect's data to court",
        hoursCost: 15,
        points: 5,
        isBest: false,
        feedback:
          "Incomplete! Preservation only prevents deletion; a formal MLAT request is still needed to lawfully disclose and transfer the evidence for prosecution."
      }
    ]
  }
];

export default function ChapterOneSimulationsHub({
  userId = "guest-student",
  studentName = "Criminology Student",
  onAwardXP,
  onAwardBadge
}) {
  const [activeSimId, setActiveSimId] = useState(null); // null = Hub Grid | sim id = Active Simulation
  const [savedTick, setSavedTick] = useState(0);

  // Load saved best scores for all 4 simulations for this student
  const savedSimScores = useMemo(() => {
    void savedTick;
    return getStudentLessonAttempt(userId, SIM_LESSON_KEY) || {};
  }, [userId, savedTick]);

  const recordSimulationScore = async ({ simId, title, scorePct, xp, badgeName, details = {} }) => {
    const clamped = Math.max(0, Math.min(100, Math.round(scorePct)));
    const { isFirstCompletion } = await saveStudentActivityAttempt({
      userId,
      studentName,
      lessonKey: SIM_LESSON_KEY,
      lessonTitle: `Simulation: ${title}`,
      activityType: simId,
      answers: details,
      score: clamped,
      maxScore: 100,
      percentage: clamped,
      status: "completed"
    });
    setSavedTick((t) => t + 1);
    if (isFirstCompletion && onAwardXP && xp > 0) {
      onAwardXP(xp);
    }
    if (clamped >= 75 && onAwardBadge && badgeName) {
      onAwardBadge(badgeName);
    }
  };

  // =========================================================================
  // SIM 1 STATE: FIRST RESPONDER (5 SCENES + MINI-TERMINAL SHA-256)
  // =========================================================================
  const [frScene, setFrScene] = useState(1); // 1..5, 6 = final report
  const [frIntegrity, setFrIntegrity] = useState(100);
  const [frLog, setFrLog] = useState([]);
  const [frFeedback, setFrFeedback] = useState(null);
  const [frChatSeconds, setFrChatSeconds] = useState(90);
  const [frScene1Done, setFrScene1Done] = useState(false);
  const [frTaggedIds, setFrTaggedIds] = useState([]);
  const [frScene2Done, setFrScene2Done] = useState(false);
  const [frPreserveImg, setFrPreserveImg] = useState("");
  const [frPreserveCoc, setFrPreserveCoc] = useState("");
  const [frTerminalInput, setFrTerminalInput] = useState("");
  const [frTerminalOutput, setFrTerminalOutput] = useState([]);
  const [frHashVerified, setFrHashVerified] = useState(false);
  const [frScene3Done, setFrScene3Done] = useState(false);
  const [frArtifactLabels, setFrArtifactLabels] = useState({});
  const [frScene4Done, setFrScene4Done] = useState(false);
  const [frTriadPick, setFrTriadPick] = useState("");
  const [frProcessPick, setFrProcessPick] = useState("");

  // Ephemeral chat countdown ONLY during Scene 1 before securing
  useEffect(() => {
    if (activeSimId !== "sim-first-responder" || frScene !== 1 || frScene1Done) return undefined;
    const id = setInterval(() => {
      setFrChatSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeSimId, frScene, frScene1Done]);

  const resetFirstResponder = () => {
    setFrScene(1);
    setFrIntegrity(100);
    setFrLog([]);
    setFrFeedback(null);
    setFrChatSeconds(90);
    setFrScene1Done(false);
    setFrTaggedIds([]);
    setFrScene2Done(false);
    setFrPreserveImg("");
    setFrPreserveCoc("");
    setFrTerminalInput("");
    setFrTerminalOutput([]);
    setFrHashVerified(false);
    setFrScene3Done(false);
    setFrArtifactLabels({});
    setFrScene4Done(false);
    setFrTriadPick("");
    setFrProcessPick("");
  };

  // =========================================================================
  // SIM 2 STATE: CYBERCRIME BLOTTER DESK
  // =========================================================================
  const [blotterIdx, setBlotterIdx] = useState(0); // 0..4, 5 = finished
  const [blotterPicks, setBlotterPicks] = useState({}); // { raGroup, role, offender, motive }
  const [blotterChecked, setBlotterChecked] = useState(false);
  const [blotterScore, setBlotterScore] = useState(0);
  const [blotterResults, setBlotterResults] = useState([]);

  const resetBlotter = () => {
    setBlotterIdx(0);
    setBlotterPicks({});
    setBlotterChecked(false);
    setBlotterScore(0);
    setBlotterResults([]);
  };

  // =========================================================================
  // SIM 3 STATE: SCAM & MALWARE INSPECTOR
  // =========================================================================
  const [smIdx, setSmIdx] = useState(0); // 0..9, 10 = finished
  const [smSelectedOpt, setSmSelectedOpt] = useState(null);
  const [smScore, setSmScore] = useState(0);
  const [smHistory, setSmHistory] = useState([]);

  const resetScamMalware = () => {
    setSmIdx(0);
    setSmSelectedOpt(null);
    setSmScore(0);
    setSmHistory([]);
  };

  // =========================================================================
  // SIM 4 STATE: 72-HOUR CROSS-BORDER RACE
  // =========================================================================
  const [cbIdx, setCbIdx] = useState(0); // 0..3, 4 = finished
  const [cbHoursLeft, setCbHoursLeft] = useState(72);
  const [cbScore, setCbScore] = useState(0);
  const [cbSelectedChoice, setCbSelectedChoice] = useState(null);
  const [cbLog, setCbLog] = useState([]);

  const resetCrossBorder = () => {
    setCbIdx(0);
    setCbHoursLeft(72);
    setCbScore(0);
    setCbSelectedChoice(null);
    setCbLog([]);
  };

  const launchSimulation = (simId) => {
    if (simId === "sim-first-responder") resetFirstResponder();
    if (simId === "sim-blotter-desk") resetBlotter();
    if (simId === "sim-scam-malware") resetScamMalware();
    if (simId === "sim-cross-border") resetCrossBorder();
    setActiveSimId(simId);
  };

  // =========================================================================
  // HUB LANDING VIEW (4 SIMULATION CARDS)
  // =========================================================================
  if (!activeSimId) {
    const completedCount = SIMULATION_CATALOG.filter((s) => Boolean(savedSimScores[s.id])).length;
    const avgSimScore =
      completedCount > 0
        ? Math.round(
            SIMULATION_CATALOG.reduce(
              (sum, s) => sum + (savedSimScores[s.id] ? Number(savedSimScores[s.id].percentage || 0) : 0),
              0
            ) / completedCount
          )
        : null;

    return (
      <div className="space-y-5 p-4 sm:p-5">
        {/* Clean FSUU Deep Navy Header Banner */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[#002D62] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-sky-200">
              <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Chapter One · Interactive Cybercrime Simulations</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-serif tracking-tight">
              Hands-On Investigator Simulations
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
              Practice real cybercrime first-responder decisions, blotter classification, scam inspection, and cross-border evidence preservation—point-and-click, no coding needed.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-xs">
            <div>
              <div className="text-slate-300 text-[10.5px]">Completed</div>
              <div className="text-lg font-bold font-mono text-white">
                {completedCount} / {SIMULATION_CATALOG.length}
              </div>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div>
              <div className="text-slate-300 text-[10.5px]">Avg Score</div>
              <div className="text-lg font-bold font-mono text-[#DFCA95]">
                {avgSimScore !== null ? `${avgSimScore}%` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Chapter 1 Simulation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SIMULATION_CATALOG.map((sim, idx) => {
            const Icon = sim.icon;
            const attempt = savedSimScores[sim.id] || null;
            const bestPct = attempt ? Math.round(Number(attempt.percentage || 0)) : null;
            const rank = bestPct !== null ? getInvestigatorRank(bestPct) : null;

            return (
              <Card
                key={sim.id}
                className="p-5 bg-white border border-slate-200/90 hover:border-[#002D62] rounded-2xl shadow-xs transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#002D62]/10 text-[#002D62] flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                          Simulation {idx + 1} · {sim.estTime}
                        </span>
                        <h3 className="text-base font-bold text-[#002D62] leading-snug">
                          {sim.title}
                        </h3>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F7FB] text-[#002D62] text-[10.5px] font-bold shrink-0">
                      +{sim.xp} XP
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{sim.description}</p>

                  <div className="text-[11px] font-medium text-slate-500 bg-[#FAFBFD] border border-slate-100 rounded-lg px-3 py-1.5">
                    {sim.topics}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {bestPct !== null ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {bestPct}%
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rank.color}`}>
                        {rank.label}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium">{sim.badge}</span>
                  )}

                  <button
                    type="button"
                    onClick={() => launchSimulation(sim.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{bestPct !== null ? "Play Again" : "Start Simulation"}</span>
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SIMULATION 1: DIGITAL EVIDENCE FIRST RESPONDER (5 SCENES + MINI-TERMINAL)
  // =========================================================================
  if (activeSimId === "sim-first-responder") {
    const deductIntegrity = (amount, entry) => {
      setFrIntegrity((prev) => Math.max(0, prev - amount));
      setFrLog((prev) => [...prev, entry]);
    };

    const handleScene1Choice = (choice) => {
      if (frScene1Done) return;
      const expiredPenalty = frChatSeconds === 0 ? 10 : 0;

      if (choice.isCorrect) {
        if (expiredPenalty > 0) {
          deductIntegrity(expiredPenalty, {
            scene: "Scene 1 (Secure)",
            ok: false,
            text: "Secured properly, but the live ephemeral chat expired before photographing (-10 pts)."
          });
        } else {
          setFrLog((prev) => [
            ...prev,
            {
              scene: "Scene 1 (Secure)",
              ok: true,
              text: "Preserved volatile laptop session and recorded witness testimony for ephemeral chat."
            }
          ]);
        }
        setFrFeedback({ type: "success", text: choice.feedback });
        setFrScene1Done(true);
      } else {
        deductIntegrity(choice.penalty, {
          scene: "Scene 1 (Secure)",
          ok: false,
          text: `${choice.shortLabel} (-${choice.penalty} pts)`
        });
        setFrFeedback({ type: "error", text: choice.feedback });
      }
    };

    const handleToggleDeskTag = (id) => {
      if (frScene2Done) return;
      setFrTaggedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleSubmitScene2 = () => {
      if (frScene2Done) return;
      let penalty = 0;
      const notes = [];
      DESK_ITEMS.forEach((item) => {
        const picked = frTaggedIds.includes(item.id);
        if (item.isEvidence && !picked) {
          penalty += 5;
          notes.push(`Missed ${item.name}`);
        } else if (!item.isEvidence && picked) {
          penalty += 5;
          notes.push(`Tagged irrelevant item (${item.name})`);
        }
      });

      if (penalty === 0) {
        setFrLog((prev) => [
          ...prev,
          {
            scene: "Scene 2 (Identify)",
            ok: true,
            text: "Correctly tagged all 4 digital witnesses (Laptop, Phone, USB, Router) and ignored non-digital clutter."
          }
        ]);
        setFrFeedback({
          type: "success",
          text: "Excellent! Digital Investigative Analysis treats digital devices and logs as digital witnesses."
        });
      } else {
        deductIntegrity(penalty, {
          scene: "Scene 2 (Identify)",
          ok: false,
          text: `${notes.join("; ")} (-${penalty} pts)`
        });
        setFrFeedback({
          type: "error",
          text: `You lost ${penalty} integrity pts (${notes.join(", ")}). Remember to tag all devices storing latent or network evidence.`
        });
      }
      setFrScene2Done(true);
    };

    const runMiniTerminalCmd = (rawCmd) => {
      const cmd = rawCmd.trim();
      if (!cmd) return;
      const lower = cmd.toLowerCase();
      if (lower.includes("sha256sum") && lower.includes("usb")) {
        setFrTerminalOutput((prev) => [
          ...prev,
          { cmd, out: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08  usb_image.dd\n[OK] Forensic SHA-256 fingerprint verified and logged to Chain of Custody." }
        ]);
        setFrHashVerified(true);
      } else if (lower === "ls" || lower === "ls -la") {
        setFrTerminalOutput((prev) => [
          ...prev,
          { cmd, out: "usb_image.dd   ram_capture.raw   chain_of_custody.log" }
        ]);
      } else if (lower === "help") {
        setFrTerminalOutput((prev) => [
          ...prev,
          { cmd, out: "Try running: sha256sum usb_image.dd  (or click the 1-Click Hash button above)" }
        ]);
      } else {
        setFrTerminalOutput((prev) => [
          ...prev,
          { cmd, out: `Hint: Run "sha256sum usb_image.dd" to generate the forensic integrity hash.` }
        ]);
      }
      setFrTerminalInput("");
    };

    const handleSubmitScene3 = () => {
      if (frScene3Done || !frPreserveImg || !frPreserveCoc || !frHashVerified) return;
      let penalty = 0;
      const issues = [];
      if (frPreserveImg !== "write-blocker") {
        penalty += 15;
        issues.push("Copying files directly alters timestamps");
      }
      if (frPreserveCoc !== "full-log") {
        penalty += 15;
        issues.push("Incomplete Chain of Custody log risks court inadmissibility");
      }

      if (penalty === 0) {
        setFrLog((prev) => [
          ...prev,
          {
            scene: "Scene 3 (Preserve)",
            ok: true,
            text: "Used write-blocker imaging, verified SHA-256 hash in terminal, and sealed full Chain of Custody."
          }
        ]);
        setFrFeedback({
          type: "success",
          text: "Evidence preserved cleanly! Write-blocking + SHA-256 hash + complete custodian log prove integrity in court."
        });
      } else {
        deductIntegrity(penalty, {
          scene: "Scene 3 (Preserve)",
          ok: false,
          text: `${issues.join("; ")} (-${penalty} pts)`
        });
        setFrFeedback({
          type: "error",
          text: `Deduction of ${penalty} pts: ${issues.join(". ")}.`
        });
      }
      setFrScene3Done(true);
    };

    const handleSubmitScene4 = () => {
      if (frScene4Done) return;
      let penalty = 0;
      ARTIFACT_ITEMS.forEach((art) => {
        if (frArtifactLabels[art.id] !== art.correct) penalty += 5;
      });
      if (penalty === 0) {
        setFrLog((prev) => [
          ...prev,
          {
            scene: "Scene 4 (Analyze)",
            ok: true,
            text: "Accurately separated inculpatory vs. exculpatory artifacts and corroborated the remote login log."
          }
        ]);
        setFrFeedback({
          type: "success",
          text: "Sharp analysis! Notice how the CCTV clip looked exculpatory until corroborated with the Remote Desktop login log."
        });
      } else {
        deductIntegrity(penalty, {
          scene: "Scene 4 (Analyze)",
          ok: false,
          text: `Misclassified ${penalty / 5} artifact(s) (-${penalty} pts)`
        });
        setFrFeedback({
          type: "error",
          text: `${penalty} pts deducted. Review each artifact's explanation below—always corroborate conflicting digital witnesses.`
        });
      }
      setFrScene4Done(true);
    };

    const handleFinishScene5 = async () => {
      let finalScore = frIntegrity;
      const notes = [];
      if (frTriadPick !== "dfi") {
        finalScore = Math.max(0, finalScore - 10);
        notes.push("Forensic Triad pillar should be Digital Forensic Investigation (-10 pts)");
      }
      if (frProcessPick !== "scientific") {
        finalScore = Math.max(0, finalScore - 10);
        notes.push("Computer forensics follows the full scientific sequence through documentation & presentation (-10 pts)");
      }
      setFrIntegrity(finalScore);
      setFrLog((prev) => [
        ...prev,
        notes.length === 0
          ? {
              scene: "Scene 5 (Report)",
              ok: true,
              text: "Selected Digital Forensic Investigation pillar and full court-admissible reporting sequence."
            }
          : { scene: "Scene 5 (Report)", ok: false, text: notes.join("; ") }
      ]);
      setFrFeedback(null);
      setFrScene(6);
      await recordSimulationScore({
        simId: "sim-first-responder",
        title: "First Responder: Crime Scene Desk",
        scorePct: finalScore,
        xp: 50,
        badgeName: "Digital First Responder",
        details: { finalScore, scenesCompleted: 5 }
      });
    };

    const rank = getInvestigatorRank(frIntegrity);

    return (
      <div className="space-y-4 p-4 sm:p-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveSimId(null)}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#002D62] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" /> All Simulations
          </button>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-[#002D62]">
              {frScene <= 5 ? `Scene ${frScene} of 5` : "Case Complete"}
            </span>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F7FB] border border-slate-200 text-xs">
              <Shield className="h-3.5 w-3.5 text-[#002D62]" />
              <span className="font-semibold text-slate-600">Integrity:</span>
              <span
                className={`font-mono font-bold ${
                  frIntegrity >= 80
                    ? "text-emerald-700"
                    : frIntegrity >= 60
                    ? "text-amber-700"
                    : "text-rose-600"
                }`}
              >
                {frIntegrity}/100
              </span>
            </div>
          </div>
        </div>

        <Progress
          value={frScene <= 5 ? ((frScene - 1) / 5) * 100 + 10 : 100}
          className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
        />

        {/* SCENE 1: SECURE THE SCENE */}
        {frScene === 1 && (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Scene 1 · Secure the Scene
                </span>
                <h2 className="text-lg font-bold text-[#002D62] font-serif mt-0.5">
                  Workplace Payroll Fraud — Suspect&apos;s Desk
                </h2>
              </div>
              <div
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-1.5 ${
                  frChatSeconds <= 20
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>
                  Ephemeral Chat: {Math.floor(frChatSeconds / 60)}:
                  {String(frChatSeconds % 60).padStart(2, "0")}
                </span>
              </div>
            </div>

            {/* Visual Crime Scene Desk Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200/80 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#002D62]">
                  <Laptop className="h-4 w-4" /> Running Laptop
                </div>
                <p className="text-[11.5px] text-slate-600">
                  Still powered ON with payroll dashboard &amp; active network session open.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Smartphone className="h-4 w-4" /> Disappearing Live Chat
                </div>
                <p className="text-[11.5px] text-amber-900/80">
                  Incoming message: <em>&ldquo;Transfer confirmed. Delete the spreadsheet now.&rdquo;</em>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200/80 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#002D62]">
                  <UserCheck className="h-4 w-4" /> Office Manager (Witness)
                </div>
                <p className="text-[11.5px] text-slate-600">
                  Standing right beside you and saw the chat appear on screen.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-700">
                What is your FIRST action as Digital Evidence First Responder?
              </div>
              {[
                {
                  id: "unplug",
                  shortLabel: "Unplugged running laptop",
                  label: "Unplug the laptop power cable immediately to stop the suspect.",
                  isCorrect: false,
                  penalty: 25,
                  feedback:
                    "Contamination! Shutting off a running computer destroys volatile RAM and active latent session artifacts. Try another action."
                },
                {
                  id: "scroll",
                  shortLabel: "Touched suspect's phone chat",
                  label: "Pick up the phone and scroll upward to read older messages.",
                  isCorrect: false,
                  penalty: 20,
                  feedback:
                    "Evidence altered! Interacting with the live chat modifies read timestamps and can trigger auto-deletion. Try another action."
                },
                {
                  id: "witness-photo",
                  shortLabel: "Photographed screen & recorded witness testimony",
                  label:
                    "Photograph the live screen without touching apps, record the Office Manager's witness testimony (Rules on Electronic Evidence), and leave the laptop ON for trained volatile capture.",
                  isCorrect: true,
                  penalty: 0,
                  feedback:
                    "Correct! Under the Philippine Rules on Electronic Evidence, ephemeral communications (live chats/calls) are proven through witness testimony, and keeping the laptop powered preserves volatile evidence."
                },
                {
                  id: "copy-personal",
                  shortLabel: "Copied files to personal USB",
                  label: "Plug in your personal flash drive and drag-and-drop the payroll folder.",
                  isCorrect: false,
                  penalty: 25,
                  feedback:
                    "Chain of Custody broken! Connecting an unsterilized personal drive alters file timestamps and contaminates the suspect machine."
                }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={frScene1Done}
                  onClick={() => handleScene1Choice(opt)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer ${
                    frScene1Done && opt.isCorrect
                      ? "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold"
                      : "bg-[#F4F7FB] hover:bg-[#E7EEF8] border-transparent text-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {frFeedback && (
              <div
                className={`p-3.5 rounded-xl text-xs leading-relaxed border flex items-start gap-2 ${
                  frFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                {frFeedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{frFeedback.text}</span>
              </div>
            )}

            {frScene1Done && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => {
                    setFrFeedback(null);
                    setFrScene(2);
                  }}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>Proceed to Scene 2: Identify</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* SCENE 2: IDENTIFY DIGITAL WITNESSES */}
        {frScene === 2 && (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Scene 2 · Identify Digital Witnesses
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif mt-0.5">
                Select Every Item That Could Hold Digital Evidence
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Click all devices or artifacts that act as digital witnesses. Leave irrelevant desk clutter untagged.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DESK_ITEMS.map((item) => {
                const Icon = item.icon;
                const tagged = frTaggedIds.includes(item.id);
                let style = tagged
                  ? "bg-[#002D62]/[0.07] border-[#002D62] ring-1 ring-[#002D62]"
                  : "bg-[#FAFBFD] border-slate-200 hover:border-[#002D62]/50";
                if (frScene2Done) {
                  if (item.isEvidence && tagged) style = "bg-emerald-50 border-emerald-500";
                  else if (item.isEvidence && !tagged) style = "bg-amber-50 border-amber-400";
                  else if (!item.isEvidence && tagged) style = "bg-rose-50 border-rose-400";
                  else style = "bg-slate-50 border-slate-200 opacity-65";
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={frScene2Done}
                    onClick={() => handleToggleDeskTag(item.id)}
                    className={`text-left p-4 rounded-xl border transition-all space-y-1.5 cursor-pointer ${style}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="h-5 w-5 text-[#002D62]" />
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          tagged ? "bg-[#002D62] text-white" : "bg-slate-200/70 text-slate-500"
                        }`}
                      >
                        {tagged ? "Tagged ✓" : "Tap to tag"}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500 leading-snug">{item.detail}</div>
                    {frScene2Done && (
                      <div className="text-[10.5px] font-medium text-slate-700 pt-1 border-t border-slate-200/70">
                        {item.reason}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {frFeedback && (
              <div
                className={`p-3.5 rounded-xl text-xs border ${
                  frFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-amber-50 border-amber-200 text-amber-950"
                }`}
              >
                {frFeedback.text}
              </div>
            )}

            <div className="flex justify-end">
              {!frScene2Done ? (
                <Button
                  type="button"
                  disabled={frTaggedIds.length === 0}
                  onClick={handleSubmitScene2}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold cursor-pointer"
                >
                  Confirm Tagged Evidence ({frTaggedIds.length})
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setFrFeedback(null);
                    setFrScene(3);
                  }}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>Proceed to Scene 3: Preserve</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* SCENE 3: PRESERVE & CHAIN OF CUSTODY (WITH GUIDED MINI-TERMINAL SHA-256!) */}
        {frScene === 3 && (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Scene 3 · Preserve &amp; Chain of Custody
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif mt-0.5">
                Seal the USB Drive &amp; Verify Hash Integrity
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">1. Choose Acquisition Method</div>
                {[
                  {
                    id: "write-blocker",
                    label: "Connect through a hardware write-blocker and capture a forensic bit-stream image"
                  },
                  {
                    id: "copy-paste",
                    label: "Open the USB in File Explorer and copy-paste the files to your desktop"
                  }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={frScene3Done}
                    onClick={() => setFrPreserveImg(opt.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      frPreserveImg === opt.id
                        ? "bg-[#002D62]/[0.07] border-[#002D62] font-semibold text-[#002D62]"
                        : "bg-[#FAFBFD] border-slate-200 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">2. Chain of Custody Log</div>
                {[
                  {
                    id: "full-log",
                    label: "Log Exhibit ID, Date/Time, Collecting Officer, SHA-256 hash, and every handoff"
                  },
                  {
                    id: "sticky-only",
                    label: "Put the USB in a plastic bag with just the suspect's name on a sticky note"
                  }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={frScene3Done}
                    onClick={() => setFrPreserveCoc(opt.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      frPreserveCoc === opt.id
                        ? "bg-[#002D62]/[0.07] border-[#002D62] font-semibold text-[#002D62]"
                        : "bg-[#FAFBFD] border-slate-200 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guided Hybrid Mini-Terminal Step */}
            <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 text-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
                  <TerminalIcon className="h-4 w-4" />
                  <span>3. Guided Forensic Hash Verification (Terminal Step)</span>
                </div>
                {!frHashVerified ? (
                  <button
                    type="button"
                    onClick={() => runMiniTerminalCmd("sha256sum usb_image.dd")}
                    className="px-3 py-1 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    1-Click Run: sha256sum usb_image.dd
                  </button>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-mono font-bold">
                    HASH VERIFIED ✓
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-400">
                Non-tech friendly: click the cyan button above—or type <code className="text-cyan-300">sha256sum usb_image.dd</code> below and press Enter—to seal the evidence fingerprint.
              </p>

              {frTerminalOutput.length > 0 && (
                <div className="space-y-2 font-mono text-[11.5px] bg-black/40 rounded-lg p-3 max-h-36 overflow-y-auto">
                  {frTerminalOutput.map((line, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="text-cyan-400">
                        student@fsuu-forensics:/evidence$ <span className="text-white">{line.cmd}</span>
                      </div>
                      <div className="text-emerald-300 whitespace-pre-line">{line.out}</div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runMiniTerminalCmd(frTerminalInput);
                }}
                className="flex items-center gap-2 font-mono text-xs"
              >
                <span className="text-cyan-400 shrink-0">$</span>
                <input
                  type="text"
                  value={frTerminalInput}
                  onChange={(e) => setFrTerminalInput(e.target.value)}
                  placeholder="Type: sha256sum usb_image.dd"
                  className="flex-1 bg-transparent text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] cursor-pointer"
                >
                  Run
                </button>
              </form>
            </div>

            {frFeedback && (
              <div
                className={`p-3.5 rounded-xl text-xs border ${
                  frFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-amber-50 border-amber-200 text-amber-950"
                }`}
              >
                {frFeedback.text}
              </div>
            )}

            <div className="flex justify-end">
              {!frScene3Done ? (
                <Button
                  type="button"
                  disabled={!frPreserveImg || !frPreserveCoc || !frHashVerified}
                  onClick={handleSubmitScene3}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold cursor-pointer disabled:opacity-45"
                >
                  Seal Chain of Custody
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setFrFeedback(null);
                    setFrScene(4);
                  }}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>Proceed to Scene 4: Analyze</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* SCENE 4: ANALYZE & CORROBORATE */}
        {frScene === 4 && (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Scene 4 · Analyze &amp; Corroborate
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif mt-0.5">
                Classify Each Finding: Inculpatory vs. Exculpatory
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                <strong>Inculpatory</strong> evidence points toward guilt; <strong>Exculpatory</strong> evidence points away from guilt or clears a suspect.
              </p>
            </div>

            <div className="space-y-3">
              {ARTIFACT_ITEMS.map((art) => {
                const chosen = frArtifactLabels[art.id];
                const isRight = frScene4Done && chosen === art.correct;
                return (
                  <div
                    key={art.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      frScene4Done
                        ? isRight
                          ? "bg-emerald-50/70 border-emerald-300"
                          : "bg-rose-50/70 border-rose-300"
                        : "bg-[#FAFBFD] border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-[#002D62]">{art.title}</div>
                        <div className="text-xs text-slate-600">{art.detail}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {["inculpatory", "exculpatory"].map((val) => (
                          <button
                            key={val}
                            type="button"
                            disabled={frScene4Done}
                            onClick={() =>
                              setFrArtifactLabels((prev) => ({ ...prev, [art.id]: val }))
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                              chosen === val
                                ? "bg-[#002D62] text-white"
                                : "bg-white border border-slate-200 text-slate-600 hover:border-[#002D62]"
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>
                    {frScene4Done && (
                      <div className="text-[11px] font-medium text-slate-700 pt-2 border-t border-slate-200/70">
                        {art.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {frFeedback && (
              <div
                className={`p-3.5 rounded-xl text-xs border ${
                  frFeedback.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-amber-50 border-amber-200 text-amber-950"
                }`}
              >
                {frFeedback.text}
              </div>
            )}

            <div className="flex justify-end">
              {!frScene4Done ? (
                <Button
                  type="button"
                  disabled={Object.keys(frArtifactLabels).length < ARTIFACT_ITEMS.length}
                  onClick={handleSubmitScene4}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold cursor-pointer disabled:opacity-45"
                >
                  Submit Analysis
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setFrFeedback(null);
                    setFrScene(5);
                  }}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>Proceed to Scene 5: Report</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* SCENE 5: REPORT & FORENSIC TRIAD */}
        {frScene === 5 && (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Scene 5 · Documentation &amp; Court Presentation
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif mt-0.5">
                Finalize Your Forensic Report
              </h2>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  1. Which pillar of the Forensic Triad covers this post-incident evidence recovery &amp; analysis?
                </div>
                {[
                  { id: "vuln", label: "Vulnerability & Threat Assessment" },
                  { id: "ids", label: "Network Intrusion Detection & Incident Response" },
                  { id: "dfi", label: "Digital Forensic Investigation" }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrTriadPick(opt.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      frTriadPick === opt.id
                        ? "bg-[#002D62]/[0.07] border-[#002D62] font-semibold text-[#002D62]"
                        : "bg-[#FAFBFD] border-slate-200 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  2. Which complete scientific sequence makes your digital evidence report admissible in court?
                </div>
                {[
                  {
                    id: "scientific",
                    label: "Preserve → Collect → Validate → Identify → Analyze → Interpret → Document → Present"
                  },
                  {
                    id: "informal",
                    label: "Open Files → Screenshot Only → Delete Suspicious Files → Verbally Tell Manager"
                  }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrProcessPick(opt.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      frProcessPick === opt.id
                        ? "bg-[#002D62]/[0.07] border-[#002D62] font-semibold text-[#002D62]"
                        : "bg-[#FAFBFD] border-slate-200 text-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                disabled={!frTriadPick || !frProcessPick}
                onClick={handleFinishScene5}
                className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-6 h-9 text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Check className="h-4 w-4" />
                <span>Submit Final Forensic Report</span>
              </Button>
            </div>
          </Card>
        )}

        {/* FINAL REPORT CARD */}
        {frScene === 6 && (
          <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-[#002D62] text-white font-mono text-lg font-bold flex items-center justify-center shrink-0">
                  {frIntegrity}%
                </div>
                <div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${rank.color}`}>
                    {rank.label}
                  </span>
                  <h2 className="text-lg font-bold text-[#002D62] font-serif mt-1">
                    Case Report Submitted &amp; Saved
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your score has been synced to your Assessments &amp; Classwork record.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#002D62]">Scene-by-Scene Review</div>
              {frLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl text-xs flex items-start gap-2.5 border ${
                    entry.ok
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                      : "bg-amber-50/80 border-amber-200 text-amber-950"
                  }`}
                >
                  {entry.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-bold">{entry.scene}:</span> {entry.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={resetFirstResponder}
                className="rounded-full h-9 px-4 text-xs font-semibold text-[#002D62] border-slate-200 gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Play Again
              </Button>
              <Button
                type="button"
                onClick={() => setActiveSimId(null)}
                className="rounded-full h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
              >
                Back to Simulations
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // =========================================================================
  // SIMULATION 2: CYBERCRIME BLOTTER DESK
  // =========================================================================
  if (activeSimId === "sim-blotter-desk") {
    const isFinished = blotterIdx >= BLOTTER_CASES.length;
    const currentCase = BLOTTER_CASES[blotterIdx];

    const handleCheckCase = () => {
      if (!currentCase || blotterChecked) return;
      let earned = 0;
      ["raGroup", "role", "offender", "motive"].forEach((k) => {
        if (blotterPicks[k] === currentCase.correct[k]) earned += 5;
      });
      setBlotterScore((prev) => prev + earned);
      setBlotterResults((prev) => [
        ...prev,
        { docket: currentCase.docket, title: currentCase.title, earned }
      ]);
      setBlotterChecked(true);
    };

    const handleNextCase = async () => {
      const next = blotterIdx + 1;
      setBlotterIdx(next);
      setBlotterPicks({});
      setBlotterChecked(false);
      if (next >= BLOTTER_CASES.length) {
        await recordSimulationScore({
          simId: "sim-blotter-desk",
          title: "Cybercrime Blotter Desk",
          scorePct: blotterScore,
          xp: 40,
          badgeName: "Cybercrime Case Classifier",
          details: { score: blotterScore, cases: BLOTTER_CASES.length }
        });
      }
    };

    const allPicked =
      blotterPicks.raGroup && blotterPicks.role && blotterPicks.offender && blotterPicks.motive;

    return (
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveSimId(null)}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#002D62] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" /> All Simulations
          </button>
          <span className="text-xs font-bold text-[#002D62]">
            {isFinished
              ? `Final Score: ${blotterScore}/100`
              : `Case ${blotterIdx + 1} of ${BLOTTER_CASES.length} · Score: ${blotterScore}/100`}
          </span>
        </div>

        <Progress
          value={isFinished ? 100 : ((blotterIdx + 1) / BLOTTER_CASES.length) * 100}
          className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
        />

        {!isFinished ? (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div className="space-y-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#002D62]/10 text-[#002D62] text-[10.5px] font-mono font-bold">
                {currentCase.docket}
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif">{currentCase.title}</h2>
              <p className="text-sm text-slate-700 leading-relaxed bg-[#FAFBFD] p-4 rounded-xl border border-slate-200/80">
                {currentCase.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: "raGroup", label: "1. RA 10175 Offense Group" },
                { key: "role", label: "2. Role of the Computer" },
                { key: "offender", label: "3. Offender Tier" },
                { key: "motive", label: "4. Primary Motivation" }
              ].map((group) => (
                <div key={group.key} className="space-y-2">
                  <div className="text-xs font-bold text-slate-800">{group.label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOTTER_OPTIONS[group.key].map((opt) => {
                      const chosen = blotterPicks[group.key] === opt;
                      const isAns = currentCase.correct[group.key] === opt;
                      let style = chosen
                        ? "bg-[#002D62] text-white"
                        : "bg-[#F1F3F7] hover:bg-[#E7ECF4] text-slate-700";
                      if (blotterChecked) {
                        if (isAns) style = "bg-emerald-600 text-white";
                        else if (chosen && !isAns) style = "bg-rose-500 text-white";
                        else style = "bg-slate-100 text-slate-400";
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={blotterChecked}
                          onClick={() =>
                            setBlotterPicks((prev) => ({ ...prev, [group.key]: opt }))
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {blotterChecked && (
              <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-[#002D62]">Textbook Note:</strong> {currentCase.explanation}
              </div>
            )}

            <div className="flex justify-end">
              {!blotterChecked ? (
                <Button
                  type="button"
                  disabled={!allPicked}
                  onClick={handleCheckCase}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold cursor-pointer disabled:opacity-45"
                >
                  Stamp Case Classification
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleNextCase}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>
                    {blotterIdx === BLOTTER_CASES.length - 1 ? "Finish Blotter Desk" : "Next Case"}
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-[#002D62] text-white font-mono text-lg font-bold flex items-center justify-center shrink-0">
                {blotterScore}%
              </div>
              <div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    getInvestigatorRank(blotterScore).color
                  }`}
                >
                  {getInvestigatorRank(blotterScore).label}
                </span>
                <h2 className="text-lg font-bold text-[#002D62] font-serif mt-1">
                  All 5 Blotter Dockets Classified
                </h2>
              </div>
            </div>

            <div className="space-y-1.5">
              {blotterResults.map((r, i) => (
                <div
                  key={i}
                  className="px-4 py-2.5 rounded-xl bg-[#FAFBFD] border border-slate-200/70 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-slate-800">
                    {r.docket}: {r.title}
                  </span>
                  <span className="font-mono font-bold text-[#002D62]">{r.earned} / 20 pts</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={resetBlotter}
                className="rounded-full h-9 px-4 text-xs font-semibold text-[#002D62] border-slate-200 gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Play Again
              </Button>
              <Button
                type="button"
                onClick={() => setActiveSimId(null)}
                className="rounded-full h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
              >
                Back to Simulations
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // =========================================================================
  // SIMULATION 3: SCAM & MALWARE INSPECTOR
  // =========================================================================
  if (activeSimId === "sim-scam-malware") {
    const isFinished = smIdx >= SCAM_MALWARE_ITEMS.length;
    const item = SCAM_MALWARE_ITEMS[smIdx];

    const handlePickSm = (optIdx) => {
      if (smSelectedOpt !== null || !item) return;
      const isCorrect = optIdx === item.correctIndex;
      setSmSelectedOpt(optIdx);
      if (isCorrect) setSmScore((prev) => prev + 10);
      setSmHistory((prev) => [
        ...prev,
        {
          label: item.subject || item.headline || item.realUrl,
          ok: isCorrect,
          correctAnswer: item.options[item.correctIndex]
        }
      ]);
    };

    const handleNextSm = async () => {
      const next = smIdx + 1;
      setSmIdx(next);
      setSmSelectedOpt(null);
      if (next >= SCAM_MALWARE_ITEMS.length) {
        await recordSimulationScore({
          simId: "sim-scam-malware",
          title: "Scam & Malware Inspector",
          scorePct: smScore,
          xp: 40,
          badgeName: "Threat & Phishing Spotter",
          details: { score: smScore, total: 100 }
        });
      }
    };

    return (
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveSimId(null)}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#002D62] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" /> All Simulations
          </button>
          <span className="text-xs font-bold text-[#002D62]">
            {isFinished
              ? `Final Score: ${smScore}/100`
              : `Alert ${smIdx + 1} of ${SCAM_MALWARE_ITEMS.length} · Score: ${smScore}/100`}
          </span>
        </div>

        <Progress
          value={isFinished ? 100 : ((smIdx + 1) / SCAM_MALWARE_ITEMS.length) * 100}
          className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
        />

        {!isFinished ? (
          <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <span className="px-2.5 py-0.5 rounded-full bg-[#002D62]/10 text-[#002D62] text-[10.5px] font-bold">
              {item.part}
            </span>

            {/* Visual Mock Artifact */}
            {item.kind === "email" && (
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-[#FAFBFD]">
                <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 text-xs space-y-0.5">
                  <div>
                    <span className="text-slate-500 font-semibold">From:</span>{" "}
                    <span className="font-mono text-rose-700 font-semibold">{item.from}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold">Subject:</span>{" "}
                    <span className="font-bold text-slate-900">{item.subject}</span>
                  </div>
                </div>
                <div className="p-4 text-sm text-slate-700 leading-relaxed">{item.body}</div>
              </div>
            )}

            {item.kind === "browser-floating" && (
              <div className="rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                <div className="px-3 py-2 bg-slate-200 flex items-center gap-2 text-xs font-mono">
                  <Lock className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="bg-white px-2.5 py-0.5 rounded flex-1 text-slate-700 truncate">
                    {item.realUrl}
                  </span>
                </div>
                <div className="p-5 relative bg-white space-y-3">
                  <div className="max-w-sm mx-auto p-4 rounded-xl border-2 border-rose-400 bg-rose-50/70 shadow-md space-y-1.5 text-center">
                    <div className="text-xs font-bold text-rose-800">{item.popupText}</div>
                    <div className="h-7 rounded bg-white border border-slate-300 text-[11px] text-slate-400 flex items-center px-2">
                      Enter PIN &amp; OTP...
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 text-center">{item.body}</p>
                </div>
              </div>
            )}

            {(item.kind === "alert" || item.kind === "malware") && (
              <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#002D62]">
                  {item.kind === "malware" ? (
                    <Bug className="h-4 w-4 text-rose-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  )}
                  <span>{item.headline}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{item.body}</p>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-sm font-bold text-slate-900">{item.question}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {item.options.map((opt, optIdx) => {
                  const chosen = smSelectedOpt === optIdx;
                  const isAns = optIdx === item.correctIndex;
                  let style = "bg-[#F1F3F7] hover:bg-[#E7ECF4] border-transparent text-slate-800";
                  if (smSelectedOpt !== null) {
                    if (isAns) style = "bg-emerald-50 border-emerald-500 text-emerald-950 font-bold";
                    else if (chosen) style = "bg-rose-50 border-rose-400 text-rose-900";
                    else style = "bg-slate-50 border-transparent text-slate-400";
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={smSelectedOpt !== null}
                      onClick={() => handlePickSm(optIdx)}
                      className={`px-4 py-3 rounded-xl border text-left text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer ${style}`}
                    >
                      <span>{opt}</span>
                      {smSelectedOpt !== null && isAns && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                      {smSelectedOpt !== null && chosen && !isAns && (
                        <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {smSelectedOpt !== null && (
              <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-[#002D62]">Explanation:</strong> {item.explanation}
              </div>
            )}

            {smSelectedOpt !== null && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleNextSm}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
                >
                  <span>
                    {smIdx === SCAM_MALWARE_ITEMS.length - 1 ? "See Final Score" : "Next Alert"}
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-[#002D62] text-white font-mono text-lg font-bold flex items-center justify-center shrink-0">
                {smScore}%
              </div>
              <div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    getInvestigatorRank(smScore).color
                  }`}
                >
                  {getInvestigatorRank(smScore).label}
                </span>
                <h2 className="text-lg font-bold text-[#002D62] font-serif mt-1">
                  Scam &amp; Malware Inspection Complete
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {smHistory.map((h, i) => (
                <div
                  key={i}
                  className="px-3.5 py-2 rounded-xl bg-[#FAFBFD] border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate font-medium text-slate-700">{h.correctAnswer}</span>
                  {h.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={resetScamMalware}
                className="rounded-full h-9 px-4 text-xs font-semibold text-[#002D62] border-slate-200 gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Play Again
              </Button>
              <Button
                type="button"
                onClick={() => setActiveSimId(null)}
                className="rounded-full h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
              >
                Back to Simulations
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // =========================================================================
  // SIMULATION 4: 72-HOUR CROSS-BORDER PRESERVATION RACE
  // =========================================================================
  const cbFinished = cbIdx >= CROSS_BORDER_ROUNDS.length;
  const cbRound = CROSS_BORDER_ROUNDS[cbIdx];

  const handlePickCbChoice = (choice) => {
    if (cbSelectedChoice) return;
    setCbSelectedChoice(choice);
    setCbHoursLeft((prev) => Math.max(0, prev - choice.hoursCost));
    setCbScore((prev) => prev + choice.points);
    setCbLog((prev) => [
      ...prev,
      {
        stage: cbRound.stage,
        ok: choice.isBest,
        hoursCost: choice.hoursCost,
        feedback: choice.feedback
      }
    ]);
  };

  const handleNextCb = async () => {
    const next = cbIdx + 1;
    setCbIdx(next);
    setCbSelectedChoice(null);
    if (next >= CROSS_BORDER_ROUNDS.length) {
      await recordSimulationScore({
        simId: "sim-cross-border",
        title: "72-Hour Cross-Border Race",
        scorePct: cbScore,
        xp: 40,
        badgeName: "Cross-Border Cyber Coordinator",
        details: { score: cbScore, hoursRemaining: cbHoursLeft }
      });
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveSimId(null)}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#002D62] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" /> All Simulations
        </button>

        <div
          className={`px-3.5 py-1.5 rounded-full border text-xs font-mono font-bold inline-flex items-center gap-1.5 ${
            cbHoursLeft === 0
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : cbHoursLeft <= 24
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>ISP Log Clock: {cbHoursLeft}h / 72h remaining</span>
        </div>
      </div>

      <Progress
        value={(cbHoursLeft / 72) * 100}
        className={`h-2 bg-slate-100 ${
          cbHoursLeft <= 20 ? "[&>div]:bg-rose-600" : "[&>div]:bg-[#002D62]"
        }`}
      />

      {!cbFinished ? (
        <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {cbRound.stage}
            </span>
            <h2 className="text-lg font-bold text-[#002D62] font-serif">{cbRound.headline}</h2>
            <p className="text-sm text-slate-700 leading-relaxed pt-1">{cbRound.scenario}</p>
          </div>

          <div className="space-y-2.5">
            {cbRound.choices.map((choice, idx) => {
              const isPicked = cbSelectedChoice === choice;
              let style = "bg-[#F1F3F7] hover:bg-[#E7ECF4] border-transparent text-slate-800";
              if (cbSelectedChoice) {
                if (choice.isBest) style = "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold";
                else if (isPicked) style = "bg-rose-50 border-rose-400 text-rose-900";
                else style = "bg-slate-50 border-transparent text-slate-400";
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(cbSelectedChoice)}
                  onClick={() => handlePickCbChoice(choice)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 transition-all cursor-pointer ${style}`}
                >
                  <span>{choice.label}</span>
                  {cbSelectedChoice && (
                    <span className="font-mono text-[11px] font-bold shrink-0">
                      -{choice.hoursCost}h
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {cbSelectedChoice && (
            <div
              className={`p-3.5 rounded-xl text-xs leading-relaxed border ${
                cbSelectedChoice.isBest
                  ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                  : "bg-amber-50 border-amber-200 text-amber-950"
              }`}
            >
              {cbSelectedChoice.feedback}
            </div>
          )}

          {cbSelectedChoice && (
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleNextCb}
                className="bg-[#002D62] hover:bg-[#001F44] text-white rounded-full px-5 h-9 text-xs font-bold gap-1 cursor-pointer"
              >
                <span>
                  {cbIdx === CROSS_BORDER_ROUNDS.length - 1 ? "View Outcome" : "Next Step"}
                </span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-100">
            <div className="h-16 w-16 rounded-full bg-[#002D62] text-white font-mono text-lg font-bold flex items-center justify-center shrink-0">
              {cbScore}%
            </div>
            <div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  cbHoursLeft > 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                }`}
              >
                {cbHoursLeft > 0
                  ? `Evidence Preserved (${cbHoursLeft}h to spare!)`
                  : "ISP Logs Expired (0h left)"}
              </span>
              <h2 className="text-lg font-bold text-[#002D62] font-serif mt-1">
                Cross-Border Cooperation Summary
              </h2>
              <p className="text-xs text-slate-500">
                Unlike the 2000 Love Bug case (when the Philippines lacked cybercrime statutes), RA 10175, DOJ-OOC, the G7 24/7 Network, and the Budapest Convention let investigators preserve evidence globally in hours.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {cbLog.map((item, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl text-xs border flex items-start gap-2.5 ${
                  item.ok
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                    : "bg-amber-50/80 border-amber-200 text-amber-950"
                }`}
              >
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-bold">{item.stage} (-{item.hoursCost}h):</span>{" "}
                  {item.feedback}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={resetCrossBorder}
              className="rounded-full h-9 px-4 text-xs font-semibold text-[#002D62] border-slate-200 gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Play Again
            </Button>
            <Button
              type="button"
              onClick={() => setActiveSimId(null)}
              className="rounded-full h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
            >
              Back to Simulations
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
