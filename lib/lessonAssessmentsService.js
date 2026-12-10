import { supabase } from "./supabaseClient";
import { syncStudentClassworkAuto } from "./gradeService";

export const ACTIVITY_TYPES = [
  {
    id: "multiple-choice",
    label: "Multiple-Choice",
    shortLabel: "MCQ",
    title: "Multiple-Choice Quiz",
    description: "Select the single best answer based on CDI 409 concepts and Philippine cybercrime laws.",
    xpReward: 25
  },
  {
    id: "true-false",
    label: "True or False",
    shortLabel: "T / F",
    title: "True or False Verification",
    description: "Evaluate whether each legal or digital forensics statement is accurate or false.",
    xpReward: 25
  },
  {
    id: "identification",
    label: "Identification",
    shortLabel: "ID Terms",
    title: "Identification of Cybercrime Terms",
    description: "Type the exact cybercrime term, forensic concept, or Philippine statute described.",
    xpReward: 25
  },
  {
    id: "matching",
    label: "Matching Type",
    shortLabel: "Matching",
    title: "Matching Type Assessment",
    description: "Match each cybercrime term or legal provision in Column A to its definition in Column B.",
    xpReward: 25
  },
  {
    id: "situational",
    label: "Situational Analysis",
    shortLabel: "Analysis",
    title: "Short Situational Analysis",
    description: "Analyze a realistic Philippine cybercrime incident and justify the legal and forensic response.",
    xpReward: 25
  }
];

export const CUSTOM_ASSESSMENTS_STORAGE_KEY = "cdi409_custom_lesson_assessments";
export const STUDENT_ATTEMPTS_STORAGE_KEY = "cdi409_student_lesson_assessments";
export const COURSE_CONTENT_UPDATED_KEY = "cdi409_course_content_updated";
export const CHAPTER_DESCRIPTIONS_STORAGE_KEY = "cdi409_chapter_descriptions";
export const VIEWED_LESSONS_STORAGE_KEY = "cdi409_student_viewed_lessons";
export const HIDDEN_LESSONS_STORAGE_KEY = "cdi409_hidden_lessons";
export const PARENT_REF_PREFIX = "parent:";
export const ALL_ACTIVITY_TYPE_IDS = ACTIVITY_TYPES.map((t) => t.id);

