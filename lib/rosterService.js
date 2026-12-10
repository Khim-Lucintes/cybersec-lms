import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { getStudentGrades, calculateStudentClassworkMean } from "@/lib/gradeService";
import { fetchAllStudentAttemptsForFaculty } from "@/lib/lessonAssessmentsService";
import { fetchForensicCases } from "@/lib/forensicCasesService";
import {
  fetchAllForensicCaseSubmissions,
  computeStudentCtfSummary
} from "@/lib/forensicCaseSubmissionsService";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

/**
 * Fetches all enrolled student profiles from Supabase along with live
 * Classwork (40%), Summative Exam (60%) grades, and dynamic Lesson Assessment attempts.
 */
export async function getCohortRoster() {
  try {
    const [{ data, error }, allAttempts, ctfResult, publishedCases] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "student")
        .order("full_name", { ascending: true }),
      fetchAllStudentAttemptsForFaculty().catch(() => []),
      fetchAllForensicCaseSubmissions().catch(() => ({ submissions: [] })),
      fetchForensicCases().catch(() => [])
    ]);

    if (error) {
      console.error("Error fetching cohort roster:", error);
      return [];
    }

    // Group dynamic lesson assessment attempts by student UUID or student display ID
    const attemptsByStudent = new Map();
    (allAttempts || []).forEach((att) => {
      const key = String(att.studentId || "");
      if (!key) return;
      if (!attemptsByStudent.has(key)) attemptsByStudent.set(key, []);
      attemptsByStudent.get(key).push(att);
    });

    // Group separate CTF / Case Mission submissions by student UUID or display ID
    const ctfByStudent = new Map();
    (ctfResult?.submissions || []).forEach((sub) => {
      const key = String(sub.studentId || "");
      if (!key) return;
      if (!ctfByStudent.has(key)) ctfByStudent.set(key, []);
      ctfByStudent.get(key).push(sub);
    });
    const totalPublishedCases = Array.isArray(publishedCases) ? publishedCases.length : 0;

    const profilesWithGrades = await Promise.all(
      (data || []).map(async (profile) => {
        const grades = await getStudentGrades(profile.id);

        let sum = 0;
        let cw = 0;

        if (grades) {
          sum = Number(
            (((grades.prelims + grades.midterms) / 2 + (grades.semiFinals + grades.finals) / 2) / 2).toFixed(2)
          );
          cw = Number(grades.classwork || 0);
        }

        // Collect dynamic assessment attempts matched by UUID (or legacy display student ID)
        const byUuid = attemptsByStudent.get(String(profile.id)) || [];
        const byDisplayId =
          profile.student_or_faculty_id &&
          String(profile.student_or_faculty_id) !== String(profile.id)
            ? attemptsByStudent.get(String(profile.student_or_faculty_id)) || []
            : [];
        const dedupMap = new Map();
        [...byUuid, ...byDisplayId].forEach((a) => dedupMap.set(a.id, a));
        const studentAttempts = Array.from(dedupMap.values()).sort(
          (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
        );

        const pendingReview = studentAttempts.filter(
          (a) => a.activityType === "situational" && a.status !== "graded"
        ).length;
        const gradedAssessments = studentAttempts.filter(
          (a) => a.activityType !== "situational" || a.status === "graded"
        ).length;

        // Collect separate CTF / Case Mission submissions (does not alter 40% Classwork mean)
        const ctfByUuid = ctfByStudent.get(String(profile.id)) || [];
        const ctfByDisplay =
          profile.student_or_faculty_id &&
          String(profile.student_or_faculty_id) !== String(profile.id)
            ? ctfByStudent.get(String(profile.student_or_faculty_id)) || []
            : [];
        const ctfDedup = new Map();
        [...ctfByUuid, ...ctfByDisplay].forEach((sub) => ctfDedup.set(sub.id, sub));
        const studentCtfSubs = Array.from(ctfDedup.values()).sort(
          (a, b) =>
            new Date(b.solvedAt || b.updatedAt || 0).getTime() -
            new Date(a.solvedAt || a.updatedAt || 0).getTime()
        );
        const ctfSummary = computeStudentCtfSummary(studentCtfSubs, totalPublishedCases);

        return {
          id: profile.student_or_faculty_id || profile.id,
          uuid: profile.id,
          name: profile.full_name || "Unknown Student",
          section: profile.section || "Unassigned",
          program: profile.program || "BS Criminology",
          yearLevel: profile.year_level || "4th Year",
          gender: "U",
          sum,
          cw,
          email: profile.email || "",
          grades: grades || {},
          assessmentAttempts: studentAttempts,
          assessmentsSubmitted: studentAttempts.length,
          assessmentsGraded: gradedAssessments,
          pendingReview,
          ctfSubmissions: studentCtfSubs,
          ctfSolvedCount: ctfSummary.solvedCount,
          ctfTotalCases: totalPublishedCases,
          ctfCompletionPct: ctfSummary.completionPct,
          ctfScore: ctfSummary.ctfAverageScore,
          ctfXp: ctfSummary.totalXp,
          ctfLatestSolvedAt: ctfSummary.latestSolvedAt
        };
      })
    );

    return profilesWithGrades;
  } catch (error) {
    console.error("Unexpected error in getCohortRoster:", error);
    return [];
  }
}

