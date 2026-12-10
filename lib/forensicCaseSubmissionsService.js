import { supabase } from "./supabaseClient.js";

const SUBMISSIONS_STORAGE_KEY = "cdi409_forensic_case_submissions";
const SUBMISSIONS_UPDATED_EVENT = "forensic-case-submissions-updated";

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

function sanitizeCommandsList(commands = []) {
  if (!Array.isArray(commands)) return [];
  return commands
    .map((c) => String(c || "").trim())
    .filter(Boolean)
    .slice(-80)
    .map((c) => (c.length > 240 ? `${c.slice(0, 237)}...` : c));
}

function parseCommandsField(raw) {
  if (Array.isArray(raw)) return sanitizeCommandsList(raw);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sanitizeCommandsList(parsed) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Normalize either a Supabase snake_case row or a local camelCase object
 * into a single canonical submission shape.
 */
export function normalizeForensicCaseSubmission(row = {}) {
  if (!row || typeof row !== "object") return null;

  const studentId = String(row.student_id ?? row.studentId ?? "").trim();
  const caseId = String(row.case_id ?? row.caseId ?? "").trim();
  if (!studentId || !caseId) return null;

  const id = String(row.id || `${studentId}:${caseId}`);
  const status = row.status === "in_progress" ? "in_progress" : "solved";
  const rawScore = row.score !== null && row.score !== undefined ? Number(row.score) : status === "solved" ? 100 : 0;
  const rawFacultyScore =
    row.faculty_score !== null && row.faculty_score !== undefined
      ? Number(row.faculty_score)
      : row.facultyScore !== null && row.facultyScore !== undefined
      ? Number(row.facultyScore)
      : null;

  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
  const facultyScore =
    rawFacultyScore !== null && Number.isFinite(rawFacultyScore)
      ? Math.max(0, Math.min(100, rawFacultyScore))
      : null;

  return {
    id,
    studentId,
    studentName: String(row.student_name ?? row.studentName ?? "Criminology Student").trim() || "Criminology Student",
    studentIdNumber: String(row.student_id_number ?? row.studentIdNumber ?? "").trim(),
    section: String(row.section ?? "Unassigned").trim() || "Unassigned",
    caseId,
    caseCode: String(row.case_code ?? row.caseCode ?? "").trim(),
    caseTitle: String(row.case_title ?? row.caseTitle ?? caseId).trim(),
    difficulty: String(row.difficulty ?? "Intermediate").trim(),
    status,
    score,
    effectiveScore: facultyScore !== null ? facultyScore : status === "solved" ? score : 0,
    xpEarned: Math.max(0, Number(row.xp_earned ?? row.xpEarned ?? 0) || 0),
    badgeName: String(row.badge_name ?? row.badgeName ?? "").trim(),
    attemptsCount: Math.max(0, Number(row.attempts_count ?? row.attemptsCount ?? (status === "solved" ? 1 : 0)) || 0),
    wrongAttempts: Math.max(0, Number(row.wrong_attempts ?? row.wrongAttempts ?? 0) || 0),
    submittedFlag: String(row.submitted_flag ?? row.submittedFlag ?? "").trim(),
    commandsUsed: parseCommandsField(row.commands_used ?? row.commandsUsed),
    facultyScore,
    facultyFeedback: String(row.faculty_feedback ?? row.facultyFeedback ?? "").trim(),
    reviewedBy: String(row.reviewed_by ?? row.reviewedBy ?? "").trim(),
    reviewedAt: row.reviewed_at ?? row.reviewedAt ?? null,
    solvedAt: row.solved_at ?? row.solvedAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? row.solved_at ?? row.solvedAt ?? new Date().toISOString()
  };
}

function toDbPayload(rec) {
  return {
    id: rec.id,
    student_id: rec.studentId,
    student_name: rec.studentName,
    student_id_number: rec.studentIdNumber,
    section: rec.section,
    case_id: rec.caseId,
    case_code: rec.caseCode,
    case_title: rec.caseTitle,
    difficulty: rec.difficulty,
    status: rec.status,
    score: rec.score,
    xp_earned: rec.xpEarned,
    badge_name: rec.badgeName,
    attempts_count: rec.attemptsCount,
    wrong_attempts: rec.wrongAttempts,
    submitted_flag: rec.submittedFlag,
    commands_used: rec.commandsUsed,
    faculty_score: rec.facultyScore,
    faculty_feedback: rec.facultyFeedback,
    reviewed_by: rec.reviewedBy,
    reviewed_at: rec.reviewedAt,
    solved_at: rec.solvedAt,
    updated_at: rec.updatedAt
  };
}

function readLocalSubmissionsMap() {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Ignore storage parse error
  }
  return {};
}

