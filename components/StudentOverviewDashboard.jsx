"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Terminal,
  Award,
  MessageSquare,
  UserCheck,
  ChevronRight,
  Clock,
  Check,
  Lock,
  Play,
  HelpCircle,
  FileEdit,
  Calendar,
  CheckCircle2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  getLessonAssessment,
  getPublishedActivityTypes,
  getAssessmentAvailability,
  isAttemptLate,
  getViewedLessons,
  getHiddenLessonsMap
} from "@/lib/lessonAssessmentsService";
import { fetchForensicCases } from "@/lib/forensicCasesService";

const GRADING_SCALE = [
  { min: 96, grade: "1.0" },
  { min: 92, grade: "1.2" },
  { min: 88, grade: "1.3" },
  { min: 84, grade: "1.5" },
  { min: 80, grade: "1.8" },
  { min: 75, grade: "2.2" },
  { min: 60, grade: "2.8" },
  { min: 0, grade: "3.0" }
];

function percentageToGrade(pct) {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return "—";
  const val = Math.round(Number(pct));
  const match = GRADING_SCALE.find((row) => val >= row.min);
  return match ? match.grade : "3.0";
}

function formatDueFriendly(iso) {
  if (!iso) return "No deadline";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No deadline";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function SimpleGradeRing({ pct, grade }) {
  const hasScore = pct !== null && pct !== undefined;
  const safePct = hasScore ? Math.max(0, Math.min(100, Number(pct) || 0)) : 0;
  const ringColor = !hasScore
    ? "#cbd5e1"
    : safePct >= 75
    ? "#15803d"
    : safePct >= 60
    ? "#d97706"
    : "#e11d48";

  return (
    <div
      className="relative h-24 w-24 rounded-full flex items-center justify-center mx-auto shrink-0"
      style={{
        background: `conic-gradient(${ringColor} ${safePct * 3.6}deg, #e2e8f0 0deg)`
      }}
    >
      <div className="h-[76px] w-[76px] rounded-full bg-white flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-[#002D62] leading-none">
          {hasScore ? grade : "—"}
        </span>
        <span className="text-[11px] text-slate-500 font-medium mt-1">
          {hasScore ? `${safePct}%` : "No score yet"}
        </span>
      </div>
    </div>
  );
}