export function getHiddenLessonsMap() {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(HIDDEN_LESSONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function setLessonsHiddenLocal(lessonIds = [], isHidden = true) {
  if (typeof window === "undefined" || !Array.isArray(lessonIds) || lessonIds.length === 0) return;
  try {
    const map = getHiddenLessonsMap();
    lessonIds.forEach((id) => {
      if (!id) return;
      if (isHidden) {
        map[id] = true;
      } else {
        delete map[id];
      }
    });
    localStorage.setItem(HIDDEN_LESSONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function deleteHiddenLessonLocal(lessonId) {
  setLessonsHiddenLocal([lessonId], false);
}

export function getParentLessonId(lesson) {
  const ref = lesson?.lesson_ref ?? lesson?.lessonRef ?? "";
  if (typeof ref === "string" && ref.startsWith(PARENT_REF_PREFIX)) {
    return ref.slice(PARENT_REF_PREFIX.length) || null;
  }
  return null;
}

export function buildParentLessonRef(parentId) {
  return parentId ? `${PARENT_REF_PREFIX}${parentId}` : null;
}

export function getViewedLessons(userId = "guest-student") {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(VIEWED_LESSONS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed[userId] || {};
  } catch {
    return {};
  }
}

export function markLessonViewed(userId = "guest-student", lessonId) {
  if (typeof window === "undefined" || !lessonId) return;
  try {
    const raw = localStorage.getItem(VIEWED_LESSONS_STORAGE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const userMap = all[userId] || {};
    if (!userMap[lessonId]) {
      all[userId] = { ...userMap, [lessonId]: new Date().toISOString() };
      localStorage.setItem(VIEWED_LESSONS_STORAGE_KEY, JSON.stringify(all));
      window.dispatchEvent(
        new CustomEvent("lesson-assessment-updated", { detail: { userId, viewedLessonId: lessonId } })
      );
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Local fallback store for chapter topic descriptions (works seamlessly alongside course_sections.description)
 */
export function getChapterDescriptions() {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CHAPTER_DESCRIPTIONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveChapterDescription(sectionId, description = "") {
  if (typeof window === "undefined" || !sectionId) return;
  try {
    const map = getChapterDescriptions();
    map[sectionId] = String(description || "").trim();
    localStorage.setItem(CHAPTER_DESCRIPTIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function deleteChapterDescription(sectionId) {
  if (typeof window === "undefined" || !sectionId) return;
  try {
    const map = getChapterDescriptions();
    delete map[sectionId];
    localStorage.setItem(CHAPTER_DESCRIPTIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

// No static pre-populated assessments — all lesson assessments are authored dynamically by Faculty
export const DEFAULT_LESSON_ASSESSMENTS = {};

/**
 * Create a clean, empty assessment configuration for a lesson with no faculty activities yet
 */
export function createEmptyLessonAssessment(lessonId = null, lessonRef = "", lessonTitle = "") {
  return {
    lessonKey: lessonId || lessonRef || "",
    lessonRef: lessonRef || "",
    unitTitle: lessonTitle || "",
    purpose: "Measure students' understanding of the lesson.",
    expectedOutput: "Students complete the assessment to demonstrate their understanding of the lesson.",
    timeLimitMinutes: 0,
    dueDate: "",
    allowLateSubmissions: true,
    enabledTypes: [],
    multipleChoice: [],
    trueFalse: [],
    identification: [],
    matching: {
      instructions: "Match each term in Column A with its correct definition in Column B.",
      pairs: [],
      options: []
    },
    situational: [],
    isFacultyCustom: false,
    updatedAt: null
  };
}

/**
 * Evaluate time limit, deadline, and late-submission rules for an assessment
 */
export function getAssessmentAvailability(assessment, nowMs = Date.now()) {
  const timeLimitMinutes = Math.max(0, Number(assessment?.timeLimitMinutes) || 0);
  const rawDue = assessment?.dueDate || "";
  const parsedDue = rawDue ? new Date(rawDue).getTime() : NaN;
  const hasDueDate = Number.isFinite(parsedDue);
  const isPastDue = hasDueDate && nowMs > parsedDue;
  const allowLateSubmissions = assessment?.allowLateSubmissions !== false;
  const isClosed = isPastDue && !allowLateSubmissions;

  return {
    hasTimeLimit: timeLimitMinutes > 0,
    timeLimitMinutes,
    dueDate: rawDue,
    dueDateMs: hasDueDate ? parsedDue : null,
    hasDueDate,
    isPastDue,
    allowLateSubmissions,
    isClosed
  };
}

/**
 * Determine whether a student attempt was submitted past the assessment's due date
 */
export function isAttemptLate(attempt, assessment) {
  if (!attempt) return false;
  if (attempt.isLate) return true;
  if (!assessment?.dueDate || !attempt.submittedAt) return false;
  const dueMs = new Date(assessment.dueDate).getTime();
  const subMs = new Date(attempt.submittedAt).getTime();
  if (!Number.isFinite(dueMs) || !Number.isFinite(subMs)) return false;
  return subMs > dueMs;
}

/**
 * Format remaining seconds into MM:SS or H:MM:SS for quiz countdown display
 */
export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Return ONLY activity types that Faculty has enabled AND populated with at least 1 item
 */
export function getPublishedActivityTypes(assessment) {
  if (!assessment || !Array.isArray(assessment.enabledTypes) || assessment.enabledTypes.length === 0) {
    return [];
  }
  return ACTIVITY_TYPES.filter((type) => {
    if (!assessment.enabledTypes.includes(type.id)) return false;
    if (type.id === "multiple-choice") return (assessment.multipleChoice || []).length > 0;
    if (type.id === "true-false") return (assessment.trueFalse || []).length > 0;
    if (type.id === "identification") return (assessment.identification || []).length > 0;
    if (type.id === "matching") return (assessment.matching?.pairs || []).length > 0;
    if (type.id === "situational") return (assessment.situational || []).length > 0;
    return false;
  });
}

/**
 * Broadcast course_sections / course_lessons changes across tabs & listeners
 */
export function broadcastCourseContentUpdate(detail = {}) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(COURSE_CONTENT_UPDATED_KEY, String(Date.now()));
  } catch {
    // ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent("course-content-updated", { detail }));
}

/**
 * Subscribe to course_sections / course_lessons updates (same-tab + cross-tab)
 */
export function subscribeToCourseContent(callback) {
  if (typeof window === "undefined") return () => {};

  const customHandler = (e) => callback(e.detail || {});
  const storageHandler = (e) => {
    if (
      e.key === COURSE_CONTENT_UPDATED_KEY ||
      e.key === CHAPTER_DESCRIPTIONS_STORAGE_KEY ||
      e.key === HIDDEN_LESSONS_STORAGE_KEY
    ) {
      callback({ storageKey: e.key });
    }
  };

  window.addEventListener("course-content-updated", customHandler);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener("course-content-updated", customHandler);
    window.removeEventListener("storage", storageHandler);
  };
}

/**
 * Normalize text for forgiving Identification grading (case, extra whitespace, punctuation)
 */
export function normalizeAssessmentText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?'"()]/g, "")
    .replace(/\s+/g, " ");
}

/**
 * Grade an Identification item against accepted answers
 */
export function gradeIdentificationAnswer(userInput, acceptedAnswers = []) {
  const norm = normalizeAssessmentText(userInput);
  if (!norm) return false;
  return acceptedAnswers.some((ans) => {
    const target = normalizeAssessmentText(ans);
    return norm === target || (target.length >= 4 && norm.includes(target));
  });
}

/**
 * Evaluate which statutory/forensic key concepts appear in a student's Short Situational Analysis
 */
export function evaluateSituationalResponse(text, keyConcepts = []) {
  const lower = String(text || "").toLowerCase();
  const words = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const matched = keyConcepts.map((concept) => ({
    label: concept.label,
    covered: (concept.keywords || []).some((kw) => lower.includes(kw.toLowerCase()))
  }));

  const coveredCount = matched.filter((m) => m.covered).length;
  return {
    wordCount: words,
    matched,
    coveredCount,
    totalConcepts: keyConcepts.length
  };
}

/**
 * Load any faculty-authored custom lesson assessments from localStorage
 */
export function getCustomLessonAssessments() {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CUSTOM_ASSESSMENTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Fetch all faculty-configured lesson assessments from Supabase and merge into localStorage cache
 */
export async function fetchAllLessonAssessments() {
  const localMap = getCustomLessonAssessments();
  try {
    const { data, error } = await supabase
      .from("lesson_assessments")
      .select("*")
      .order("updated_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const merged = { ...localMap };
      data.forEach((row) => {
        const payload = row.assessment_data || {};
        merged[row.lesson_key] = {
          ...payload,
          lessonKey: row.lesson_key,
          lessonRef: row.lesson_ref || payload.lessonRef || "",
          unitTitle: row.unit_title || payload.unitTitle || "",
          enabledTypes: Array.isArray(row.enabled_types)
            ? row.enabled_types
            : Array.isArray(payload.enabledTypes)
            ? payload.enabledTypes
            : [],
          updatedAt: row.updated_at || payload.updatedAt || null,
          isFacultyCustom: true
        };
      });

      if (typeof window !== "undefined") {
        localStorage.setItem(CUSTOM_ASSESSMENTS_STORAGE_KEY, JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent("lesson-assessment-updated", { detail: { synced: true } }));
      }
      return merged;
    }
  } catch {
    // Fallback cleanly to local cache when table hasn't been created yet
  }
  return localMap;
}

/**
 * Save a faculty-authored assessment for a specific lesson ID
 * Writes immediately to localStorage + cross-tab event AND syncs to Supabase
 */
export async function saveCustomLessonAssessment(lessonKey, assessmentData, updatedBy = "Faculty") {
  const now = new Date().toISOString();
  const normalized = {
    ...assessmentData,
    lessonKey,
    lessonRef: assessmentData.lessonRef || "",
    unitTitle: assessmentData.unitTitle || "Lesson Assessment",
    purpose: assessmentData.purpose || "Measure students' understanding of the lesson.",
    expectedOutput:
      assessmentData.expectedOutput ||
      "Students complete the assessment to demonstrate their understanding of the lesson.",
    timeLimitMinutes: Math.max(0, Math.round(Number(assessmentData.timeLimitMinutes) || 0)),
    dueDate: typeof assessmentData.dueDate === "string" ? assessmentData.dueDate : "",
    allowLateSubmissions: assessmentData.allowLateSubmissions !== false,
    enabledTypes: Array.isArray(assessmentData.enabledTypes) ? assessmentData.enabledTypes : [],
    multipleChoice: Array.isArray(assessmentData.multipleChoice) ? assessmentData.multipleChoice : [],
    trueFalse: Array.isArray(assessmentData.trueFalse) ? assessmentData.trueFalse : [],
    identification: Array.isArray(assessmentData.identification) ? assessmentData.identification : [],
    matching: assessmentData.matching || { instructions: "", pairs: [], options: [] },
    situational: Array.isArray(assessmentData.situational) ? assessmentData.situational : [],
    isFacultyCustom: true,
    updatedBy,
    updatedAt: now
  };

  if (typeof window !== "undefined") {
    const all = getCustomLessonAssessments();
    all[lessonKey] = normalized;
    localStorage.setItem(CUSTOM_ASSESSMENTS_STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(
      new CustomEvent("lesson-assessment-updated", {
        detail: { lessonKey, assessment: normalized }
      })
    );
  }

  let cloudSynced = false;
  try {
    const { error } = await supabase.from("lesson_assessments").upsert([
      {
        lesson_key: lessonKey,
        lesson_ref: normalized.lessonRef,
        unit_title: normalized.unitTitle,
        enabled_types: normalized.enabledTypes,
        assessment_data: {
          purpose: normalized.purpose,
          expectedOutput: normalized.expectedOutput,
          timeLimitMinutes: normalized.timeLimitMinutes,
          dueDate: normalized.dueDate,
          allowLateSubmissions: normalized.allowLateSubmissions,
          multipleChoice: normalized.multipleChoice,
          trueFalse: normalized.trueFalse,
          identification: normalized.identification,
          matching: normalized.matching,
          situational: normalized.situational
        },
        updated_by: updatedBy,
        updated_at: now
      }
    ]);
    if (!error) cloudSynced = true;
  } catch {
    // Works seamlessly in local cache if cloud table is not yet provisioned
  }

  return { success: true, assessment: normalized, cloudSynced };
}

/**
 * Clear a lesson's assessment configuration back to empty (no activities)
 */
export async function resetCustomLessonAssessment(lessonKey) {
  if (typeof window !== "undefined") {
    const all = getCustomLessonAssessments();
    delete all[lessonKey];
    localStorage.setItem(CUSTOM_ASSESSMENTS_STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent("lesson-assessment-updated", { detail: { lessonKey, reset: true } }));
  }

  try {
    await supabase.from("lesson_assessments").delete().eq("lesson_key", lessonKey);
  } catch {
    // Ignore if table doesn't exist yet
  }

  return { success: true };
}

/**
 * Resolve the active Assessment Activity bundle for a given lesson.
 * Strictly returns Faculty-authored assessments — returns an empty bundle if none exist yet.
 */
export function getLessonAssessment(lessonId, lessonRef = "", lessonTitle = "") {
  const customMap = getCustomLessonAssessments();
  const lookupKey = lessonId || lessonRef;

  if (lookupKey && customMap[lookupKey]) {
    const custom = customMap[lookupKey];
    return {
      ...createEmptyLessonAssessment(lessonId, lessonRef, lessonTitle),
      ...custom,
      unitTitle: custom.unitTitle || lessonTitle || "",
      enabledTypes: Array.isArray(custom.enabledTypes) ? custom.enabledTypes : [],
      isFacultyCustom: true
    };
  }

  return createEmptyLessonAssessment(lessonId, lessonRef, lessonTitle);
}

/**
 * Subscribe to dynamic Faculty edits and Student attempts across same-tab and multi-tab sessions
 */
export function subscribeToLessonAssessments(callback) {
  if (typeof window === "undefined") return () => {};

  const customHandler = (e) => callback(e.detail || {});
  const storageHandler = (e) => {
    if (e.key === CUSTOM_ASSESSMENTS_STORAGE_KEY || e.key === STUDENT_ATTEMPTS_STORAGE_KEY) {
      callback({ storageKey: e.key });
    }
  };

  window.addEventListener("lesson-assessment-updated", customHandler);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener("lesson-assessment-updated", customHandler);
    window.removeEventListener("storage", storageHandler);
  };
}

/**
 * Read all stored student assessment attempts (keyed by studentId -> lessonKey -> activityType)
 */
export function getAllStudentAttempts(userId = "guest-student") {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed[userId] || {};
  } catch {
    return {};
  }
}

/**
 * Read student attempts for a specific lesson
 */
export function getStudentLessonAttempt(userId = "guest-student", lessonKey = "") {
  if (!lessonKey) return {};
  const all = getAllStudentAttempts(userId);
  return all[lessonKey] || {};
}

/**
 * Flatten ALL local + Supabase student assessment attempts for Faculty Review & Grading
 */
export async function fetchAllStudentAttemptsForFaculty() {
  const flatMap = new Map();

  // 1. Gather local attempts across all cached students
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
      const allUsers = raw ? JSON.parse(raw) : {};
      Object.entries(allUsers).forEach(([studentId, lessonsObj]) => {
        Object.entries(lessonsObj || {}).forEach(([lessonKey, activitiesObj]) => {
          Object.entries(activitiesObj || {}).forEach(([activityType, rec]) => {
            const id = `${studentId}:${lessonKey}:${activityType}`;
            flatMap.set(id, {
              id,
              studentId,
              studentName: rec.studentName || "Criminology Student",
              lessonKey,
              lessonTitle: rec.lessonTitle || lessonKey,
              activityType,
              ...rec
            });
          });
        });
      });
    } catch {
      // ignore parse errors
    }
  }

  // 2. Merge Supabase cloud attempts if table exists
  try {
    const { data, error } = await supabase
      .from("lesson_assessment_attempts")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        flatMap.set(row.id, {
          id: row.id,
          studentId: row.student_id,
          studentName: row.student_name || "Criminology Student",
          lessonKey: row.lesson_key,
          lessonTitle: row.lesson_title || row.lesson_key,
          activityType: row.activity_type,
          answers: row.answers || {},
          score: Number(row.score ?? 0),
          maxScore: Number(row.max_score ?? 1),
          percentage: Number(row.percentage ?? 0),
          status: row.status || "completed",
          facultyScore: row.faculty_score !== null && row.faculty_score !== undefined ? Number(row.faculty_score) : null,
          facultyFeedback: row.faculty_feedback || "",
          reviewedBy: row.reviewed_by || "",
          reviewedAt: row.reviewed_at || null,
          submittedAt: row.submitted_at
        });
      });
    }
  } catch {
    // Graceful local-only mode
  }

  return Array.from(flatMap.values()).sort(
    (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
  );
}

/**
 * Sync a specific student's attempts from Supabase into local cache
 */
export async function syncStudentAttemptsFromCloud(userId) {
  if (!userId || userId === "guest-student") return getAllStudentAttempts(userId);
  try {
    const { data, error } = await supabase
      .from("lesson_assessment_attempts")
      .select("*")
      .eq("student_id", userId);

    if (!error && Array.isArray(data) && typeof window !== "undefined") {
      const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
      const allUsers = raw ? JSON.parse(raw) : {};
      const userMap = allUsers[userId] || {};

      data.forEach((row) => {
        if (!userMap[row.lesson_key]) userMap[row.lesson_key] = {};
        userMap[row.lesson_key][row.activity_type] = {
          studentName: row.student_name,
          lessonTitle: row.lesson_title,
          activityType: row.activity_type,
          answers: row.answers || {},
          score: Number(row.score ?? 0),
          maxScore: Number(row.max_score ?? 1),
          percentage: Number(row.percentage ?? 0),
          status: row.status || "completed",
          facultyScore: row.faculty_score !== null && row.faculty_score !== undefined ? Number(row.faculty_score) : null,
          facultyFeedback: row.faculty_feedback || "",
          reviewedBy: row.reviewed_by || "",
          reviewedAt: row.reviewed_at || null,
          submittedAt: row.submitted_at
        };
      });

      allUsers[userId] = userMap;
      localStorage.setItem(STUDENT_ATTEMPTS_STORAGE_KEY, JSON.stringify(allUsers));
      window.dispatchEvent(new CustomEvent("lesson-assessment-updated", { detail: { userId, syncedAttempts: true } }));
      return userMap;
    }
  } catch {
    // Fallback cleanly
  }
  return getAllStudentAttempts(userId);
}

/**
 * Persist a student's completed activity attempt locally and sync to Supabase
 */
export async function saveStudentActivityAttempt({
  userId = "guest-student",
  studentName = "Criminology Student",
  lessonKey,
  lessonTitle,
  activityType,
  answers,
  score,
  maxScore,
  percentage,
  status = "completed",
  isLate = false,
  timedOut = false
}) {
  const timestamp = new Date().toISOString();
  const attemptId = `${userId}:${lessonKey}:${activityType}`;
  const record = {
    studentName,
    lessonTitle,
    activityType,
    answers,
    score,
    maxScore,
    percentage,
    status,
    isLate: Boolean(isLate),
    timedOut: Boolean(timedOut),
    facultyScore: null,
    facultyFeedback: "",
    submittedAt: timestamp
  };

  let isFirstCompletion = true;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
      const allUsers = raw ? JSON.parse(raw) : {};
      const userMap = allUsers[userId] || {};
      const lessonMap = userMap[lessonKey] || {};
      isFirstCompletion = !lessonMap[activityType];

      allUsers[userId] = {
        ...userMap,
        [lessonKey]: {
          ...lessonMap,
          [activityType]: record
        }
      };

      localStorage.setItem(STUDENT_ATTEMPTS_STORAGE_KEY, JSON.stringify(allUsers));
      window.dispatchEvent(
        new CustomEvent("lesson-assessment-updated", {
          detail: { userId, lessonKey, activityType, record }
        })
      );
    } catch (err) {
      console.warn("Could not save assessment attempt locally:", err);
    }
  }

  try {
    await supabase.from("lesson_assessment_attempts").upsert([
      {
        id: attemptId,
        student_id: String(userId),
        student_name: studentName,
        lesson_key: lessonKey,
        lesson_title: lessonTitle,
        activity_type: activityType,
        answers,
        score: Number(score ?? 0),
        max_score: Number(maxScore ?? 1),
        percentage: Number(percentage ?? 0),
        status,
        submitted_at: timestamp
      }
    ]);
  } catch {
    // Graceful fallback when SQL table is not yet provisioned
  }

  // Recompute & sync student's Classwork (40%) mean into grading_records
  try {
    await syncStudentClassworkAuto(userId);
  } catch {
    // Safe fallback if RLS restricts student writes to grading_records
  }

  return { record, isFirstCompletion };
}

/**
 * Save Faculty Grade & Feedback on a Student's Assessment Attempt
 */
export async function saveFacultyReview({
  studentId,
  lessonKey,
  activityType,
  facultyScore,
  facultyFeedback,
  reviewedBy = "Faculty Instructor"
}) {
  const reviewedAt = new Date().toISOString();
  const attemptId = `${studentId}:${lessonKey}:${activityType}`;
  const numericScore = Math.max(0, Math.min(100, Number(facultyScore || 0)));

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
      const allUsers = raw ? JSON.parse(raw) : {};
      if (allUsers[studentId]?.[lessonKey]?.[activityType]) {
        allUsers[studentId][lessonKey][activityType] = {
          ...allUsers[studentId][lessonKey][activityType],
          status: "graded",
          facultyScore: numericScore,
          facultyFeedback: facultyFeedback || "",
          reviewedBy,
          reviewedAt
        };
        localStorage.setItem(STUDENT_ATTEMPTS_STORAGE_KEY, JSON.stringify(allUsers));
      }
    } catch (err) {
      console.warn("Failed updating local faculty review:", err);
    }
  }

  try {
    await supabase
      .from("lesson_assessment_attempts")
      .update({
        status: "graded",
        faculty_score: numericScore,
        faculty_feedback: facultyFeedback || "",
        reviewed_by: reviewedBy,
        reviewed_at: reviewedAt
      })
      .eq("id", attemptId);
  } catch {
    // Local cache remains updated
  }

  // Recalculate and persist student's updated Classwork (40%) mean in grading_records
  try {
    await syncStudentClassworkAuto(studentId);
  } catch {
    // Ignore when table not provisioned
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("lesson-assessment-updated", {
        detail: { studentId, lessonKey, activityType, reviewed: true }
      })
    );
  }

  return { success: true };
}