function writeLocalSubmissionsMap(mapObj, detail = {}) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(mapObj));
    window.dispatchEvent(new CustomEvent(SUBMISSIONS_UPDATED_EVENT, { detail }));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalForensicCaseSubmissions() {
  const mapObj = readLocalSubmissionsMap();
  return Object.values(mapObj)
    .map(normalizeForensicCaseSubmission)
    .filter(Boolean)
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
}

/**
 * Pure domain computation: computes a student's separate CTF / Practicum summary.
 * Intentionally decoupled from the 40% Lesson Classwork average.
 */
export function computeStudentCtfSummary(submissions = [], totalPublishedCases = 0) {
  const normalized = (submissions || [])
    .map((s) => (s?.effectiveScore !== undefined ? s : normalizeForensicCaseSubmission(s)))
    .filter(Boolean);

  const solved = normalized.filter((s) => s.status === "solved");
  const inProgress = normalized.filter((s) => s.status !== "solved");

  const scoredRecords = normalized.filter(
    (s) => s.status === "solved" || (s.facultyScore !== null && s.facultyScore !== undefined)
  );

  const totalScoreSum = scoredRecords.reduce((acc, s) => {
    const val = s.facultyScore !== null && s.facultyScore !== undefined ? s.facultyScore : s.score;
    return acc + (Number.isFinite(Number(val)) ? Number(val) : 0);
  }, 0);

  const ctfAverageScore =
    scoredRecords.length > 0 ? Number((totalScoreSum / scoredRecords.length).toFixed(1)) : null;

  const totalXp = solved.reduce((acc, s) => acc + (Number(s.xpEarned) || 0), 0);
  const totalAttempts = normalized.reduce((acc, s) => acc + (Number(s.attemptsCount) || 0), 0);
  const totalWrongAttempts = normalized.reduce((acc, s) => acc + (Number(s.wrongAttempts) || 0), 0);
  const totalCommands = normalized.reduce((acc, s) => acc + (s.commandsUsed?.length || 0), 0);

  const totalCases = Math.max(Number(totalPublishedCases) || 0, solved.length);
  const completionPct =
    totalCases > 0 ? Math.min(100, Math.round((solved.length / totalCases) * 100)) : 0;

  const latestSolvedAt = solved.reduce((latest, s) => {
    const ts = s.solvedAt || s.updatedAt;
    if (!ts) return latest;
    if (!latest) return ts;
    return new Date(ts).getTime() > new Date(latest).getTime() ? ts : latest;
  }, null);

  return {
    solvedCount: solved.length,
    inProgressCount: inProgress.length,
    totalCases,
    completionPct,
    ctfAverageScore,
    totalXp,
    totalAttempts,
    totalWrongAttempts,
    totalCommands,
    latestSolvedAt
  };
}

/**
 * Record an unsuccessful flag attempt so Faculty can see attempt metrics & command audit history.
 * Never overwrites an already-solved case record.
 */