export default function StudentOverviewDashboard({
  userProfile = {},
  dynamicCourseData = { sections: [] },
  allLessonAttempts = {},
  refreshTick = 0,
  userId = "guest-student",
  totalStudentPoints = 0,
  unlockedBadgesCount = 0,
  unreadMessagesCount = 0,
  resolveLessonRef,
  onNavigate,
  onOpenMessages
}) {
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [customCases, setCustomCases] = useState([]);

  useEffect(() => {
    const id = setInterval(() => setClockNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetchForensicCases().then((list) => {
      if (active && Array.isArray(list)) {
        setCustomCases(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const displayName = userProfile.name
    ? String(userProfile.name).replace(/^(Cad\.|Cadet)\s+/i, "")
    : "Student";

  const summary = useMemo(() => {
    void refreshTick;
    const dbSections = Array.isArray(dynamicCourseData?.sections)
      ? dynamicCourseData.sections
      : [];
    const viewedMap = getViewedLessons(userId);
    const hiddenMap = getHiddenLessonsMap();

    const chapterCards = [];
    const assessmentItems = [];

    let totalVisibleLessons = 0;
    let completedLessonsCount = 0;

    dbSections.forEach((sec, secIdx) => {
      const visibleLessons = [...(sec.lessons || [])]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .filter((les) => !les.is_hidden && !hiddenMap[les.id]);

      if ((sec.lessons || []).length > 0 && visibleLessons.length === 0) {
        return;
      }

      let chapterTrackable = 0;
      let chapterCompleted = 0;
      let chapterQuizCount = 0;

      visibleLessons.forEach((les) => {
        totalVisibleLessons += 1;
        const lesRef = resolveLessonRef ? resolveLessonRef(les) : les.id;
        const cfg = getLessonAssessment(les.id, lesRef, les.title);
        const publishedTypes = getPublishedActivityTypes(cfg);
        const attMap = allLessonAttempts[les.id] || {};
        const avail = getAssessmentAvailability(cfg, clockNow);

        chapterTrackable += 1;
        const isViewed = Boolean(viewedMap[les.id]);
        let doneTypes = 0;

        publishedTypes.forEach((type) => {
          chapterQuizCount += 1;
          chapterTrackable += 1;
          const att = attMap[type.id] || null;
          const isSit = type.id === "situational";
          const maxPts =
            type.id === "multiple-choice"
              ? (cfg.multipleChoice || []).length
              : type.id === "true-false"
              ? (cfg.trueFalse || []).length
              : type.id === "identification"
              ? (cfg.identification || []).length
              : type.id === "matching"
              ? (cfg.matching?.pairs || []).length
              : 100;

          let pctValue = null;
          let scoreText = "";
          let isGraded = false;

          if (att) {
            doneTypes += 1;
            if (isSit) {
              if (
                att.status === "graded" &&
                att.facultyScore !== null &&
                att.facultyScore !== undefined
              ) {
                pctValue = Math.round(Number(att.facultyScore));
                scoreText = `${pctValue}%`;
                isGraded = true;
                chapterCompleted += 1;
              } else {
                scoreText = "Waiting for grade";
                chapterCompleted += 0.5;
              }
            } else {
              const sc = Number(att.score ?? 0);
              const mx = Number(att.maxScore ?? maxPts) || maxPts;
              pctValue = mx > 0 ? Math.round((sc / mx) * 100) : 0;
              scoreText = `${sc}/${mx}`;
              isGraded = true;
              chapterCompleted += 1;
            }
          }

          if (!les.is_locked) {
            assessmentItems.push({
              id: `${les.id}:${type.id}`,
              lessonTitle: les.title,
              sectionTitle: sec.title,
              activityLabel: type.label,
              isSit,
              submitted: Boolean(att),
              isGraded,
              pctValue,
              scoreText,
              avail,
              isLate: isAttemptLate(att, cfg)
            });
          }
        });

        const lessonDone =
          !les.is_locked &&
          (isViewed || (publishedTypes.length > 0 && doneTypes === publishedTypes.length));
        if (lessonDone) {
          completedLessonsCount += 1;
          chapterCompleted += 1;
        }
      });

      const isLocked =
        visibleLessons.length > 0 && visibleLessons.every((les) => Boolean(les.is_locked));
      const progressPct =
        chapterTrackable > 0 ? Math.round((chapterCompleted / chapterTrackable) * 100) : 0;

      chapterCards.push({
        id: sec.id,
        orderNumber: secIdx + 1,
        title: sec.title,
        lessonCount: visibleLessons.length,
        quizCount: chapterQuizCount,
        isLocked,
        progressPct
      });
    });

    const totalAssessments = assessmentItems.length;
    const submittedAssessments = assessmentItems.filter((a) => a.submitted).length;
    const gradedAssessments = assessmentItems.filter((a) => a.isGraded && a.pctValue !== null);
    const openToAnswer = assessmentItems
      .filter((a) => !a.submitted)
      .sort((a, b) => {
        if (a.avail.isClosed !== b.avail.isClosed) return a.avail.isClosed ? 1 : -1;
        const dueA = a.avail.dueDateMs ?? Number.MAX_SAFE_INTEGER;
        const dueB = b.avail.dueDateMs ?? Number.MAX_SAFE_INTEGER;
        return dueA - dueB;
      });

    const avgPct =
      gradedAssessments.length > 0
        ? Math.round(
            gradedAssessments.reduce((sum, a) => sum + a.pctValue, 0) / gradedAssessments.length
          )
        : null;

    const overallCoursePct =
      totalVisibleLessons > 0
        ? Math.round((completedLessonsCount / totalVisibleLessons) * 100)
        : 0;

    return {
      chapterCards,
      totalVisibleLessons,
      completedLessonsCount,
      overallCoursePct,
      totalAssessments,
      submittedAssessments,
      openToAnswer,
      openCount: openToAnswer.filter((a) => !a.avail.isClosed).length,
      avgPct,
      overallGrade: percentageToGrade(avgPct)
    };
  }, [dynamicCourseData, allLessonAttempts, refreshTick, userId, resolveLessonRef, clockNow]);

  return (
    <div className="space-y-6">
      {/* 1. SIMPLE, FRIENDLY WELCOME HEADER */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[#002D62] text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-sky-200">
            CDI 409 · Introduction to Cybercrime
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight">
            Hello, {displayName}!
          </h1>
          <p className="text-sm text-slate-200">
            {userProfile.section
              ? `${userProfile.yearLevel || "Student"} · ${userProfile.section}`
              : "Welcome to your class dashboard. Pick up where you left off below."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.("intro-course")}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white text-[#002D62] hover:bg-slate-100 text-sm font-bold shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {summary.completedLessonsCount > 0 ? "Continue My Lessons" : "Start My Lessons"}
          </span>
        </button>
      </div>

      {/* 2. THREE BIG, CLEAR SHORTCUT CARDS (Plain English — Zero Tech Jargon) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Shortcut 1: My Lessons */}
        <button
          type="button"
          onClick={() => onNavigate?.("intro-course")}
          className="text-left p-5 bg-white border border-slate-200/90 hover:border-[#002D62] rounded-2xl shadow-xs transition-all flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="space-y-2.5">
            <div className="h-11 w-11 rounded-xl bg-[#002D62]/10 text-[#002D62] group-hover:bg-[#002D62] group-hover:text-white flex items-center justify-center transition-colors">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#002D62]">Lessons</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Open your chapters, topic descriptions, and class discussions.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>
                {summary.totalVisibleLessons === 0
                  ? "No lessons yet"
                  : `${summary.completedLessonsCount} of ${summary.totalVisibleLessons} finished`}
              </span>
              <span className="text-[#002D62] inline-flex items-center gap-0.5">
                Open <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <Progress
              value={summary.overallCoursePct}
              className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
            />
          </div>
        </button>

        {/* Shortcut 2: My Quizzes & Activities */}
        <button
          type="button"
          onClick={() => onNavigate?.("assessments")}
          className="text-left p-5 bg-white border border-slate-200/90 hover:border-[#002D62] rounded-2xl shadow-xs transition-all flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="space-y-2.5">
            <div className="h-11 w-11 rounded-xl bg-[#002D62]/10 text-[#002D62] group-hover:bg-[#002D62] group-hover:text-white flex items-center justify-center transition-colors">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#002D62]">Assessments</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Complete chapter quizzes, activities, and check your scores.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
            {summary.openCount > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                {summary.openCount} {summary.openCount === 1 ? "quiz" : "quizzes"} to answer
              </span>
            ) : summary.totalAssessments > 0 ? (
              <span className="text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> All quizzes finished
              </span>
            ) : (
              <span className="text-slate-400">No quizzes yet</span>
            )}
            <span className="text-[#002D62] inline-flex items-center gap-0.5">
              Open <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>

        {/* Shortcut 3: Practice Lab */}
        <button
          type="button"
          onClick={() => onNavigate?.("forensic-sandbox")}
          className="text-left p-5 bg-white border border-slate-200/90 hover:border-[#002D62] rounded-2xl shadow-xs transition-all flex flex-col justify-between gap-4 cursor-pointer group"
        >
          <div className="space-y-2.5">
            <div className="h-11 w-11 rounded-xl bg-[#002D62]/10 text-[#002D62] group-hover:bg-[#002D62] group-hover:text-white flex items-center justify-center transition-colors">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#002D62]">Hands-On Practice Lab</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Practice cybercrime investigation tasks safely inside your browser.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">
              {customCases.length > 0
                ? `${customCases.length} class ${customCases.length === 1 ? "case" : "cases"} available`
                : "Ready anytime"}
            </span>
            <span className="text-[#002D62] inline-flex items-center gap-0.5">
              Open <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>
      </div>

      {/* 3. SIMPLE 2-COLUMN BODY (Left: To-Do + Chapters | Right: My Score + Help & Account) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: What to Do Next */}
          <Card className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#002D62]">What to Do Next</h2>
                <p className="text-xs text-slate-500">
                  Quizzes and activities you haven&apos;t answered yet.
                </p>
              </div>
              {summary.totalAssessments > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate?.("assessments")}
                  className="text-xs font-semibold text-[#002D62] hover:underline cursor-pointer shrink-0"
                >
                  See all
                </button>
              )}
            </div>

            {summary.openToAnswer.length === 0 ? (
              <div className="py-7 px-4 rounded-xl bg-[#F7FAFC] border border-slate-200/70 text-center space-y-1.5">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                <div className="text-sm font-bold text-[#002D62]">
                  {summary.totalAssessments > 0
                    ? "Great job! You finished all your quizzes."
                    : "No quizzes to answer right now."}
                </div>
                <p className="text-xs text-slate-500">
                  {summary.totalAssessments > 0
                    ? "You can review your scores in Assessments or read your next chapter."
                    : "When your teacher posts a quiz or activity, it will show up right here."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {summary.openToAnswer.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onNavigate?.("assessments")}
                    className="p-3.5 rounded-xl bg-[#F7F9FC] hover:bg-[#EFF4FA] border border-slate-200/70 transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-lg bg-white border border-slate-200/80 text-[#002D62] flex items-center justify-center shrink-0">
                        {item.isSit ? (
                          <FileEdit className="h-4 w-4" />
                        ) : (
                          <HelpCircle className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {item.lessonTitle} ({item.activityLabel})
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mt-0.5">
                          {item.avail.hasTimeLimit && (
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <Clock className="h-3 w-3" /> {item.avail.timeLimitMinutes} mins
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 ${
                              item.avail.isPastDue ? "text-rose-600 font-semibold" : "text-slate-500"
                            }`}
                          >
                            <Calendar className="h-3 w-3" />
                            {item.avail.hasDueDate
                              ? `Due ${formatDueFriendly(item.avail.dueDate)}`
                              : "No deadline"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {item.avail.isClosed ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                          <Lock className="h-3 w-3" /> Closed
                        </span>
                      ) : item.avail.isPastDue ? (
                        <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-amber-500 text-white text-xs font-bold">
                          Submit Late
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#002D62] text-white text-xs font-bold">
                          Answer Now
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Card 2: Your Chapters */}
          <Card className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#002D62]">Your Chapters</h2>
                <p className="text-xs text-slate-500">
                  Click any chapter to read its lessons.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.("intro-course")}
                className="text-xs font-semibold text-[#002D62] hover:underline cursor-pointer shrink-0"
              >
                Open Lessons
              </button>
            </div>

            {summary.chapterCards.length === 0 ? (
              <div className="py-7 px-4 rounded-xl bg-[#F7FAFC] border border-dashed border-slate-200 text-center space-y-1">
                <BookOpen className="h-7 w-7 text-slate-300 mx-auto" />
                <div className="text-sm font-semibold text-slate-700">No chapters posted yet</div>
                <p className="text-xs text-slate-500">
                  Your teacher will upload chapters and lessons here soon.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {summary.chapterCards.map((chapter) => (
                  <div
                    key={chapter.id}
                    onClick={() => !chapter.isLocked && onNavigate?.("intro-course")}
                    className={`py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 ${
                      chapter.isLocked ? "opacity-55 cursor-not-allowed" : "cursor-pointer group"
                    }`}
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="text-sm font-bold text-slate-900 group-hover:text-[#002D62] truncate">
                        {chapter.orderNumber}. {chapter.title}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>
                          {chapter.lessonCount} {chapter.lessonCount === 1 ? "lesson" : "lessons"}
                        </span>
                        {chapter.quizCount > 0 && (
                          <span>
                            • {chapter.quizCount} {chapter.quizCount === 1 ? "quiz" : "quizzes"}
                          </span>
                        )}
                        {!chapter.isLocked && chapter.lessonCount > 0 && (
                          <span className="font-semibold text-[#002D62]">
                            • {chapter.progressPct}% done
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {chapter.isLocked ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold">
                          <Lock className="h-3 w-3" /> Locked
                        </span>
                      ) : chapter.progressPct >= 100 && chapter.lessonCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          Done <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#002D62]/10 group-hover:bg-[#002D62] text-[#002D62] group-hover:text-white text-xs font-bold transition-colors">
                          {chapter.progressPct > 0 ? "Continue" : "Start"}
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT COLUMN (4 cols): Simple Score Summary + Help/Account */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
          {/* Card 1: My Progress & Grade */}
          <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-[#002D62]">My Progress</h2>

            <SimpleGradeRing pct={summary.avgPct} grade={summary.overallGrade} />

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between text-slate-600">
                <span>Lessons finished</span>
                <span className="font-bold text-slate-900">
                  {summary.completedLessonsCount} / {summary.totalVisibleLessons}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-slate-600">
                <span>Quizzes answered</span>
                <span className="font-bold text-slate-900">
                  {summary.submittedAssessments} / {summary.totalAssessments}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-slate-600">
                <span>Badges &amp; points</span>
                <button
                  type="button"
                  onClick={() => onNavigate?.("badges")}
                  className="font-bold text-[#002D62] hover:underline cursor-pointer"
                >
                  {unlockedBadgesCount}/5 ({totalStudentPoints} pts)
                </button>
              </div>
            </div>
          </Card>

          {/* Card 2: Need Help & Account */}
          <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-2">
            <h2 className="text-sm font-bold text-[#002D62] mb-1">Need Help?</h2>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onOpenMessages?.()}
                className="w-full p-3 rounded-xl bg-[#F7F9FC] hover:bg-[#EFF4FA] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MessageSquare className="h-4.5 w-4.5 text-[#002D62] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">Message Your Teacher</div>
                    <div className="text-[11px] text-slate-500">Ask questions or read updates</div>
                  </div>
                </div>
                {unreadMessagesCount > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold shrink-0">
                    {unreadMessagesCount} new
                  </span>
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.("badges")}
                className="w-full p-3 rounded-xl bg-[#F7F9FC] hover:bg-[#EFF4FA] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Award className="h-4.5 w-4.5 text-[#002D62] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">My Achievements</div>
                    <div className="text-[11px] text-slate-500">See badges you have earned</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.("profile-settings")}
                className="w-full p-3 rounded-xl bg-[#F7F9FC] hover:bg-[#EFF4FA] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserCheck className="h-4.5 w-4.5 text-[#002D62] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">My Account</div>
                    <div className="text-[11px] text-slate-500">Edit profile or password</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
