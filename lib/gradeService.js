import { supabase } from "./supabaseClient";

const STUDENT_ATTEMPTS_STORAGE_KEY = "cdi409_student_lesson_assessments";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

/**
 * Calculates a student's classwork mean (0-100) across:
 * - Dynamic Lesson Assessments (`lesson_assessment_attempts` — objective quizzes + faculty-graded situational)
 * - Graded Lab Submissions (`lab_submissions`)
 * - Legacy Quiz Attempts (`quiz_attempts`)
 */
export async function calculateStudentClassworkMean(studentId) {
  try {
    let totalScore = 0;
    let count = 0;

    // 1. Dynamic Lesson Assessments (merge Supabase cloud + browser local cache for this studentId)
    const assessmentScoreMap = new Map();

    if (typeof window !== "undefined" && studentId) {
      try {
        const raw = localStorage.getItem(STUDENT_ATTEMPTS_STORAGE_KEY);
        const allUsers = raw ? JSON.parse(raw) : {};
        const userMap = allUsers[String(studentId)] || {};
        Object.entries(userMap).forEach(([lessonKey, activitiesObj]) => {
          Object.entries(activitiesObj || {}).forEach(([activityType, rec]) => {
            if (!rec) return;
            const id = `${studentId}:${lessonKey}:${activityType}`;
            if (activityType === "situational") {
              if (
                rec.status === "graded" &&
                rec.facultyScore !== null &&
                rec.facultyScore !== undefined
              ) {
                assessmentScoreMap.set(id, Number(rec.facultyScore));
              }
            } else if (rec.percentage !== null && rec.percentage !== undefined) {
              assessmentScoreMap.set(id, Number(rec.percentage));
            }
          });
        });
      } catch {
        // Ignore localStorage parse errors
      }
    }

    try {
      const { data: lessonAttempts, error: attemptsError } = await supabase
        .from("lesson_assessment_attempts")
        .select("id, activity_type, percentage, status, faculty_score")
        .eq("student_id", String(studentId));

      if (!attemptsError && Array.isArray(lessonAttempts)) {
        lessonAttempts.forEach((row) => {
          if (row.activity_type === "situational") {
            if (
              row.status === "graded" &&
              row.faculty_score !== null &&
              row.faculty_score !== undefined
            ) {
              assessmentScoreMap.set(row.id, Number(row.faculty_score));
            }
          } else if (row.percentage !== null && row.percentage !== undefined) {
            assessmentScoreMap.set(row.id, Number(row.percentage));
          }
        });
      }
    } catch {
      // Graceful fallback when lesson_assessment_attempts table is not yet provisioned
    }

    assessmentScoreMap.forEach((pct) => {
      if (Number.isFinite(pct)) {
        totalScore += pct;
        count++;
      }
    });

    // 2. Fetch Graded Lab Submissions (requires UUID student_id)
    if (isUuid(studentId)) {
      const { data: labs, error: labError } = await supabase
        .from("lab_submissions")
        .select("score")
        .eq("student_id", studentId)
        .eq("status", "Graded");

      if (!labError && labs) {
        labs.forEach((lab) => {
          totalScore += Number(lab.score || 0);
          count++;
        });
      }

      // 3. Fetch Legacy Quiz Attempts
      const { data: quizzes, error: quizError } = await supabase
        .from("quiz_attempts")
        .select("score")
        .eq("student_id", studentId);

      if (!quizError && quizzes) {
        quizzes.forEach((quiz) => {
          totalScore += Number(quiz.score || 0);
          count++;
        });
      }
    }

    if (count === 0) return 0;

    return Number((totalScore / count).toFixed(2));
  } catch (error) {
    console.error("Error calculating classwork mean:", error);
    return 0;
  }
}

/**
 * Syncs the computed classwork mean into the grading_records table for a given student.
 */
export async function syncStudentClasswork(studentId, courseId, precomputedMean = null) {
  if (!isUuid(studentId) || !courseId) return;
  try {
    const classworkMean =
      precomputedMean !== null
        ? precomputedMean
        : await calculateStudentClassworkMean(studentId);

    const { data: existingRecords } = await supabase
      .from("grading_records")
      .select("id")
      .eq("student_id", studentId)
      .eq("course_id", courseId)
      .limit(1);

    const existingRecord =
      existingRecords && existingRecords.length > 0 ? existingRecords[0] : null;

    if (existingRecord) {
      await supabase
        .from("grading_records")
        .update({ classwork_mean: classworkMean, updated_at: new Date().toISOString() })
        .eq("id", existingRecord.id);
    } else {
      await supabase.from("grading_records").insert({
        student_id: studentId,
        course_id: courseId,
        classwork_mean: classworkMean,
        prelim_exam: 0,
        midterm_exam: 0,
        semi_final_exam: 0,
        final_exam: 0
      });
    }
  } catch (err) {
    console.error("Error syncing student classwork:", err);
  }
}