export async function recordWrongCaseAttempt({
  studentId,
  studentName = "Criminology Student",
  studentIdNumber = "",
  section = "Unassigned",
  caseItem,
  submittedFlag = "",
  commandsUsed = []
}) {
  const cleanStudentId = String(studentId || "").trim();
  const cleanCaseId = String(caseItem?.id || "").trim();
  if (!cleanStudentId || !cleanCaseId) {
    return { success: false, syncedToCloud: false };
  }

  const recordId = `${cleanStudentId}:${cleanCaseId}`;
  const now = new Date().toISOString();
  const localMap = readLocalSubmissionsMap();
  const existing = normalizeForensicCaseSubmission(localMap[recordId]);

  // Do not downgrade an already-solved case back to in_progress
  if (existing && existing.status === "solved") {
    return { success: true, record: existing, syncedToCloud: false };
  }

  const mergedCommands = sanitizeCommandsList([
    ...(existing?.commandsUsed || []),
    ...sanitizeCommandsList(commandsUsed)
  ]);

  const record = normalizeForensicCaseSubmission({
    id: recordId,
    studentId: cleanStudentId,
    studentName: studentName || existing?.studentName || "Criminology Student",
    studentIdNumber: studentIdNumber || existing?.studentIdNumber || "",
    section: section || existing?.section || "Unassigned",
    caseId: cleanCaseId,
    caseCode: caseItem?.caseCode || existing?.caseCode || "",
    caseTitle: caseItem?.title || existing?.caseTitle || cleanCaseId,
    difficulty: caseItem?.difficulty || existing?.difficulty || "Intermediate",
    status: "in_progress",
    score: 0,
    xpEarned: 0,
    badgeName: caseItem?.badgeName || existing?.badgeName || "",
    attemptsCount: (existing?.attemptsCount || 0) + 1,
    wrongAttempts: (existing?.wrongAttempts || 0) + 1,
    submittedFlag: String(submittedFlag || "").trim(),
    commandsUsed: mergedCommands,
    facultyScore: existing?.facultyScore ?? null,
    facultyFeedback: existing?.facultyFeedback || "",
    reviewedBy: existing?.reviewedBy || "",
    reviewedAt: existing?.reviewedAt || null,
    solvedAt: null,
    updatedAt: now
  });

  localMap[recordId] = record;
  writeLocalSubmissionsMap(localMap, { action: "attempt", record });

  let syncedToCloud = false;
  let tableMissing = false;
  try {
    const { error } = await supabase
      .from("forensic_case_submissions")
      .upsert([toDbPayload(record)], { onConflict: "id" });
    if (!error) {
      syncedToCloud = true;
    } else if (isMissingTableError(error)) {
      tableMissing = true;
    }
  } catch {
    // Graceful local-cache fallback
  }

  return { success: true, record, syncedToCloud, tableMissing };
}

/**
 * Save a student's verified Case Mission / CTF flag solve locally and to Supabase.
 */
export async function saveForensicCaseSolve({
  studentId,
  studentName = "Criminology Student",
  studentIdNumber = "",
  section = "Unassigned",
  caseItem,
  submittedFlag = "",
  commandsUsed = []
}) {
  const cleanStudentId = String(studentId || "").trim();
  const cleanCaseId = String(caseItem?.id || "").trim();
  if (!cleanStudentId || !cleanCaseId) {
    return { success: false, isFirstSolve: false, syncedToCloud: false };
  }

  const recordId = `${cleanStudentId}:${cleanCaseId}`;
  const now = new Date().toISOString();
  const localMap = readLocalSubmissionsMap();
  const existing = normalizeForensicCaseSubmission(localMap[recordId]);
  const isFirstSolve = !existing || existing.status !== "solved";

  const cleanCommands = sanitizeCommandsList(commandsUsed);
  const mergedCommands =
    cleanCommands.length > 0 ? cleanCommands : existing?.commandsUsed || [];

  const record = normalizeForensicCaseSubmission({
    id: recordId,
    studentId: cleanStudentId,
    studentName: studentName || existing?.studentName || "Criminology Student",
    studentIdNumber: studentIdNumber || existing?.studentIdNumber || "",
    section: section || existing?.section || "Unassigned",
    caseId: cleanCaseId,
    caseCode: caseItem?.caseCode || existing?.caseCode || "",
    caseTitle: caseItem?.title || existing?.caseTitle || cleanCaseId,
    difficulty: caseItem?.difficulty || existing?.difficulty || "Intermediate",
    status: "solved",
    score: 100,
    xpEarned: Number(caseItem?.xpReward ?? existing?.xpEarned ?? 200) || 200,
    badgeName: caseItem?.badgeName || existing?.badgeName || "",
    attemptsCount: isFirstSolve
      ? (existing?.attemptsCount || 0) + 1
      : Math.max(1, existing?.attemptsCount || 1),
    wrongAttempts: existing?.wrongAttempts || 0,
    submittedFlag: String(submittedFlag || caseItem?.flagSolution || "").trim(),
    commandsUsed: mergedCommands,
    facultyScore: existing?.facultyScore ?? null,
    facultyFeedback: existing?.facultyFeedback || "",
    reviewedBy: existing?.reviewedBy || "",
    reviewedAt: existing?.reviewedAt || null,
    solvedAt: existing?.solvedAt || now,
    updatedAt: now
  });

  localMap[recordId] = record;
  writeLocalSubmissionsMap(localMap, { action: "solve", record });

  let syncedToCloud = false;
  let tableMissing = false;
  let errorMsg = null;

  try {
    const { error } = await supabase
      .from("forensic_case_submissions")
      .upsert([toDbPayload(record)], { onConflict: "id" });

    if (!error) {
      syncedToCloud = true;
    } else if (isMissingTableError(error)) {
      tableMissing = true;
      errorMsg = error.message;
    } else {
      errorMsg = error.message;
    }
  } catch (err) {
    errorMsg = err?.message || "Network sync unavailable";
  }

  return {
    success: true,
    record,
    isFirstSolve,
    syncedToCloud,
    tableMissing,
    error: errorMsg
  };
}