/**
 * Save (update or insert) a student's 4 summative exam scores in Supabase grading_records.
 */
export async function saveStudentExamGrades(
  studentUuid,
  { prelims = 0, midterms = 0, semiFinals = 0, finals = 0 },
  existingRecordId = null
) {
  if (!isUuid(studentUuid)) {
    return { success: false, error: "Invalid student account ID." };
  }

  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 0));
  const payload = {
    prelim_exam: clamp(prelims),
    midterm_exam: clamp(midterms),
    semi_final_exam: clamp(semiFinals),
    final_exam: clamp(finals),
    updated_at: new Date().toISOString()
  };

  try {
    if (existingRecordId) {
      const { error } = await supabase
        .from("grading_records")
        .update(payload)
        .eq("id", existingRecordId);
      if (error) return { success: false, error: error.message };
      return { success: true };
    }

    const { data: courseData, error: courseError } = await supabase
      .from("courses")
      .select("id")
      .limit(1)
      .single();

    if (courseError || !courseData?.id) {
      return { success: false, error: "Active CDI 409 course record not found." };
    }

    const liveCw = await calculateStudentClassworkMean(studentUuid);

    // Double-check if a row already exists to prevent duplicates
    const { data: existingRows } = await supabase
      .from("grading_records")
      .select("id")
      .eq("student_id", studentUuid)
      .eq("course_id", courseData.id)
      .limit(1);

    if (existingRows && existingRows.length > 0) {
      const { error } = await supabase
        .from("grading_records")
        .update({ ...payload, classwork_mean: liveCw })
        .eq("id", existingRows[0].id);
      if (error) return { success: false, error: error.message };
      return { success: true };
    }

    const { error } = await supabase.from("grading_records").insert({
      student_id: studentUuid,
      course_id: courseData.id,
      classwork_mean: liveCw,
      ...payload
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err?.message || "Failed to save exam grades." };
  }
}

/**
 * Persist edits to a student's profile details in Supabase profiles table.
 */
export async function updateStudentProfile(studentUuid, updates = {}) {
  if (!isUuid(studentUuid)) {
    return { success: false, error: "Invalid student profile UUID." };
  }

  try {
    const dbUpdates = {};
    if (typeof updates.name === "string" && updates.name.trim()) {
      dbUpdates.full_name = updates.name.trim();
    }
    if (typeof updates.studentId === "string" && updates.studentId.trim()) {
      dbUpdates.student_or_faculty_id = updates.studentId.trim();
    }
    if (typeof updates.program === "string") {
      dbUpdates.program = updates.program.trim() || "BS Criminology";
    }
    if (typeof updates.yearLevel === "string") {
      dbUpdates.year_level = updates.yearLevel.trim() || "4th Year";
    }
    if (typeof updates.section === "string") {
      dbUpdates.section = updates.section.trim() || "Unassigned";
    }

    const { error } = await supabase
      .from("profiles")
      .update(dbUpdates)
      .eq("id", studentUuid);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err?.message || "Failed to update student profile." };
  }
}

/**
 * Remove one or more student profiles from Supabase profiles table.
 */
export async function deleteStudentProfiles(studentUuids = []) {
  const validUuids = (studentUuids || []).filter(isUuid);
  if (validUuids.length === 0) return { success: true };
  try {
    const { error } = await supabase
      .from("profiles")
      .delete()
      .in("id", validUuids);
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err?.message || "Failed to remove user record." };
  }
}