/**
 * Convenience wrapper to recalculate and persist a student's classwork mean for the active course.
 */
export async function syncStudentClassworkAuto(studentId) {
  if (!isUuid(studentId)) return;
  try {
    const { data: courseData } = await supabase
      .from("courses")
      .select("id")
      .limit(1)
      .single();
    if (!courseData?.id) return;
    await syncStudentClasswork(studentId, courseData.id);
  } catch {
    // Ignore when courses table or RLS blocks non-instructor writes
  }
}

/**
 * Fetches the grading record for a student with live-computed classwork from dynamic assessments.
 */
export async function getStudentGrades(studentId) {
  try {
    const liveClasswork = await calculateStudentClassworkMean(studentId);
    const { data: courseData } = await supabase.from("courses").select("id").limit(1).single();
    if (!courseData) {
      const virtualGrade = Number((liveClasswork * 0.4).toFixed(2));
      return {
        prelims: 0,
        midterms: 0,
        semiFinals: 0,
        finals: 0,
        classwork: liveClasswork,
        midtermGrade: virtualGrade,
        tentativeFinal: virtualGrade,
        finalGrade: virtualGrade,
        gpa: "5.00 (Failed)",
        isPassed: false,
        id: null
      };
    }

    // Attempt cloud sync (succeeds under instructor RLS; safe no-op under student read-only RLS)
    await syncStudentClasswork(studentId, courseData.id, liveClasswork);

    const { data: records, error } = await supabase
      .from("grading_records")
      .select("*")
      .eq("student_id", studentId)
      .eq("course_id", courseData.id)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      console.warn("Supabase warning fetching grades:", error.message || error);
    }

    const record = records && records.length > 0 ? records[0] : null;

    if (!record) {
      const virtualGrade = Number((liveClasswork * 0.4).toFixed(2));
      return {
        prelims: 0,
        midterms: 0,
        semiFinals: 0,
        finals: 0,
        classwork: liveClasswork,
        midtermGrade: virtualGrade,
        tentativeFinal: virtualGrade,
        finalGrade: virtualGrade,
        gpa: "5.00 (Failed)",
        isPassed: false,
        id: null
      };
    }

    const prelims = Number(record.prelim_exam || 0);
    const midterms = Number(record.midterm_exam || 0);
    const semiFinals = Number(record.semi_final_exam || 0);
    const finals = Number(record.final_exam || 0);

    // Always use live-computed classwork so Student & Faculty stay in sync even under student read-only RLS
    const midtermG = Number(
      ((((prelims + midterms) / 2) * 0.6) + liveClasswork * 0.4).toFixed(2)
    );
    const tentativeFinalG = Number(
      ((((semiFinals + finals) / 2) * 0.6) + liveClasswork * 0.4).toFixed(2)
    );
    const finalComputedGrade = Number(((midtermG + 2 * tentativeFinalG) / 3).toFixed(2));

    let gpaEquivalent = "5.00 (Failed)";
    if (finalComputedGrade >= 97) gpaEquivalent = "1.00 (97-100%)";
    else if (finalComputedGrade >= 94) gpaEquivalent = "1.25 (94-96%)";
    else if (finalComputedGrade >= 91) gpaEquivalent = "1.50 (91-93%)";
    else if (finalComputedGrade >= 88) gpaEquivalent = "1.75 (88-90%)";
    else if (finalComputedGrade >= 85) gpaEquivalent = "2.00 (85-87%)";
    else if (finalComputedGrade >= 75) gpaEquivalent = "3.00 (75-84%)";

    return {
      prelims,
      midterms,
      semiFinals,
      finals,
      classwork: liveClasswork,
      midtermGrade: midtermG,
      tentativeFinal: tentativeFinalG,
      finalGrade: finalComputedGrade,
      gpa: gpaEquivalent,
      isPassed: finalComputedGrade >= 75.0,
      id: record.id
    };
  } catch (err) {
    console.error("Error fetching student grades:", err.message || err);
    return {
      prelims: 0,
      midterms: 0,
      semiFinals: 0,
      finals: 0,
      classwork: 0,
      midtermGrade: 0,
      tentativeFinal: 0,
      finalGrade: 0,
      gpa: "5.00 (Failed)",
      isPassed: false
    };
  }
}
