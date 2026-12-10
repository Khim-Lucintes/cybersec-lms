"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock,
  Calendar,
  Lock,
  Info,
  X,
  AlertCircle,
  ClipboardCheck
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ACTIVITY_TYPES,
  getLessonAssessment,
  getPublishedActivityTypes,
  getAssessmentAvailability,
  isAttemptLate,
  formatCountdown,
  getStudentLessonAttempt,
  saveStudentActivityAttempt,
  fetchAllLessonAssessments,
  syncStudentAttemptsFromCloud,
  subscribeToLessonAssessments,
  gradeIdentificationAnswer,
  evaluateSituationalResponse
} from "@/lib/lessonAssessmentsService";

function formatDueDateDisplay(dueStr) {
  if (!dueStr) return "";
  const d = new Date(dueStr);
  if (Number.isNaN(d.getTime())) return dueStr;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function clearSessionTimer(storageKey) {
  if (typeof window === "undefined" || !storageKey) return;
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // ignore storage errors
  }
}

function startSessionTimer(storageKey) {
  const now = Date.now();
  if (typeof window !== "undefined" && storageKey) {
    try {
      sessionStorage.setItem(storageKey, String(now));
    } catch {
      // ignore storage errors
    }
  }
  return now;
}

export default function LessonAssessmentActivity({
  lessonKey,
  lessonId,
  lessonRef = "lesson-1",
  lessonTitle = "",
  initialActivityType = null,
  userId = "guest-student",
  studentName = "Criminology Student",
  onAwardXP,
  onDone
}) {
  const effectiveKey = lessonKey || lessonId || lessonRef || "lesson-1";
  const [syncVersion, setSyncVersion] = useState(0);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Sync live updates from Faculty Builder (cross-tab & Supabase)
  useEffect(() => {
    let active = true;
    fetchAllLessonAssessments().then(() => {
      if (active) setSyncVersion((v) => v + 1);
    });
    syncStudentAttemptsFromCloud(userId).then(() => {
      if (active) setSyncVersion((v) => v + 1);
    });

    const unsub = subscribeToLessonAssessments(() => {
      if (active) setSyncVersion((v) => v + 1);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [userId]);

  const assessment = useMemo(() => {
    void syncVersion;
    return getLessonAssessment(lessonId, lessonRef, lessonTitle);
  }, [lessonId, lessonRef, lessonTitle, syncVersion]);

  const visibleTypes = useMemo(() => getPublishedActivityTypes(assessment), [assessment]);

  const [localAttempts, setLocalAttempts] = useState(() =>
    getStudentLessonAttempt(userId, effectiveKey)
  );

  const savedAttempts = useMemo(() => {
    void syncVersion;
    const latestFromStore = getStudentLessonAttempt(userId, effectiveKey);
    return { ...localAttempts, ...latestFromStore };
  }, [userId, effectiveKey, localAttempts, syncVersion]);

  const [selectedType, setSelectedType] = useState(
    () =>
      (initialActivityType && visibleTypes.some((t) => t.id === initialActivityType)
        ? initialActivityType
        : visibleTypes[0]?.id) || "multiple-choice"
  );
  const activeType = visibleTypes.some((t) => t.id === selectedType)
    ? selectedType
    : visibleTypes[0]?.id || null;

  const [xpBanner, setXpBanner] = useState(null);
  const [timedOutTypeMap, setTimedOutTypeMap] = useState({});

  const mcQuestions = assessment.multipleChoice || [];
  const tfQuestions = assessment.trueFalse || [];
  const idQuestions = assessment.identification || [];
  const matchingData = assessment.matching || { instructions: "", pairs: [], options: [] };
  const matchPairs = matchingData.pairs || [];
  const matchOptions = matchingData.options || [];
  const sitQuestions = assessment.situational || [];

  // Stepper indices (0 .. total - 1 = Question 1..N; total = "End of quiz")
  const [mcStep, setMcStep] = useState(0);
  const [tfStep, setTfStep] = useState(0);
  const [idStep, setIdStep] = useState(0);
  const [matchStep, setMatchStep] = useState(0);
  const [sitStep, setSitStep] = useState(0);

  // 1. Multiple-Choice state
  const [mcAnswers, setMcAnswers] = useState(() => savedAttempts["multiple-choice"]?.answers || {});
  const [mcSubmitted, setMcSubmitted] = useState(() => Boolean(savedAttempts["multiple-choice"]));

  // 2. True or False state
  const [tfAnswers, setTfAnswers] = useState(() => savedAttempts["true-false"]?.answers || {});
  const [tfSubmitted, setTfSubmitted] = useState(() => Boolean(savedAttempts["true-false"]));

  // 3. Identification state
  const [idAnswers, setIdAnswers] = useState(() => savedAttempts["identification"]?.answers || {});
  const [idSubmitted, setIdSubmitted] = useState(() => Boolean(savedAttempts["identification"]));
  const [revealedHints, setRevealedHints] = useState({});

  // 4. Matching state
  const [matchAnswers, setMatchAnswers] = useState(() => savedAttempts["matching"]?.answers || {});
  const [matchSubmitted, setMatchSubmitted] = useState(() => Boolean(savedAttempts["matching"]));

  // 5. Situational state
  const [sitAnswers, setSitAnswers] = useState(() => savedAttempts["situational"]?.answers || {});
  const [sitSubmitted, setSitSubmitted] = useState(() => Boolean(savedAttempts["situational"]));

  // Live clock & per-activity session countdown state
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [timerStarts, setTimerStarts] = useState({});
  const latestAutoSubmitRef = useRef(null);

  const availability = useMemo(
    () => getAssessmentAvailability(assessment, nowMs),
    [assessment, nowMs]
  );

  const isActiveSubmitted =
    activeType === "multiple-choice"
      ? mcSubmitted
      : activeType === "true-false"
      ? tfSubmitted
      : activeType === "identification"
      ? idSubmitted
      : activeType === "matching"
      ? matchSubmitted
      : activeType === "situational"
      ? sitSubmitted
      : false;

  const timerKey = activeType ? `quiz_timer:${userId}:${effectiveKey}:${activeType}` : "";

  const handleClearTimer = (typeId) => {
    const k = `quiz_timer:${userId}:${effectiveKey}:${typeId}`;
    clearSessionTimer(k);
    setTimerStarts((prev) => {
      if (!(k in prev)) return prev;
      const next = { ...prev };
      delete next[k];
      return next;
    });
  };

  const handleResetTimer = (typeId) => {
    const k = `quiz_timer:${userId}:${effectiveKey}:${typeId}`;
    const now = startSessionTimer(k);
    setTimerStarts((prev) => ({ ...prev, [k]: now }));
    setTimedOutTypeMap((prev) => ({ ...prev, [typeId]: false }));
  };

  const notifyXP = (xp, label) => {
    if (onAwardXP && xp > 0) onAwardXP(xp);
    setXpBanner(`+${xp} XP earned for completing ${label}!`);
    setTimeout(() => setXpBanner(null), 4000);
  };

  const persistAttempt = async ({
    activityType,
    label,
    answers,
    score,
    maxScore,
    status = "completed",
    timedOut = false
  }) => {
    const liveAvail = getAssessmentAvailability(assessment, Date.now());
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 100;
    const { record, isFirstCompletion } = await saveStudentActivityAttempt({
      userId,
      studentName,
      lessonKey: effectiveKey,
      lessonTitle: assessment.unitTitle || lessonTitle,
      activityType,
      answers,
      score,
      maxScore,
      percentage,
      status,
      isLate: liveAvail.isPastDue,
      timedOut
    });
    handleClearTimer(activityType);
    setLocalAttempts((prev) => ({ ...prev, [activityType]: record }));
    if (isFirstCompletion) {
      notifyXP(25, label);
    }
  };

  // --- SUBMIT & RETAKE HANDLERS ---
  const handleSubmitMc = async (timedOut = false) => {
    const score = mcQuestions.reduce(
      (acc, q) => (mcAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    setMcSubmitted(true);
    setMcStep(mcQuestions.length);
    if (timedOut) setTimedOutTypeMap((prev) => ({ ...prev, "multiple-choice": true }));
    await persistAttempt({
      activityType: "multiple-choice",
      label: "Multiple-Choice Quiz",
      answers: mcAnswers,
      score,
      maxScore: mcQuestions.length,
      timedOut
    });
  };

  const handleRetakeMc = () => {
    if (availability.isClosed) return;
    setMcAnswers({});
    setMcSubmitted(false);
    setMcStep(0);
    handleResetTimer("multiple-choice");
  };

  const handleSubmitTf = async (timedOut = false) => {
    const score = tfQuestions.reduce((acc, q) => (tfAnswers[q.id] === q.answer ? acc + 1 : acc), 0);
    setTfSubmitted(true);
    setTfStep(tfQuestions.length);
    if (timedOut) setTimedOutTypeMap((prev) => ({ ...prev, "true-false": true }));
    await persistAttempt({
      activityType: "true-false",
      label: "True or False",
      answers: tfAnswers,
      score,
      maxScore: tfQuestions.length,
      timedOut
    });
  };

  const handleRetakeTf = () => {
    if (availability.isClosed) return;
    setTfAnswers({});
    setTfSubmitted(false);
    setTfStep(0);
    handleResetTimer("true-false");
  };

  const handleSubmitId = async (timedOut = false) => {
    const score = idQuestions.reduce(
      (acc, q) => (gradeIdentificationAnswer(idAnswers[q.id], q.acceptedAnswers) ? acc + 1 : acc),
      0
    );
    setIdSubmitted(true);
    setIdStep(idQuestions.length);
    if (timedOut) setTimedOutTypeMap((prev) => ({ ...prev, identification: true }));
    await persistAttempt({
      activityType: "identification",
      label: "Identification",
      answers: idAnswers,
      score,
      maxScore: idQuestions.length,
      timedOut
    });
  };

  const handleRetakeId = () => {
    if (availability.isClosed) return;
    setIdAnswers({});
    setIdSubmitted(false);
    setRevealedHints({});
    setIdStep(0);
    handleResetTimer("identification");
  };

  const handleSubmitMatch = async (timedOut = false) => {
    const score = matchPairs.reduce(
      (acc, p) => (matchAnswers[p.id] === p.rightId ? acc + 1 : acc),
      0
    );
    setMatchSubmitted(true);
    setMatchStep(matchPairs.length);
    if (timedOut) setTimedOutTypeMap((prev) => ({ ...prev, matching: true }));
    await persistAttempt({
      activityType: "matching",
      label: "Matching Type",
      answers: matchAnswers,
      score,
      maxScore: matchPairs.length,
      timedOut
    });
  };

  const handleRetakeMatch = () => {
    if (availability.isClosed) return;
    setMatchAnswers({});
    setMatchSubmitted(false);
    setMatchStep(0);
    handleResetTimer("matching");
  };

  const handleSubmitSit = async (timedOut = false) => {
    let coveredTotal = 0;
    let totalConcepts = 0;
    sitQuestions.forEach((q) => {
      const ev = evaluateSituationalResponse(sitAnswers[q.id] || "", q.keyConcepts || []);
      coveredTotal += ev.coveredCount;
      totalConcepts += ev.totalConcepts;
    });
    setSitSubmitted(true);
    setSitStep(sitQuestions.length);
    if (timedOut) setTimedOutTypeMap((prev) => ({ ...prev, situational: true }));
    await persistAttempt({
      activityType: "situational",
      label: "Short Situational Analysis",
      answers: sitAnswers,
      score: coveredTotal,
      maxScore: Math.max(totalConcepts, 1),
      status: "submitted",
      timedOut
    });
  };

  const handleRetakeSit = () => {
    if (availability.isClosed) return;
    setSitSubmitted(false);
    setSitStep(0);
    handleResetTimer("situational");
  };

  // Keep latest auto-submit callback fresh without restarting the interval on every keystroke
  useEffect(() => {
    latestAutoSubmitRef.current = () => {
      if (activeType === "multiple-choice" && !mcSubmitted && mcQuestions.length > 0) {
        handleSubmitMc(true);
      } else if (activeType === "true-false" && !tfSubmitted && tfQuestions.length > 0) {
        handleSubmitTf(true);
      } else if (activeType === "identification" && !idSubmitted && idQuestions.length > 0) {
        handleSubmitId(true);
      } else if (activeType === "matching" && !matchSubmitted && matchPairs.length > 0) {
        handleSubmitMatch(true);
      } else if (activeType === "situational" && !sitSubmitted && sitQuestions.length > 0) {
        handleSubmitSit(true);
      }
    };
  });

  // Live 1-second timer tick for countdown + deadline status
  useEffect(() => {
    if (!timerKey) return undefined;
    const totalSecs = availability.timeLimitMinutes * 60;
    let fired = false;

    const tick = () => {
      const now = Date.now();
      setNowMs(now);

      if (availability.hasTimeLimit && !isActiveSubmitted && !availability.isClosed) {
        let start = NaN;
        try {
          start = Number(sessionStorage.getItem(timerKey));
        } catch {
          start = NaN;
        }
        if (!Number.isFinite(start) || start <= 0) {
          start = now;
          try {
            sessionStorage.setItem(timerKey, String(start));
          } catch {
            // ignore storage errors
          }
        }
        setTimerStarts((prev) => (prev[timerKey] === start ? prev : { ...prev, [timerKey]: start }));
        const remaining = Math.max(0, totalSecs - Math.floor((now - start) / 1000));
        if (remaining <= 0 && !fired) {
          fired = true;
          latestAutoSubmitRef.current?.();
        }
      }
    };

    const bootId = setTimeout(tick, 0);
    const intervalId = setInterval(tick, 1000);
    return () => {
      clearTimeout(bootId);
      clearInterval(intervalId);
    };
  }, [
    timerKey,
    availability.hasTimeLimit,
    availability.timeLimitMinutes,
    availability.isClosed,
    isActiveSubmitted
  ]);

  const remainingSeconds = useMemo(() => {
    if (!availability.hasTimeLimit || !timerKey) return null;
    const start = timerStarts[timerKey] || nowMs;
    const elapsed = Math.floor((nowMs - start) / 1000);
    return Math.max(0, availability.timeLimitMinutes * 60 - elapsed);
  }, [availability.hasTimeLimit, availability.timeLimitMinutes, timerKey, timerStarts, nowMs]);

  // =========================================================================
  // SHARED TWO-COLUMN NEO-LMS QUIZ SHELL (Left Question Card | Right Status + Questions Timeline)
  // =========================================================================
  const renderQuizShell = ({
    typeId,
    total,
    currentStep, // 0..total-1 for Question 1..N; total for End of quiz
    setStep,
    answeredCount,
    submitted,
    score,
    maxScore,
    isSituational = false,
    situationalAttempt = null,
    getQuestionState, // (idx) => "correct" | "wrong" | "answered" | "empty"
    pointLabel = "1 Point",
    submitLabel = "Submit Quiz",
    onSubmit,
    onRetake,
    renderQuestionBody
  }) => {
    const safeStep = Math.min(Math.max(currentStep, 0), total);
    const isEndStep = safeStep === total;
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const unansweredIndices = Array.from({ length: total })
      .map((_, i) => i)
      .filter((i) => getQuestionState(i) === "empty");

    const attemptRecord = savedAttempts[typeId] || null;
    const wasSubmittedLate = isAttemptLate(attemptRecord, assessment);
    const wasTimedOut = Boolean(timedOutTypeMap[typeId] || attemptRecord?.timedOut);
    const blockedByDeadline = availability.isClosed && !submitted;

    // Timer urgency coloring
    const timerUrgent =
      availability.hasTimeLimit && !submitted && remainingSeconds !== null && remainingSeconds <= 60;
    const timerWarning =
      availability.hasTimeLimit &&
      !submitted &&
      remainingSeconds !== null &&
      remainingSeconds > 60 &&
      remainingSeconds <= 120;

    return (
      <div className="space-y-4">
        {/* Late Submission Notice (Past Due but Late Allowed) */}
        {availability.isPastDue && availability.allowLateSubmissions && !submitted && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              This assessment passed its due date ({formatDueDateDisplay(availability.dueDate)}).
              Late submissions are enabled and will be tagged as <strong>Late</strong>.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] gap-5 items-start">
          {/* LEFT COLUMN: MAIN QUESTION CARD, LOCKED CARD, OR END OF QUIZ CARD */}
          <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
            {blockedByDeadline ? (
              <div className="py-8 text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="text-base font-bold text-[#002D62]">Submissions Closed</div>
                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  The due date ({formatDueDateDisplay(availability.dueDate)}) has passed and late
                  submissions are disabled by your instructor.
                </p>
                {onDone && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onDone}
                      className="px-5 py-2 rounded-lg bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold cursor-pointer"
                    >
                      Back
                    </button>
                  </div>
                )}
              </div>
            ) : !isEndStep ? (
              <div className="space-y-5">
                {/* Header: Question X of N (left) + 1 Point (right) */}
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-[#002D62]">
                    Question {safeStep + 1} of {total}
                  </h2>
                  <span className="text-xs sm:text-sm font-medium text-slate-400 shrink-0">
                    {pointLabel}
                  </span>
                </div>

                {/* Active Question Prompt & Answer Controls */}
                {renderQuestionBody(safeStep)}

                {/* Bottom Action Bar (< Previous on left if > Q1, Continue > on right) */}
                <div className="pt-3 flex items-center justify-between gap-3">
                  <div>
                    {safeStep > 0 && (
                      <button
                        type="button"
                        onClick={() => setStep(safeStep - 1)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-600 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Previous</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(safeStep + 1)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#002D62] hover:bg-[#001F44] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>Continue</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* END OF QUIZ SUMMARY / SUBMISSION / SCORE CARD */
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-[#002D62]">End of quiz</h2>
                  <span className="text-xs sm:text-sm font-medium text-slate-400">
                    {answeredCount} of {total} answered
                  </span>
                </div>

                {!submitted ? (
                  <>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {unansweredIndices.length === 0
                        ? `You have answered all ${total} ${total === 1 ? "question" : "questions"}. You can review any item from the list on the right or submit your quiz below.`
                        : `You still have ${unansweredIndices.length} unanswered ${unansweredIndices.length === 1 ? "question" : "questions"}. Click any unanswered item below to complete it before submitting.`}
                    </p>

                    {/* Clickable Question Readiness Checklist */}
                    <div className="space-y-2">
                      {Array.from({ length: total }).map((_, idx) => {
                        const st = getQuestionState(idx);
                        const isDone = st !== "empty";
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setStep(idx)}
                            className={`w-full px-4 py-2.5 rounded-lg text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                              isDone
                                ? "bg-[#F1F3F7] hover:bg-[#E7ECF4] text-slate-800"
                                : "bg-amber-50/80 hover:bg-amber-100/70 border border-amber-200 text-amber-900"
                            }`}
                          >
                            <span className="font-medium">Question {idx + 1}</span>
                            <span
                              className={`text-xs font-semibold flex items-center gap-1 ${
                                isDone ? "text-emerald-700" : "text-amber-700"
                              }`}
                            >
                              {isDone ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Answered
                                </>
                              ) : (
                                "Unanswered — Click to answer"
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(Math.max(0, total - 1))}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-600 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Back to Question {total}</span>
                      </button>

                      <button
                        type="button"
                        disabled={unansweredIndices.length > 0}
                        onClick={() => onSubmit(false)}
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#002D62] hover:bg-[#001F44] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Check className="h-4 w-4" />
                        <span>{submitLabel}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  /* POST-SUBMISSION SCORE SUMMARY */
                  <div className="space-y-5">
                    {wasTimedOut && (
                      <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                        <Clock className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>Time limit reached — your answers were automatically submitted.</span>
                      </div>
                    )}

                    <div className="p-5 rounded-xl bg-[#F4F7FB] border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        {isSituational ? (
                          situationalAttempt?.status === "graded" &&
                          situationalAttempt?.facultyScore !== null ? (
                            <div className="h-14 w-14 rounded-full bg-[#002D62] text-white font-mono text-sm font-bold flex items-center justify-center shrink-0">
                              {situationalAttempt.facultyScore}%
                            </div>
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                              <Clock className="h-6 w-6" />
                            </div>
                          )
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-[#002D62] text-white font-mono text-sm font-bold flex items-center justify-center shrink-0">
                            {pct}%
                          </div>
                        )}

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-[#002D62]">
                              {isSituational
                                ? situationalAttempt?.status === "graded" &&
                                  situationalAttempt?.facultyScore !== null
                                  ? `Faculty Score: ${situationalAttempt.facultyScore}%`
                                  : "Submitted for Faculty Review"
                                : `Score: ${score} / ${maxScore} Correct`}
                            </span>
                            {wasSubmittedLate && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold">
                                Late Submission
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {isSituational
                              ? situationalAttempt?.facultyFeedback ||
                                "Your written response has been recorded and sent to your instructor."
                              : "Click any question below or in the Questions list to review correct answers."}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Clickable Graded Breakdown */}
                    <div className="space-y-2">
                      {Array.from({ length: total }).map((_, idx) => {
                        const st = getQuestionState(idx);
                        const isRight = st === "correct";
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setStep(idx)}
                            className="w-full px-4 py-2.5 rounded-lg bg-[#F1F3F7] hover:bg-[#E7ECF4] text-left text-sm flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="font-medium text-slate-800">Question {idx + 1}</span>
                            {isSituational ? (
                              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                                <CheckCircle2 className="h-4 w-4" /> Submitted
                              </span>
                            ) : isRight ? (
                              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                                <CheckCircle2 className="h-4 w-4" /> Correct
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-rose-600 flex items-center gap-1">
                                <XCircle className="h-4 w-4" /> Incorrect — Review
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      {!availability.isClosed ? (
                        <button
                          type="button"
                          onClick={onRetake}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#002D62] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{isSituational ? "Edit Response" : "Retake Quiz"}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Retakes closed (past due)</span>
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setStep(0)}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
                        >
                          <span>Review Answers</span>
                        </button>
                        {onDone && (
                          <button
                            type="button"
                            onClick={onDone}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#002D62] hover:bg-[#001F44] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
                          >
                            <span>Done</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* RIGHT COLUMN: STATUS CARD + QUESTIONS TIMELINE CARD */}
          <div className="space-y-4 lg:sticky lg:top-6">
            {/* Card 1: Status */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3">
              <h3 className="text-base font-bold text-[#002D62]">Status</h3>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2 flex items-center justify-between gap-2 text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    <Clock
                      className={`h-3.5 w-3.5 shrink-0 ${
                        timerUrgent
                          ? "text-rose-600 animate-pulse"
                          : timerWarning
                          ? "text-amber-500"
                          : "text-slate-400"
                      }`}
                    />
                    <span>Time left:</span>
                  </span>
                  {submitted ? (
                    <span className="font-semibold text-emerald-700">
                      {wasTimedOut ? "Time up" : "Submitted"}
                    </span>
                  ) : blockedByDeadline ? (
                    <span className="font-semibold text-rose-600">Closed</span>
                  ) : availability.hasTimeLimit && remainingSeconds !== null ? (
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded-md ${
                        timerUrgent
                          ? "bg-rose-100 text-rose-700"
                          : timerWarning
                          ? "bg-amber-100 text-amber-800"
                          : "bg-[#002D62]/10 text-[#002D62]"
                      }`}
                    >
                      {formatCountdown(remainingSeconds)}
                    </span>
                  ) : (
                    <span className="font-medium text-slate-500">No limit</span>
                  )}
                </div>

                {availability.hasDueDate && (
                  <div className="py-2 flex items-center justify-between gap-2 text-slate-600">
                    <span className="inline-flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>Due:</span>
                    </span>
                    <span
                      className={`font-medium text-right ${
                        availability.isPastDue ? "text-rose-600 font-semibold" : "text-slate-700"
                      }`}
                    >
                      {formatDueDateDisplay(availability.dueDate)}
                    </span>
                  </div>
                )}

                <div className="py-2 flex items-center justify-between gap-2 text-slate-600">
                  <span>Late submissions:</span>
                  <span
                    className={`font-semibold ${
                      availability.allowLateSubmissions ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {availability.allowLateSubmissions ? "Allowed" : "Not allowed"}
                  </span>
                </div>

                <div className="pt-2.5 flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <button
                    type="button"
                    onClick={() => setShowInstructionsModal(true)}
                    className="text-[#002D62] hover:underline font-semibold cursor-pointer text-left"
                  >
                    Pop up instructions
                  </button>
                </div>
              </div>
            </Card>

            {/* Card 2: Questions Vertical Connected Timeline */}
            {!blockedByDeadline && (
              <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3.5">
                <h3 className="text-base font-bold text-[#002D62]">Questions</h3>

                <div className="relative pl-1">
                  {Array.from({ length: total + 1 }).map((_, idx) => {
                    const isEnd = idx === total;
                    const isCur = idx === safeStep;
                    const state = isEnd
                      ? submitted
                        ? "correct"
                        : "empty"
                      : getQuestionState(idx);

                    let dotClass = "bg-slate-300";
                    let textClass = "text-slate-500 hover:text-[#002D62]";

                    if (submitted && !isEnd) {
                      if (state === "correct") {
                        dotClass = "bg-emerald-500";
                        textClass = isCur ? "text-emerald-800 font-bold" : "text-emerald-700";
                      } else {
                        dotClass = "bg-rose-500";
                        textClass = isCur ? "text-rose-800 font-bold" : "text-rose-600";
                      }
                    } else if (isCur) {
                      dotClass = "bg-[#002D62] ring-4 ring-[#002D62]/15";
                      textClass = "text-[#002D62] font-bold";
                    } else if (state === "answered" || (isEnd && submitted)) {
                      dotClass = "bg-[#002D62]/55";
                      textClass = "text-slate-700 font-medium hover:text-[#002D62]";
                    }

                    return (
                      <div key={idx} className="relative flex items-center gap-4 pb-3.5 last:pb-0">
                        {/* Vertical connector line to next item */}
                        {idx < total && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[4.5px] top-3.5 bottom-0 w-[1.5px] bg-slate-200"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => setStep(idx)}
                          className="flex items-center gap-4 text-left w-full group cursor-pointer"
                        >
                          <span
                            className={`relative z-10 h-2.5 w-2.5 rounded-full shrink-0 transition-all ${dotClass}`}
                          />
                          <span className={`text-xs transition-colors ${textClass}`}>
                            {isEnd ? "End of quiz" : `Question ${idx + 1}`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Empty state if Faculty has no active published activities
  if (visibleTypes.length === 0) {
    return (
      <Card className="p-10 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-center space-y-2.5">
        <ClipboardCheck className="h-8 w-8 text-slate-300 mx-auto" />
        <div className="text-sm font-bold text-[#002D62]">No Assessment Activities Active</div>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your instructor has not published any assessment questions for this lesson yet.
        </p>
      </Card>
    );
  }

  const showTypeSwitcher = !initialActivityType && visibleTypes.length > 1;
  const activeMeta = ACTIVITY_TYPES.find((t) => t.id === activeType) || ACTIVITY_TYPES[0];

  return (
    <div className="space-y-4">
      {/* Compact Multi-Type Pill Switcher (only shown if multiple types and not locked to 1 specific activity) */}
      {showTypeSwitcher && (
        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-2xl sm:rounded-full border border-slate-200/90 shadow-xs w-fit">
          {visibleTypes.map((type) => {
            const isSel = activeType === type.id;
            const isDone = Boolean(savedAttempts[type.id]);
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => setSelectedType(type.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSel
                    ? "bg-[#002D62] text-white shadow-2xs"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {isDone && (
                  <Check
                    className={`h-3.5 w-3.5 stroke-[2.5] ${
                      isSel ? "text-emerald-300" : "text-emerald-600"
                    }`}
                  />
                )}
                <span>{type.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle XP Earned Toast */}
      {xpBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{xpBanner}</span>
        </div>
      )}

      {/* =====================================================================
          1. MULTIPLE-CHOICE QUIZ
         ===================================================================== */}
      {activeType === "multiple-choice" && mcQuestions.length > 0 && (() => {
        const answeredCount = mcQuestions.filter((item) => mcAnswers[item.id] !== undefined).length;
        const score = mcQuestions.reduce(
          (acc, item) => (mcAnswers[item.id] === item.correctIndex ? acc + 1 : acc),
          0
        );

        return renderQuizShell({
          typeId: "multiple-choice",
          total: mcQuestions.length,
          currentStep: mcStep,
          setStep: setMcStep,
          answeredCount,
          submitted: mcSubmitted,
          score,
          maxScore: mcQuestions.length,
          pointLabel: "1 Point",
          submitLabel: "Submit Quiz",
          onSubmit: handleSubmitMc,
          onRetake: handleRetakeMc,
          getQuestionState: (idx) => {
            const item = mcQuestions[idx];
            if (!item) return "empty";
            if (mcSubmitted) return mcAnswers[item.id] === item.correctIndex ? "correct" : "wrong";
            return mcAnswers[item.id] !== undefined ? "answered" : "empty";
          },
          renderQuestionBody: (idx) => {
            const q = mcQuestions[idx];
            const selected = mcAnswers[q.id];
            const isCorrect = selected === q.correctIndex;

            return (
              <div className="space-y-4">
                <p className="text-[15px] text-slate-700 leading-relaxed">{q.question}</p>

                <div className="text-xs italic text-slate-500 pt-1">
                  Select the correct response:
                </div>

                <div className="space-y-2.5">
                  {(q.options || []).map((opt, optIdx) => {
                    const isSel = selected === optIdx;
                    const isAns = q.correctIndex === optIdx;

                    let rowStyle =
                      "bg-[#F1F3F7] hover:bg-[#E7ECF4] border-transparent text-slate-800";
                    if (mcSubmitted) {
                      if (isAns) {
                        rowStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 font-medium";
                      } else if (isSel && !isAns) {
                        rowStyle = "bg-rose-50 border-rose-400 text-rose-900";
                      } else {
                        rowStyle = "bg-[#F5F7FA] border-transparent text-slate-400";
                      }
                    } else if (isSel) {
                      rowStyle =
                        "bg-[#002D62]/[0.07] border-[#002D62] text-[#002D62] font-medium";
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={mcSubmitted}
                        onClick={() => setMcAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-all flex items-center justify-between gap-3 ${rowStyle} ${
                          mcSubmitted ? "cursor-default" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              mcSubmitted && isAns
                                ? "border-emerald-600 bg-white"
                                : mcSubmitted && isSel && !isAns
                                ? "border-rose-500 bg-white"
                                : isSel
                                ? "border-[#002D62] bg-white"
                                : "border-slate-400 bg-white"
                            }`}
                          >
                            {isSel && (
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  mcSubmitted && !isAns
                                    ? "bg-rose-500"
                                    : mcSubmitted && isAns
                                    ? "bg-emerald-600"
                                    : "bg-[#002D62]"
                                }`}
                              />
                            )}
                            {mcSubmitted && isAns && !isSel && (
                              <span className="h-2 w-2 rounded-full bg-emerald-600" />
                            )}
                          </span>
                          <span className="leading-snug">
                            {opt || `Option ${String.fromCharCode(65 + optIdx)}`}
                          </span>
                        </div>

                        {mcSubmitted && isAns && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        )}
                        {mcSubmitted && isSel && !isAns && (
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {mcSubmitted && q.explanation && (
                  <div
                    className={`p-3.5 rounded-lg text-xs leading-relaxed border ${
                      isCorrect
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-amber-50/80 border-amber-200 text-amber-950"
                    }`}
                  >
                    <span className="font-bold">Explanation:</span> {q.explanation}
                  </div>
                )}
              </div>
            );
          }
        });
      })()}

      {/* =====================================================================
          2. TRUE OR FALSE
         ===================================================================== */}
      {activeType === "true-false" && tfQuestions.length > 0 && (() => {
        const answeredCount = tfQuestions.filter((item) => tfAnswers[item.id] !== undefined).length;
        const score = tfQuestions.reduce(
          (acc, item) => (tfAnswers[item.id] === item.answer ? acc + 1 : acc),
          0
        );

        return renderQuizShell({
          typeId: "true-false",
          total: tfQuestions.length,
          currentStep: tfStep,
          setStep: setTfStep,
          answeredCount,
          submitted: tfSubmitted,
          score,
          maxScore: tfQuestions.length,
          pointLabel: "1 Point",
          submitLabel: "Submit Quiz",
          onSubmit: handleSubmitTf,
          onRetake: handleRetakeTf,
          getQuestionState: (idx) => {
            const item = tfQuestions[idx];
            if (!item) return "empty";
            if (tfSubmitted) return tfAnswers[item.id] === item.answer ? "correct" : "wrong";
            return tfAnswers[item.id] !== undefined ? "answered" : "empty";
          },
          renderQuestionBody: (idx) => {
            const q = tfQuestions[idx];
            const selected = tfAnswers[q.id];
            const isCorrect = selected === q.answer;

            return (
              <div className="space-y-4">
                <p className="text-[15px] text-slate-700 leading-relaxed">{q.statement}</p>

                <div className="text-xs italic text-slate-500 pt-1">
                  Select the correct response:
                </div>

                <div className="space-y-2.5">
                  {[true, false].map((val) => {
                    const isSel = selected === val;
                    const isAns = q.answer === val;

                    let rowStyle =
                      "bg-[#F1F3F7] hover:bg-[#E7ECF4] border-transparent text-slate-800";
                    if (tfSubmitted) {
                      if (isAns) {
                        rowStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 font-medium";
                      } else if (isSel && !isAns) {
                        rowStyle = "bg-rose-50 border-rose-400 text-rose-900";
                      } else {
                        rowStyle = "bg-[#F5F7FA] border-transparent text-slate-400";
                      }
                    } else if (isSel) {
                      rowStyle =
                        "bg-[#002D62]/[0.07] border-[#002D62] text-[#002D62] font-medium";
                    }

                    return (
                      <button
                        key={String(val)}
                        type="button"
                        disabled={tfSubmitted}
                        onClick={() => setTfAnswers((prev) => ({ ...prev, [q.id]: val }))}
                        className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-all flex items-center justify-between gap-3 ${rowStyle} ${
                          tfSubmitted ? "cursor-default" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              tfSubmitted && isAns
                                ? "border-emerald-600 bg-white"
                                : tfSubmitted && isSel && !isAns
                                ? "border-rose-500 bg-white"
                                : isSel
                                ? "border-[#002D62] bg-white"
                                : "border-slate-400 bg-white"
                            }`}
                          >
                            {isSel && (
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  tfSubmitted && !isAns
                                    ? "bg-rose-500"
                                    : tfSubmitted && isAns
                                    ? "bg-emerald-600"
                                    : "bg-[#002D62]"
                                }`}
                              />
                            )}
                            {tfSubmitted && isAns && !isSel && (
                              <span className="h-2 w-2 rounded-full bg-emerald-600" />
                            )}
                          </span>
                          <span>{val ? "True" : "False"}</span>
                        </div>

                        {tfSubmitted && isAns && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        )}
                        {tfSubmitted && isSel && !isAns && (
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {tfSubmitted && q.explanation && (
                  <div
                    className={`p-3.5 rounded-lg text-xs leading-relaxed border ${
                      isCorrect
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-amber-50/80 border-amber-200 text-amber-950"
                    }`}
                  >
                    <span className="font-bold">Explanation:</span> {q.explanation}
                  </div>
                )}
              </div>
            );
          }
        });
      })()}

      {/* =====================================================================
          3. IDENTIFICATION OF CYBERCRIME TERMS
         ===================================================================== */}
      {activeType === "identification" && idQuestions.length > 0 && (() => {
        const answeredCount = idQuestions.filter(
          (item) => (idAnswers[item.id] || "").trim().length > 0
        ).length;
        const score = idQuestions.reduce(
          (acc, item) =>
            gradeIdentificationAnswer(idAnswers[item.id], item.acceptedAnswers) ? acc + 1 : acc,
          0
        );

        return renderQuizShell({
          typeId: "identification",
          total: idQuestions.length,
          currentStep: idStep,
          setStep: setIdStep,
          answeredCount,
          submitted: idSubmitted,
          score,
          maxScore: idQuestions.length,
          pointLabel: "1 Point",
          submitLabel: "Submit Answers",
          onSubmit: handleSubmitId,
          onRetake: handleRetakeId,
          getQuestionState: (idx) => {
            const item = idQuestions[idx];
            if (!item) return "empty";
            if (idSubmitted) {
              return gradeIdentificationAnswer(idAnswers[item.id], item.acceptedAnswers)
                ? "correct"
                : "wrong";
            }
            return (idAnswers[item.id] || "").trim().length > 0 ? "answered" : "empty";
          },
          renderQuestionBody: (idx) => {
            const q = idQuestions[idx];
            const userVal = idAnswers[q.id] || "";
            const isCorrect =
              idSubmitted && gradeIdentificationAnswer(userVal, q.acceptedAnswers);

            return (
              <div className="space-y-4">
                <p className="text-[15px] text-slate-700 leading-relaxed">{q.prompt}</p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs italic text-slate-500">Type the correct answer:</span>
                  {!idSubmitted && q.hint && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold cursor-pointer"
                    >
                      <Lightbulb className="h-3 w-3" />
                      <span>{revealedHints[q.id] ? "Hide Hint" : "Hint"}</span>
                    </button>
                  )}
                </div>

                {!idSubmitted && revealedHints[q.id] && q.hint && (
                  <div className="px-3.5 py-2 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
                    <span className="font-semibold">Hint:</span> {q.hint}
                  </div>
                )}

                <input
                  type="text"
                  disabled={idSubmitted}
                  placeholder="Enter your answer..."
                  value={userVal}
                  onChange={(e) => setIdAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !idSubmitted) {
                      setIdStep((s) => Math.min(idQuestions.length, s + 1));
                    }
                  }}
                  className={`w-full px-4 py-3.5 text-sm rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-[#002D62]/20 ${
                    idSubmitted
                      ? isCorrect
                        ? "bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold"
                        : "bg-rose-50 border-rose-400 text-rose-900"
                      : "bg-[#F1F3F7] focus:bg-white border-transparent focus:border-[#002D62] text-slate-900"
                  }`}
                />

                {idSubmitted && (
                  <div
                    className={`p-3.5 rounded-lg text-xs leading-relaxed border space-y-1 ${
                      isCorrect
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-amber-50/80 border-amber-200 text-amber-950"
                    }`}
                  >
                    <div>
                      <span className="font-bold">Correct Answer:</span> {q.displayAnswer}
                    </div>
                    {q.explanation && <div>{q.explanation}</div>}
                  </div>
                )}
              </div>
            );
          }
        });
      })()}

      {/* =====================================================================
          4. MATCHING TYPE
         ===================================================================== */}
      {activeType === "matching" && matchPairs.length > 0 && (() => {
        const answeredCount = matchPairs.filter((p) => Boolean(matchAnswers[p.id])).length;
        const score = matchPairs.reduce(
          (acc, p) => (matchAnswers[p.id] === p.rightId ? acc + 1 : acc),
          0
        );

        return renderQuizShell({
          typeId: "matching",
          total: matchPairs.length,
          currentStep: matchStep,
          setStep: setMatchStep,
          answeredCount,
          submitted: matchSubmitted,
          score,
          maxScore: matchPairs.length,
          pointLabel: "1 Point",
          submitLabel: "Submit Matches",
          onSubmit: handleSubmitMatch,
          onRetake: handleRetakeMatch,
          getQuestionState: (idx) => {
            const p = matchPairs[idx];
            if (!p) return "empty";
            if (matchSubmitted) return matchAnswers[p.id] === p.rightId ? "correct" : "wrong";
            return matchAnswers[p.id] ? "answered" : "empty";
          },
          renderQuestionBody: (idx) => {
            const pair = matchPairs[idx];
            const chosenId = matchAnswers[pair.id];

            return (
              <div className="space-y-4">
                <p className="text-[15px] font-semibold text-slate-800 leading-relaxed">
                  {pair.left}
                </p>

                <div className="text-xs italic text-slate-500 pt-1">
                  Select the matching definition:
                </div>

                <div className="space-y-2.5">
                  {matchOptions.map((opt) => {
                    const isSel = chosenId === opt.id;
                    const isAns = pair.rightId === opt.id;

                    let rowStyle =
                      "bg-[#F1F3F7] hover:bg-[#E7ECF4] border-transparent text-slate-800";
                    if (matchSubmitted) {
                      if (isAns) {
                        rowStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 font-medium";
                      } else if (isSel && !isAns) {
                        rowStyle = "bg-rose-50 border-rose-400 text-rose-900";
                      } else {
                        rowStyle = "bg-[#F5F7FA] border-transparent text-slate-400";
                      }
                    } else if (isSel) {
                      rowStyle =
                        "bg-[#002D62]/[0.07] border-[#002D62] text-[#002D62] font-medium";
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={matchSubmitted}
                        onClick={() => setMatchAnswers((prev) => ({ ...prev, [pair.id]: opt.id }))}
                        className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-all flex items-center justify-between gap-3 ${rowStyle} ${
                          matchSubmitted ? "cursor-default" : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              matchSubmitted && isAns
                                ? "border-emerald-600 bg-white"
                                : matchSubmitted && isSel && !isAns
                                ? "border-rose-500 bg-white"
                                : isSel
                                ? "border-[#002D62] bg-white"
                                : "border-slate-400 bg-white"
                            }`}
                          >
                            {isSel && (
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  matchSubmitted && !isAns
                                    ? "bg-rose-500"
                                    : matchSubmitted && isAns
                                    ? "bg-emerald-600"
                                    : "bg-[#002D62]"
                                }`}
                              />
                            )}
                            {matchSubmitted && isAns && !isSel && (
                              <span className="h-2 w-2 rounded-full bg-emerald-600" />
                            )}
                          </span>
                          <span className="leading-snug">{opt.text}</span>
                        </div>
                        {matchSubmitted && isAns && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        )}
                        {matchSubmitted && isSel && !isAns && (
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }
        });
      })()}

      {/* =====================================================================
          5. SHORT SITUATIONAL ANALYSIS
         ===================================================================== */}
      {activeType === "situational" && sitQuestions.length > 0 && (() => {
        const answeredCount = sitQuestions.filter(
          (item) => (sitAnswers[item.id] || "").trim().length > 0
        ).length;
        const attempt = savedAttempts["situational"];

        return renderQuizShell({
          typeId: "situational",
          total: sitQuestions.length,
          currentStep: sitStep,
          setStep: setSitStep,
          answeredCount,
          submitted: sitSubmitted,
          score: attempt?.facultyScore ?? 0,
          maxScore: 100,
          isSituational: true,
          situationalAttempt: attempt,
          pointLabel: "Faculty Graded",
          submitLabel: "Submit Analysis",
          onSubmit: handleSubmitSit,
          onRetake: handleRetakeSit,
          getQuestionState: (idx) => {
            const item = sitQuestions[idx];
            if (!item) return "empty";
            if (sitSubmitted) return "correct";
            return (sitAnswers[item.id] || "").trim().length > 0 ? "answered" : "empty";
          },
          renderQuestionBody: (idx) => {
            const q = sitQuestions[idx];
            const text = sitAnswers[q.id] || "";
            const ev = evaluateSituationalResponse(text, q.keyConcepts || []);
            const minWords = q.minWords || 15;

            return (
              <div className="space-y-4">
                {q.title && <div className="text-sm font-bold text-[#002D62]">{q.title}</div>}
                {q.scenario && (
                  <p className="text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                    {q.scenario}
                  </p>
                )}

                {Array.isArray(q.guidingQuestions) &&
                  q.guidingQuestions.filter(Boolean).length > 0 && (
                    <div className="space-y-1 text-sm text-slate-700">
                      {q.guidingQuestions.filter(Boolean).map((gq, gIdx) => (
                        <div key={gIdx}>
                          {gIdx + 1}) {gq}
                        </div>
                      ))}
                    </div>
                  )}

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="italic text-slate-500">Write your analytical response:</span>
                  <span
                    className={`font-mono font-semibold ${
                      ev.wordCount >= minWords ? "text-emerald-700" : "text-slate-400"
                    }`}
                  >
                    {ev.wordCount} / {minWords}+ words
                  </span>
                </div>

                <textarea
                  rows={6}
                  disabled={sitSubmitted}
                  placeholder="Write your analysis and legal/forensic justification here..."
                  value={text}
                  onChange={(e) => setSitAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  className="w-full p-3.5 text-sm rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#002D62]/20 disabled:opacity-75"
                />

                {sitSubmitted && q.modelAnswer && (
                  <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Model Analytical Guide</span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-line">{q.modelAnswer}</p>
                  </div>
                )}
              </div>
            );
          }
        });
      })()}

      {/* POP UP INSTRUCTIONS MODAL */}
      {showInstructionsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowInstructionsModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-[#002D62] font-serif">
                {activeMeta?.title || "Assessment Instructions"}
              </h3>
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
              {activeMeta?.description && <p>{activeMeta.description}</p>}

              <div className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Time Limit:</span>
                  <span className="font-semibold text-[#002D62]">
                    {availability.hasTimeLimit
                      ? `${availability.timeLimitMinutes} minutes (auto-submits)`
                      : "No time limit"}
                  </span>
                </div>
                {availability.hasDueDate && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Due Date:</span>
                    <span className="font-semibold text-slate-800">
                      {formatDueDateDisplay(availability.dueDate)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Late Submissions:</span>
                  <span
                    className={`font-semibold ${
                      availability.allowLateSubmissions ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {availability.allowLateSubmissions ? "Allowed (tagged Late)" : "Not allowed"}
                  </span>
                </div>
              </div>

              {assessment.purpose && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Purpose
                  </div>
                  <p className="mt-0.5 text-slate-700">{assessment.purpose}</p>
                </div>
              )}
              {assessment.expectedOutput && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Expected Output
                  </div>
                  <p className="mt-0.5 text-slate-700">{assessment.expectedOutput}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                size="sm"
                onClick={() => setShowInstructionsModal(false)}
                className="px-5 bg-[#002D62] hover:bg-[#001F44] text-white rounded-lg cursor-pointer"
              >
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