async function getFacultyAccessToken() {
  try {
    const {
      data: { session }
    } = await supabase.auth.getSession();
    return session?.access_token || "";
  } catch {
    return "";
  }
}

async function ensureStudentGradingRowFallback(studentUuid) {
  if (!isUuid(studentUuid)) return;
  try {
    const { data: courseData } = await supabase
      .from("courses")
      .select("id")
      .limit(1)
      .maybeSingle();
    if (!courseData?.id) return;

    const { data: existing } = await supabase
      .from("grading_records")
      .select("id")
      .eq("student_id", studentUuid)
      .eq("course_id", courseData.id)
      .limit(1);

    if (existing && existing.length > 0) return;

    await supabase.from("grading_records").insert({
      student_id: studentUuid,
      course_id: courseData.id,
      prelim_exam: 0,
      midterm_exam: 0,
      semi_final_exam: 0,
      final_exam: 0,
      classwork_mean: 0,
      updated_at: new Date().toISOString()
    });
  } catch {
    // Non-blocking fallback
  }
}

/**
 * Search existing student accounts so Faculty can enroll an existing account into a section/course.
 */
export async function searchExistingStudentAccounts(query = "") {
  const token = await getFacultyAccessToken();
  if (token) {
    try {
      const res = await fetch(
        `/api/faculty/students?q=${encodeURIComponent(String(query || "").trim())}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success && Array.isArray(payload.accounts)) {
        return { success: true, accounts: payload.accounts };
      }
    } catch {
      // Fall back to direct profiles query
    }
  }

  try {
    const [{ data, error }, gradesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email, student_or_faculty_id, role, section, program, year_level, created_at")
        .eq("role", "student")
        .order("created_at", { ascending: false }),
      supabase.from("grading_records").select("student_id")
    ]);

    if (error) throw error;
    const enrolledSet = new Set((gradesRes?.data || []).map((g) => String(g.student_id)));
    const q = String(query || "").trim().toLowerCase();

    const accounts = (data || [])
      .filter((p) => {
        if (!q) return true;
        return (
          String(p.full_name || "").toLowerCase().includes(q) ||
          String(p.email || "").toLowerCase().includes(q) ||
          String(p.student_or_faculty_id || "").toLowerCase().includes(q) ||
          String(p.section || "").toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        ...p,
        isEnrolledInCourse: enrolledSet.has(String(p.id))
      }));

    return { success: true, accounts };
  } catch (err) {
    return {
      success: false,
      accounts: [],
      error: err?.message || "Failed to load existing accounts."
    };
  }
}

/**
 * Create a brand-new student account (auto-confirmed via Faculty API, default password: user123)
 * and enroll them into CDI 409.
 */
export async function createStudentAccount({
  fullName,
  email,
  studentId = "",
  section = "Section Alpha",
  program = "Bachelor of Science in Criminology",
  yearLevel = "4th Year",
  password = ""
}) {
  const cleanName = String(fullName || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const finalPassword = String(password || "").trim() || "user123";
  const finalStudentId =
    String(studentId || "").trim() || `2210000${Math.floor(1000 + Math.random() * 9000)}`;

  if (!cleanName || !cleanEmail) {
    return { success: false, error: "Full Name and Institutional Email are required." };
  }
  if (finalPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters." };
  }

  // Path A: Server-side Admin API (auto-confirms email immediately & initializes grading_records)
  const token = await getFacultyAccessToken();
  if (token) {
    try {
      const res = await fetch("/api/faculty/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode: "create",
          fullName: cleanName,
          email: cleanEmail,
          studentId: finalStudentId,
          section,
          program,
          yearLevel,
          password: finalPassword
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success) {
        return {
          success: true,
          emailConfirmed: Boolean(payload.emailConfirmed),
          passwordUsed: payload.passwordUsed || finalPassword,
          profile: payload.profile
        };
      }

      if (payload?.code !== "MISSING_SERVICE_ROLE_KEY" && payload?.code !== "NO_TOKEN") {
        return {
          success: false,
          code: payload?.code,
          existingAccount: payload?.existingAccount || null,
          error: payload?.error || "Failed to create student account."
        };
      }
    } catch {
      // Fall through to isolated client signUp
    }
  }

  // Path B: Isolated non-persisting signUp (does NOT log out the faculty instructor)
  try {
    const isolatedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });

    const { data: authData, error: authError } = await isolatedClient.auth.signUp({
      email: cleanEmail,
      password: finalPassword,
      options: {
        data: {
          full_name: cleanName,
          student_id: finalStudentId,
          role: "student"
        }
      }
    });

    if (authError) {
      const msg = String(authError.message || "");
      const already = msg.toLowerCase().includes("already") || msg.toLowerCase().includes("registered");
      return {
        success: false,
        code: already ? "ALREADY_EXISTS" : "SIGNUP_ERROR",
        error: already
          ? `An account for ${cleanEmail} already exists. Switch to "Enroll Existing Account" to enroll them.`
          : msg || "Failed to create student account."
      };
    }

    const newId = authData?.user?.id;
    if (!newId) {
      return { success: false, error: "Student creation did not return a valid user ID." };
    }

    const { data: profileData, error: profError } = await supabase
      .from("profiles")
      .upsert({
        id: newId,
        full_name: cleanName,
        email: cleanEmail,
        student_or_faculty_id: finalStudentId,
        role: "student",
        section: section || "Section Alpha",
        program: program || "Bachelor of Science in Criminology",
        year_level: yearLevel || "4th Year",
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (profError) {
      return { success: false, error: profError.message || "Failed to save student profile." };
    }

    await ensureStudentGradingRowFallback(newId);

    return {
      success: true,
      emailConfirmed: Boolean(authData?.user?.email_confirmed_at),
      passwordUsed: finalPassword,
      profile: profileData
    };
  } catch (err) {
    return {
      success: false,
      error: err?.message || "Unexpected error creating student account."
    };
  }
}

/**
 * Enroll an existing student account (by userId or email) into CDI 409 & assign their section.
 */
export async function enrollExistingStudent({
  userId = "",
  email = "",
  fullName = "",
  studentId = "",
  section = "Section Alpha",
  program = "",
  yearLevel = ""
}) {
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!userId && !cleanEmail) {
    return { success: false, error: "Select an existing student or enter their institutional email." };
  }

  // Path A: Server-side Admin API
  const token = await getFacultyAccessToken();
  if (token) {
    try {
      const res = await fetch("/api/faculty/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode: "enroll",
          userId,
          email: cleanEmail,
          fullName,
          studentId,
          section,
          program,
          yearLevel
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.success) {
        return { success: true, profile: payload.profile };
      }

      if (payload?.code !== "MISSING_SERVICE_ROLE_KEY" && payload?.code !== "NO_TOKEN") {
        return {
          success: false,
          error: payload?.error || "Failed to enroll existing student."
        };
      }
    } catch {
      // Fall through to direct fallback
    }
  }

  // Path B: Direct Supabase fallback
  try {
    let targetProfile = null;
    if (isUuid(userId)) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      targetProfile = data || null;
    }
    if (!targetProfile && cleanEmail) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .ilike("email", cleanEmail)
        .limit(1)
        .maybeSingle();
      targetProfile = data || null;
    }

    if (!targetProfile?.id) {
      return {
        success: false,
        error: `No existing profile found for "${cleanEmail || userId}". Use "Create New Student" to create a new account.`
      };
    }

    const r = String(targetProfile.role || "student").toLowerCase();
    if (r === "superadmin" || r === "instructor" || r === "faculty" || r === "admin") {
      return {
        success: false,
        error: `That account belongs to a ${r} and cannot be enrolled as a student.`
      };
    }

    const { data: updated, error: updErr } = await supabase
      .from("profiles")
      .update({
        full_name: String(fullName || "").trim() || targetProfile.full_name,
        student_or_faculty_id:
          String(studentId || "").trim() || targetProfile.student_or_faculty_id,
        section: String(section || "").trim() || targetProfile.section || "Section Alpha",
        program: String(program || "").trim() || targetProfile.program || "Bachelor of Science in Criminology",
        year_level: String(yearLevel || "").trim() || targetProfile.year_level || "4th Year",
        updated_at: new Date().toISOString()
      })
      .eq("id", targetProfile.id)
      .select()
      .single();

    if (updErr) {
      return { success: false, error: updErr.message || "Failed to enroll existing student." };
    }

    await ensureStudentGradingRowFallback(targetProfile.id);

    return { success: true, profile: updated };
  } catch (err) {
    return {
      success: false,
      error: err?.message || "Unexpected error enrolling existing account."
    };
  }
}