/**
 * Fetch all submissions for a specific student (merges Supabase cloud + local cache).
 * Used by Student Terminal on mount so solved cases sync across browsers/devices.
 */
export async function fetchStudentCaseSubmissions(studentId) {
  const cleanId = String(studentId || "").trim();
  const localRecords = getLocalForensicCaseSubmissions().filter(
    (r) => !cleanId || r.studentId === cleanId
  );

  if (!cleanId || cleanId === "guest-student") {
    return { submissions: localRecords, tableMissing: false };
  }

  const mergedMap = new Map();
  localRecords.forEach((r) => mergedMap.set(r.id, r));

  let tableMissing = false;

  try {
    const { data, error } = await supabase
      .from("forensic_case_submissions")
      .select("*")
      .eq("student_id", cleanId)
      .order("updated_at", { ascending: false });

    if (error) {
      if (isMissingTableError(error)) tableMissing = true;
    } else if (Array.isArray(data)) {
      const localMap = readLocalSubmissionsMap();
      data.forEach((rawRow) => {
        const rec = normalizeForensicCaseSubmission(rawRow);
        if (!rec) return;
        mergedMap.set(rec.id, rec);
        localMap[rec.id] = rec;
      });
      writeLocalSubmissionsMap(localMap, { action: "sync-student", studentId: cleanId });
    }
  } catch {
    // Graceful local-cache fallback
  }

  const submissions = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );

  return { submissions, tableMissing };
}

/**
 * Fetch ALL student Case Mission / CTF submissions for Faculty tracking & grading.
 */
export async function fetchAllForensicCaseSubmissions() {
  const localRecords = getLocalForensicCaseSubmissions();
  const mergedMap = new Map();
  localRecords.forEach((r) => mergedMap.set(r.id, r));

  let tableMissing = false;
  let fromCloud = false;

  try {
    const { data, error } = await supabase
      .from("forensic_case_submissions")
      .select("*")
      .order("updated_at", { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        tableMissing = true;
      } else {
        console.warn("Supabase forensic_case_submissions fetch warning:", error.message);
      }
    } else if (Array.isArray(data)) {
      fromCloud = true;
      const localMap = readLocalSubmissionsMap();
      data.forEach((rawRow) => {
        const rec = normalizeForensicCaseSubmission(rawRow);
        if (!rec) return;
        mergedMap.set(rec.id, rec);
        localMap[rec.id] = rec;
      });
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(localMap));
        } catch {
          // Ignore storage quota errors
        }
      }
    }
  } catch (err) {
    console.warn("Network warning fetching forensic_case_submissions:", err?.message || err);
  }

  const submissions = Array.from(mergedMap.values()).sort(
    (a, b) =>
      new Date(b.solvedAt || b.updatedAt || 0).getTime() -
      new Date(a.solvedAt || a.updatedAt || 0).getTime()
  );

  return { submissions, tableMissing, fromCloud };
}

/**
 * Faculty action: override or grade a student's separate CTF/Practicum score (0-100)
 * and attach instructor feedback (does NOT alter the 40% Lesson Classwork grade).
 */
export async function saveFacultyCaseReview({
  studentId,
  caseId,
  facultyScore,
  facultyFeedback = "",
  reviewedBy = "Faculty Instructor"
}) {
  const cleanStudentId = String(studentId || "").trim();
  const cleanCaseId = String(caseId || "").trim();
  if (!cleanStudentId || !cleanCaseId) {
    return { success: false, error: "Missing student or case identifier." };
  }

  const recordId = `${cleanStudentId}:${cleanCaseId}`;
  const numericScore = Math.max(0, Math.min(100, Number(facultyScore ?? 0) || 0));
  const reviewedAt = new Date().toISOString();

  const localMap = readLocalSubmissionsMap();
  const existing = normalizeForensicCaseSubmission(localMap[recordId]);

  if (existing) {
    localMap[recordId] = normalizeForensicCaseSubmission({
      ...existing,
      facultyScore: numericScore,
      facultyFeedback: String(facultyFeedback || "").trim(),
      reviewedBy,
      reviewedAt,
      updatedAt: reviewedAt
    });
    writeLocalSubmissionsMap(localMap, { action: "review", recordId });
  }

  let syncedToCloud = false;
  let tableMissing = false;
  try {
    const { error } = await supabase
      .from("forensic_case_submissions")
      .update({
        faculty_score: numericScore,
        faculty_feedback: String(facultyFeedback || "").trim(),
        reviewed_by: reviewedBy,
        reviewed_at: reviewedAt,
        updated_at: reviewedAt
      })
      .eq("id", recordId);

    if (!error) {
      syncedToCloud = true;
    } else if (isMissingTableError(error)) {
      tableMissing = true;
    } else {
      return { success: false, error: error.message, syncedToCloud: false };
    }
  } catch (err) {
    return { success: false, error: err?.message || "Failed to save faculty review." };
  }

  return { success: true, syncedToCloud, tableMissing };
}

/**
 * Faculty action: reset/delete a student's submission for a specific Case Mission so they can retake it.
 */
export async function resetStudentCaseSubmission({ studentId, caseId }) {
  const cleanStudentId = String(studentId || "").trim();
  const cleanCaseId = String(caseId || "").trim();
  if (!cleanStudentId || !cleanCaseId) {
    return { success: false, error: "Missing student or case identifier." };
  }

  const recordId = `${cleanStudentId}:${cleanCaseId}`;
  const localMap = readLocalSubmissionsMap();
  if (localMap[recordId]) {
    delete localMap[recordId];
    writeLocalSubmissionsMap(localMap, { action: "reset", recordId });
  }

  let syncedToCloud = false;
  try {
    const { error } = await supabase
      .from("forensic_case_submissions")
      .delete()
      .eq("id", recordId);
    if (!error) syncedToCloud = true;
  } catch {
    // Graceful fallback
  }

  return { success: true, syncedToCloud };
}

/**
 * Subscribe to real-time same-tab & cross-tab updates to CTF submissions.
 */
export function subscribeToForensicCaseSubmissions(callback) {
  if (typeof window === "undefined") return () => {};

  const handleCustom = () => {
    callback(getLocalForensicCaseSubmissions());
  };

  const handleStorage = (e) => {
    if (e.key === SUBMISSIONS_STORAGE_KEY) {
      callback(getLocalForensicCaseSubmissions());
    }
  };

  window.addEventListener(SUBMISSIONS_UPDATED_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(SUBMISSIONS_UPDATED_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
