"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Clock,
  Award,
  CheckCircle2,
  BookOpen,
  FileText,
  TrendingUp,
  AlertTriangle,
  Eye,
  RefreshCw,
  ArrowRight,
  ClipboardCheck,
  Sparkles,
  GraduationCap,
  Layers,
  EyeOff,
  Activity,
  FileSpreadsheet,
  Sliders,
  ShieldCheck
} from "lucide-react";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import { supabase } from "@/lib/supabaseClient";
import {
  fetchAllLessonAssessments,
  getPublishedActivityTypes,
  getHiddenLessonsMap,
  subscribeToCourseContent,
  subscribeToLessonAssessments
} from "@/lib/lessonAssessmentsService";

function getFsuuGpaLabel(score) {
  const n = Number(score || 0);
  if (n <= 0) return { gpa: "—", label: "Awaiting Grades" };
  if (n >= 97) return { gpa: "1.00", label: "Excellent" };
  if (n >= 94) return { gpa: "1.25", label: "Superior" };
  if (n >= 91) return { gpa: "1.50", label: "Superior" };
  if (n >= 88) return { gpa: "1.75", label: "Very Good" };
  if (n >= 85) return { gpa: "2.00", label: "Very Good" };
  if (n >= 82) return { gpa: "2.25", label: "Good" };
  if (n >= 79) return { gpa: "2.50", label: "Good" };
  if (n >= 76) return { gpa: "2.75", label: "Fair" };
  if (n >= 75) return { gpa: "3.00", label: "Passing" };
  return { gpa: "5.00", label: "Needs Support" };
}

function formatShortDateTime(iso) {
  if (!iso) return "Recent";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getInitials(name) {
  const parts = String(name || "S").trim().split(/\s+/).filter(Boolean);
  return parts
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function resolveLessonKeyForAssessment(lesson) {
  if (!lesson) return "";
  if (lesson.lesson_ref && !String(lesson.lesson_ref).startsWith("parent:")) {
    return lesson.lesson_ref;
  }
  return lesson.id || "";
}

export default function AdminOverviewDashboard({
  facultyProfile,
  cohortRoster = [],
  submissionsList = [],
  gradeCurveOffset = 0,
  isLoadingRoster = false,
  onNavigate,
  onEvaluateSubmission,
  onRefreshAll
}) {
  // Client-safe greeting & formatted date
  const [headerClock, setHeaderClock] = useState({ greeting: "Welcome", dateLabel: "" });

  // Live Course Content Snapshot (Chapters, Lessons, Published Assessments)
  const [courseChapters, setCourseChapters] = useState([]);
  const [courseLessons, setCourseLessons] = useState([]);
  const [assessmentsMap, setAssessmentsMap] = useState({});
  const [hiddenMap, setHiddenMap] = useState({});
  const [isLoadingContent, setIsLoadingContent] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Interactive Sub-tabs
  const [queueFilter, setQueueFilter] = useState("all"); // 'all' | 'essays' | 'labs'
  const [spotlightTab, setSpotlightTab] = useState("support"); // 'support' | 'top' | 'activity'

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    const greeting =
      hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const dateLabel = now.toLocaleDateString("en-PH", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
    const timer = setTimeout(() => {
      setHeaderClock({ greeting, dateLabel });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const loadCourseSnapshot = async () => {
    try {
      const [sectionsRes, lessonsRes, fetchedAssessments] = await Promise.all([
        supabase
          .from("course_sections")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("course_lessons")
          .select("*")
          .order("sort_order", { ascending: true }),
        fetchAllLessonAssessments()
      ]);

      setCourseChapters(sectionsRes?.data || []);
      setCourseLessons(lessonsRes?.data || []);
      setAssessmentsMap(fetchedAssessments || {});
      setHiddenMap(getHiddenLessonsMap() || {});
    } catch (err) {
      console.warn("Admin overview course snapshot notice:", err?.message || err);
    } finally {
      setIsLoadingContent(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from("course_sections").select("*").order("sort_order", { ascending: true }),
      supabase.from("course_lessons").select("*").order("sort_order", { ascending: true }),
      fetchAllLessonAssessments()
    ])
      .then(([sectionsRes, lessonsRes, fetchedAssessments]) => {
        if (!active) return;
        setCourseChapters(sectionsRes?.data || []);
        setCourseLessons(lessonsRes?.data || []);
        setAssessmentsMap(fetchedAssessments || {});
        setHiddenMap(getHiddenLessonsMap() || {});
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingContent(false);
      });

    const unsubContent = subscribeToCourseContent(() => {
      loadCourseSnapshot();
    });
    const unsubAssessments = subscribeToLessonAssessments(() => {
      loadCourseSnapshot();
    });

    return () => {
      active = false;
      unsubContent();
      unsubAssessments();
    };
  }, []);

  const handleRefreshEverything = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        typeof onRefreshAll === "function" ? onRefreshAll() : Promise.resolve(),
        loadCourseSnapshot()
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // === LIVE COMPUTED ANALYTICS ===

  // 1. Enriched Students with Real OBE Final Standing
  const enrichedStudents = useMemo(() => {
    return cohortRoster.map((student) => {
      const curSum = Math.min(100, Number(student.sum || 0) + gradeCurveOffset);
      const curCw = Math.min(100, Number(student.cw || 0) + gradeCurveOffset);
      const finalGrade = Number((curSum * 0.6 + curCw * 0.4).toFixed(1));
      const hasAnyActivity =
        (student.assessmentsSubmitted || 0) > 0 ||
        Number(student.cw || 0) > 0 ||
        Number(student.sum || 0) > 0;
      const effectiveProgressScore =
        Number(student.sum || 0) > 0 ? finalGrade : Number(student.cw || 0);

      return {
        ...student,
        finalGrade,
        curCw: Number(curCw.toFixed(1)),
        curSum: Number(curSum.toFixed(1)),
        hasAnyActivity,
        effectiveProgressScore
      };
    });
  }, [cohortRoster, gradeCurveOffset]);

  // 2. Pending Situational Assessments (from live cohortRoster assessmentAttempts)
  const pendingSituationalItems = useMemo(() => {
    const items = [];
    for (const student of cohortRoster) {
      for (const att of student.assessmentAttempts || []) {
        if (att.activityType === "situational" && att.status !== "graded") {
          items.push({
            id: att.id || `${student.uuid}-${att.lessonKey}-${att.submittedAt}`,
            kind: "essay",
            studentName: student.name,
            studentId: student.id,
            section: student.section || "Unassigned",
            title: att.lessonTitle || att.lessonKey || "Lesson Assessment",
            subtitle: "Situational Analysis — Manual Rubric Review",
            submittedAt: att.submittedAt,
            isLate: Boolean(att.isLate)
          });
        }
      }
    }
    return items.sort(
      (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
    );
  }, [cohortRoster]);

  // 3. Pending Practicum Labs
  const pendingLabItems = useMemo(() => {
    return submissionsList
      .filter((s) => s.status === "Needs Review" || s.status === "Pending")
      .map((sub) => ({
        id: sub.id,
        kind: "lab",
        raw: sub,
        studentName: sub.studentName || "Student",
        studentId: sub.studentId || "",
        section: sub.section || "Unassigned",
        title: `${sub.unit || "Lab"}: ${sub.task || "Practicum Submission"}`,
        subtitle: sub.complianceNote || "Forensic lab submission awaiting evaluation",
        submittedAt: sub.submittedAt || null,
        displayTime: sub.submissionTime || "Recent"
      }));
  }, [submissionsList]);

  const combinedPendingQueue = useMemo(() => {
    if (queueFilter === "essays") return pendingSituationalItems;
    if (queueFilter === "labs") return pendingLabItems;
    return [...pendingSituationalItems, ...pendingLabItems];
  }, [queueFilter, pendingSituationalItems, pendingLabItems]);

  const totalPendingCount = pendingSituationalItems.length + pendingLabItems.length;

  // 4. Core KPI Metrics
  const kpis = useMemo(() => {
    const totalStudents = enrichedStudents.length;
    let sumFinal = 0;
    let sumCw = 0;
    let cwContributors = 0;
    let passingCount = 0;
    let atRiskCount = 0;
    let activeParticipants = 0;
    let totalAssessmentsSubmitted = 0;

    for (const s of enrichedStudents) {
      sumFinal += s.finalGrade;
      if (s.finalGrade >= 75) passingCount += 1;
      if (s.hasAnyActivity) {
        activeParticipants += 1;
        if (s.effectiveProgressScore > 0 && s.effectiveProgressScore < 75) {
          atRiskCount += 1;
        }
      }
      if (s.curCw > 0 || (s.assessmentsSubmitted || 0) > 0) {
        sumCw += s.curCw;
        cwContributors += 1;
      }
      totalAssessmentsSubmitted += s.assessmentsSubmitted || 0;
    }

    const avgFinal = totalStudents > 0 ? Number((sumFinal / totalStudents).toFixed(1)) : 0;
    const avgCw = cwContributors > 0 ? Number((sumCw / cwContributors).toFixed(1)) : 0;
    const passRate = totalStudents > 0 ? Math.round((passingCount / totalStudents) * 100) : 0;
    const gradedLabsCount = submissionsList.filter((s) => s.status === "Graded").length;

    return {
      totalStudents,
      avgFinal,
      avgCw,
      passingCount,
      passRate,
      atRiskCount,
      activeParticipants,
      totalAssessmentsSubmitted,
      gradedLabsCount
    };
  }, [enrichedStudents, submissionsList]);

  // 5. Dynamic Section Performance Breakdown
  const sectionCards = useMemo(() => {
    const map = new Map();
    for (const s of enrichedStudents) {
      const sec = s.section || "Unassigned";
      if (!map.has(sec)) {
        map.set(sec, {
          name: sec,
          totalStudents: 0,
          finalSum: 0,
          cwSum: 0,
          passingCount: 0,
          submissions: 0
        });
      }
      const entry = map.get(sec);
      entry.totalStudents += 1;
      entry.finalSum += s.finalGrade;
      entry.cwSum += s.curCw;
      if (s.finalGrade >= 75) entry.passingCount += 1;
      entry.submissions += s.assessmentsSubmitted || 0;
    }
    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        avgFinal: entry.totalStudents > 0 ? Number((entry.finalSum / entry.totalStudents).toFixed(1)) : 0,
        avgCw: entry.totalStudents > 0 ? Number((entry.cwSum / entry.totalStudents).toFixed(1)) : 0
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [enrichedStudents]);

  // 6. Course & Chapters Live Breakdown
  const courseStats = useMemo(() => {
    let visibleLessons = 0;
    let hiddenLessons = 0;
    let activeAssessments = 0;

    const lessonCountByChapter = new Map();
    const quizCountByChapter = new Map();

    for (const lesson of courseLessons) {
      const isHidden = Boolean(lesson.is_hidden || hiddenMap[lesson.id]);
      if (isHidden) hiddenLessons += 1;
      else visibleLessons += 1;

      const secId = lesson.section_id;
      lessonCountByChapter.set(secId, (lessonCountByChapter.get(secId) || 0) + 1);

      const key = resolveLessonKeyForAssessment(lesson);
      const assessment = assessmentsMap[key] || assessmentsMap[lesson.id];
      const publishedTypes = assessment ? getPublishedActivityTypes(assessment) : [];
      if (publishedTypes.length > 0) {
        activeAssessments += 1;
        quizCountByChapter.set(secId, (quizCountByChapter.get(secId) || 0) + 1);
      }
    }

    const chapterSummaries = courseChapters.map((ch, idx) => ({
      id: ch.id,
      order: idx + 1,
      title: ch.title || `Chapter ${idx + 1}`,
      lessonCount: lessonCountByChapter.get(ch.id) || 0,
      quizCount: quizCountByChapter.get(ch.id) || 0
    }));

    return {
      chaptersCount: courseChapters.length,
      totalLessons: courseLessons.length,
      visibleLessons,
      hiddenLessons,
      activeAssessments,
      chapterSummaries
    };
  }, [courseChapters, courseLessons, assessmentsMap, hiddenMap]);

  // 7. Student Spotlight Lists (Needs Support / Top Performers / Recent Activity)
  const needsSupportStudents = useMemo(() => {
    return [...enrichedStudents]
      .filter((s) => s.effectiveProgressScore < 75 || (s.assessmentsSubmitted || 0) === 0)
      .sort((a, b) => a.effectiveProgressScore - b.effectiveProgressScore)
      .slice(0, 5);
  }, [enrichedStudents]);

  const topPerformers = useMemo(() => {
    return [...enrichedStudents]
      .filter((s) => s.hasAnyActivity)
      .sort((a, b) => b.effectiveProgressScore - a.effectiveProgressScore)
      .slice(0, 5);
  }, [enrichedStudents]);

  const recentActivityFeed = useMemo(() => {
    const events = [];

    for (const s of cohortRoster) {
      for (const att of s.assessmentAttempts || []) {
        events.push({
          id: `att-${att.id || `${s.uuid}-${att.submittedAt}`}`,
          studentName: s.name,
          section: s.section || "Unassigned",
          action: att.lessonTitle || att.lessonKey || "Lesson Assessment",
          typeLabel:
            att.activityType === "situational"
              ? "Situational"
              : att.activityType === "multiple_choice"
              ? "Quiz"
              : att.activityType === "true_false"
              ? "True/False"
              : att.activityType === "identification"
              ? "Identification"
              : att.activityType === "matching"
              ? "Matching"
              : "Simulation",
          scoreText:
            att.activityType === "situational" && att.status !== "graded"
              ? "Pending"
              : `${Math.round(Number(att.percent || 0))}%`,
          status: att.activityType === "situational" && att.status !== "graded" ? "pending" : "graded",
          isLate: Boolean(att.isLate),
          timestamp: att.submittedAt
        });
      }
    }

    for (const sub of submissionsList) {
      events.push({
        id: `lab-${sub.id}`,
        studentName: sub.studentName || "Student",
        section: sub.section || "Unassigned",
        action: `${sub.unit || "Lab"}: ${sub.task || "Practicum"}`,
        typeLabel: "Lab",
        scoreText: sub.status === "Graded" ? `${sub.grade ?? sub.score ?? "Graded"}` : "Pending",
        status: sub.status === "Graded" ? "graded" : "pending",
        isLate: false,
        timestamp: sub.submittedAt || null,
        displayTime: sub.submissionTime
      });
    }

    return events
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 6);
  }, [cohortRoster, submissionsList]);

  const finalGpaMeta = getFsuuGpaLabel(kpis.avgFinal);

  return (
    <div className="space-y-6">
      {/* 1. Executive Faculty Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#001F44] via-[#002D62] to-[#0A3D78] p-5 sm:p-6 text-white shadow-lg border border-white/10">
        <div className="absolute right-0 top-0 -mt-8 -mr-8 h-64 w-64 opacity-10 pointer-events-none rounded-full overflow-hidden">
          <img src="/fsuu_seal.jpg" alt="" className="h-full w-full object-cover" />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#C5A059] text-[#001F44] font-bold text-[10px] font-mono tracking-wider px-2.5 py-0.5">
                {facultyProfile?.title || "FACULTY INSTRUCTOR"}
              </Badge>
              {headerClock.dateLabel && (
                <span className="text-[11px] text-slate-300 font-mono">
                  {headerClock.dateLabel}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight text-white">
              {headerClock.greeting}, {facultyProfile?.name || "Faculty Instructor"}
            </h1>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Managing{" "}
              <strong className="text-white font-semibold">
                {kpis.totalStudents} enrolled {kpis.totalStudents === 1 ? "student" : "students"}
              </strong>{" "}
              across{" "}
              <strong className="text-white font-semibold">
                {sectionCards.length} {sectionCards.length === 1 ? "section" : "sections"}
              </strong>{" "}
              in <span className="text-[#DFCA95] font-medium">CDI 409: Introduction to Cybercrime</span>.{" "}
              {totalPendingCount > 0 ? (
                <span>
                  You have{" "}
                  <strong className="text-amber-300 font-semibold">
                    {totalPendingCount} {totalPendingCount === 1 ? "item" : "items"}
                  </strong>{" "}
                  awaiting your grading review.
                </span>
              ) : (
                <span className="text-emerald-300 font-medium">
                  All student submissions are graded and up to date.
                </span>
              )}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => onNavigate?.("lesson-assessments")}
              className="bg-[#C5A059] hover:bg-[#d4b068] text-[#001F44] font-bold text-xs h-9 px-4 rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              Manage Lessons &amp; Quizzes
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isRefreshing || isLoadingRoster}
                onClick={handleRefreshEverything}
                className="flex-1 bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-8 px-3 rounded-xl font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#C5A059] ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>

              <Link href="/dashboard/student" className="flex-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-8 px-3 rounded-xl font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-[#C5A059]" />
                  Student View
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 4 Quick Workspace Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            id: "lesson-assessments",
            title: "Lessons & Assessments",
            meta: isLoadingContent
              ? "Loading chapters..."
              : `${courseStats.chaptersCount} chapters • ${courseStats.visibleLessons} lessons • ${courseStats.activeAssessments} quizzes`,
            icon: BookOpen,
            accent: "bg-[#002D62]/10 text-[#002D62]"
          },
          {
            id: "students",
            title: "User Management & Grading",
            meta: `${kpis.totalStudents} students • ${totalPendingCount} awaiting review`,
            icon: Users,
            accent: "bg-emerald-50 text-emerald-700"
          },
          {
            id: "grade-curve",
            title: "Grade Curve & Analytics",
            meta:
              kpis.avgFinal > 0
                ? `Cohort Mean: ${kpis.avgFinal}% (${gradeCurveOffset > 0 ? `+${gradeCurveOffset}%` : "Base 60/40"})`
                : "Adjust distribution & exam curve",
            icon: Sliders,
            accent: "bg-[#C5A059]/15 text-[#9A742E]"
          },
          {
            id: "ched-transmittal",
            title: "CHED Form 9 & Reports",
            meta: "Generate official registrar PDFs",
            icon: FileSpreadsheet,
            accent: "bg-blue-50 text-blue-700"
          }
        ].map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <button
              key={shortcut.id}
              type="button"
              onClick={() => onNavigate?.(shortcut.id)}
              className="group text-left p-4 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#002D62] shadow-2xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${shortcut.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#002D62] font-serif group-hover:text-[#001F44] truncate">
                    {shortcut.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{shortcut.meta}</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#002D62] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 3. 4 Live Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Enrolled Students */}
        <Card
          onClick={() => onNavigate?.("students")}
          className="p-5 bg-white border-[#E2E8F0] shadow-xs rounded-2xl space-y-2 hover:border-[#002D62]/40 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Enrolled Students
            </span>
            <div className="h-8 w-8 rounded-xl bg-[#002D62]/10 flex items-center justify-center text-[#002D62]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#002D62] font-mono tracking-tight">
            {kpis.totalStudents}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] flex-wrap">
            <span className="text-slate-500 font-medium">
              {sectionCards.length} {sectionCards.length === 1 ? "Section" : "Sections"}
            </span>
            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full font-mono">
              {kpis.activeParticipants}/{kpis.totalStudents} Active
            </span>
          </div>
        </Card>

        {/* KPI 2: Unified Grading Queue */}
        <Card
          onClick={() => onNavigate?.("students")}
          className="p-5 bg-white border-[#E2E8F0] shadow-xs rounded-2xl space-y-2 hover:border-[#002D62]/40 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Awaiting Review
            </span>
            <div
              className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                totalPendingCount > 0 ? "bg-amber-500/15 text-amber-700" : "bg-emerald-500/10 text-emerald-700"
              }`}
            >
              {totalPendingCount > 0 ? <Clock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            </div>
          </div>
          <div className="text-3xl font-bold text-[#002D62] font-mono tracking-tight">
            {totalPendingCount}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] flex-wrap">
            <span className="text-slate-500 font-medium">
              {pendingSituationalItems.length} essays • {pendingLabItems.length} labs
            </span>
            <span
              className={`font-bold px-2 py-0.5 rounded-full font-mono ${
                totalPendingCount > 0
                  ? "text-amber-800 bg-amber-50"
                  : "text-emerald-700 bg-emerald-50"
              }`}
            >
              {totalPendingCount > 0 ? "Action Needed" : "All Caught Up"}
            </span>
          </div>
        </Card>

        {/* KPI 3: Live Classwork & Quiz Mean */}
        <Card
          onClick={() => onNavigate?.("lesson-assessments")}
          className="p-5 bg-white border-[#E2E8F0] shadow-xs rounded-2xl space-y-2 hover:border-[#002D62]/40 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Classwork Mean (40%)
            </span>
            <div className="h-8 w-8 rounded-xl bg-[#C5A059]/15 flex items-center justify-center text-[#9A742E]">
              <ClipboardCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#002D62] font-mono tracking-tight">
            {kpis.avgCw > 0 ? `${kpis.avgCw}%` : "—"}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] flex-wrap">
            <span className="text-slate-500 font-medium">
              {kpis.totalAssessmentsSubmitted} quiz turn-ins
            </span>
            <span className="text-[#002D62] font-bold bg-[#002D62]/10 px-2 py-0.5 rounded-full font-mono">
              {kpis.gradedLabsCount} labs graded
            </span>
          </div>
        </Card>

        {/* KPI 4: Final Standing & Pass Rate */}
        <Card
          onClick={() => onNavigate?.("grade-curve")}
          className="p-5 bg-white border-[#E2E8F0] shadow-xs rounded-2xl space-y-2 hover:border-[#002D62]/40 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold font-mono tracking-wider text-slate-500 uppercase">
              Final Standing (60/40)
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-700">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-[#002D62] font-mono tracking-tight">
            {kpis.avgFinal > 0 ? `${kpis.avgFinal}%` : "—"}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] flex-wrap">
            <span className="text-slate-500 font-medium">
              GPA: {finalGpaMeta.gpa} ({finalGpaMeta.label})
            </span>
            <span
              className={`font-bold px-2 py-0.5 rounded-full font-mono ${
                kpis.atRiskCount > 0
                  ? "text-rose-700 bg-rose-50"
                  : "text-emerald-700 bg-emerald-50"
              }`}
            >
              {kpis.totalStudents > 0 ? `${kpis.passRate}% Pass` : "No Roster"}
            </span>
          </div>
        </Card>
      </div>

      {/* 4. Main 12-Col Live Operations Grid: Pending Triage + Course Content Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT (7 cols): Unified Grading Queue (Situational Assessments + Labs) */}
        <Card className="lg:col-span-7 bg-white border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#EAEAEA] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                  totalPendingCount > 0 ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                }`}
              />
              <div>
                <h3 className="text-sm font-bold text-[#002D62] font-serif">
                  Grading &amp; Review Queue
                </h3>
                <p className="text-[11px] text-slate-500">
                  Situational essays and practicum labs awaiting your score
                </p>
              </div>
            </div>

            <div className="flex items-center p-1 rounded-xl bg-slate-200/70 text-[11px] self-start sm:self-auto">
              {[
                { key: "all", label: `All (${totalPendingCount})` },
                { key: "essays", label: `Essays (${pendingSituationalItems.length})` },
                { key: "labs", label: `Labs (${pendingLabItems.length})` }
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setQueueFilter(t.key)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    queueFilter === t.key
                      ? "bg-white text-[#002D62] font-bold shadow-2xs"
                      : "text-slate-600 hover:text-[#002D62]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#F0F0F0]">
            {combinedPendingQueue.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="text-sm font-bold text-[#002D62] font-serif">
                  All caught up!
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No ungraded situational analyses or practicum lab submissions are waiting in your queue right now.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigate?.("students")}
                  className="mt-2 h-8 text-xs border-[#002D62]/30 text-[#002D62] hover:bg-[#002D62] hover:text-white cursor-pointer"
                >
                  Open Student Gradebook
                </Button>
              </div>
            ) : (
              combinedPendingQueue.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-xl flex items-center justify-center font-bold text-[11px] font-mono shrink-0 ${
                        item.kind === "essay"
                          ? "bg-[#002D62] text-white"
                          : "bg-[#C5A059]/20 text-[#8B6723]"
                      }`}
                    >
                      {getInitials(item.studentName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[#1E293B] truncate">{item.studentName}</span>
                        <Badge className="bg-slate-100 text-slate-700 text-[9.5px] font-mono">
                          {item.section}
                        </Badge>
                        <Badge
                          className={`text-[9.5px] font-mono ${
                            item.kind === "essay"
                              ? "bg-blue-50 text-blue-800 border border-blue-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {item.kind === "essay" ? "Situational" : "Lab"}
                        </Badge>
                        {item.isLate && (
                          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 text-[9.5px] font-mono">
                            Late
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate mt-0.5 font-medium">
                        {item.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {item.displayTime || formatShortDateTime(item.submittedAt)}
                    </span>
                    {item.kind === "lab" && item.raw ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onEvaluateSubmission?.(item.raw)}
                        className="bg-[#C5A059] hover:bg-[#d4b068] text-[#001F44] font-bold text-xs h-7 px-3 rounded-lg cursor-pointer"
                      >
                        Evaluate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onNavigate?.("students")}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white font-semibold text-xs h-7 px-3 rounded-lg cursor-pointer"
                      >
                        Grade Essay
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {combinedPendingQueue.length > 0 && (
            <div className="px-4 py-2.5 border-t border-[#F0F0F0] bg-[#FAFAFA] flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-mono">
                Showing {Math.min(5, combinedPendingQueue.length)} of {combinedPendingQueue.length} pending
              </span>
              <button
                type="button"
                onClick={() => onNavigate?.("students")}
                className="text-[#002D62] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Open Full Grading Hub <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </Card>

        {/* RIGHT (5 cols): Live Course & Chapters Snapshot */}
        <Card className="lg:col-span-5 bg-white border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#EAEAEA] bg-[#F8FAFC] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-[#C5A059]" />
                Course Content Snapshot
              </h3>
              <p className="text-[11px] text-slate-500">Live chapters, lessons &amp; published quizzes</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate?.("lesson-assessments")}
              className="h-7 px-2.5 text-[11px] border-[#002D62]/30 text-[#002D62] hover:bg-[#002D62] hover:text-white cursor-pointer"
            >
              Manage
            </Button>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col">
            {/* Mini Content Counters */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-lg font-bold text-[#002D62] font-mono">
                  {courseStats.chaptersCount}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">Chapters</div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-lg font-bold text-emerald-800 font-mono">
                  {courseStats.visibleLessons}
                </div>
                <div className="text-[10px] text-emerald-700 font-medium">Visible Lessons</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#002D62]/5 border border-[#002D62]/10">
                <div className="text-lg font-bold text-[#002D62] font-mono">
                  {courseStats.activeAssessments}
                </div>
                <div className="text-[10px] text-slate-600 font-medium">Active Quizzes</div>
              </div>
            </div>

            {courseStats.hiddenLessons > 0 && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <EyeOff className="h-3.5 w-3.5 text-amber-700" />
                  {courseStats.hiddenLessons} hidden {courseStats.hiddenLessons === 1 ? "lesson" : "lessons"} (draft / unpublished)
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate?.("lesson-assessments")}
                  className="font-bold underline cursor-pointer"
                >
                  Review
                </button>
              </div>
            )}

            {/* Chapters List */}
            <div className="space-y-2 flex-1">
              {isLoadingContent ? (
                <div className="py-6 text-center text-xs text-slate-400 font-mono">
                  Syncing chapters from cloud...
                </div>
              ) : courseStats.chapterSummaries.length === 0 ? (
                <div className="py-6 px-4 text-center rounded-xl border border-dashed border-slate-200 space-y-2">
                  <FileText className="h-7 w-7 text-slate-300 mx-auto" />
                  <div className="text-xs font-semibold text-slate-600">No chapters created yet</div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onNavigate?.("lesson-assessments")}
                    className="h-7 text-xs bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
                  >
                    Create Your First Chapter
                  </Button>
                </div>
              ) : (
                courseStats.chapterSummaries.slice(0, 5).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onNavigate?.("lesson-assessments")}
                    className="w-full text-left p-2.5 rounded-xl border border-[#EAEAEA] hover:border-[#002D62]/40 hover:bg-slate-50/70 transition-all flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-7 w-7 rounded-lg bg-[#002D62] text-[#DFCA95] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        {String(ch.order).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#002D62] truncate">{ch.title}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {ch.lessonCount} {ch.lessonCount === 1 ? "lesson" : "lessons"} • {ch.quizCount}{" "}
                          {ch.quizCount === 1 ? "quiz" : "quizzes"}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* 5. Bottom 12-Col Analytics Grid: Section Standing + Student Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT (6 cols): Dynamic Cohort Performance by Section */}
        <Card className="lg:col-span-6 bg-white border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden flex flex-col">
          <CardHeader className="p-4 border-b border-[#F0F0F0] bg-[#F8FAFC]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-[#C5A059]" />
                  Cohort Performance by Section
                </CardTitle>
                <CardDescription className="text-[11px] text-[#666]">
                  Live Classwork (40%) and OBE Final Standing across enrolled sections
                </CardDescription>
              </div>
              <Badge className="bg-[#002D62] text-white text-[10px] font-mono">
                {sectionCards.length} {sectionCards.length === 1 ? "Section" : "Sections"}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-3 flex-1">
            {sectionCards.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 space-y-1">
                <GraduationCap className="h-8 w-8 text-slate-300 mx-auto" />
                <div className="font-semibold text-slate-600">No enrolled students yet</div>
                <p className="text-[11px] text-slate-400">
                  Section averages will calculate automatically as students register and take assessments.
                </p>
              </div>
            ) : (
              sectionCards.map((sec) => {
                const gpaMeta = getFsuuGpaLabel(sec.avgFinal);
                const progressVal = sec.avgFinal > 0 ? sec.avgFinal : sec.avgCw;
                return (
                  <div
                    key={sec.name}
                    onClick={() => onNavigate?.("students")}
                    className="p-3.5 rounded-xl bg-white border border-[#EAEAEA] hover:border-[#002D62]/40 transition-all space-y-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-bold text-[#002D62] font-serif truncate">
                          {sec.name}
                        </span>
                        <Badge className="bg-slate-100 text-slate-700 text-[9.5px] font-mono">
                          {sec.totalStudents} {sec.totalStudents === 1 ? "Student" : "Students"}
                        </Badge>
                      </div>
                      <span className="text-xs font-bold font-mono text-[#002D62] whitespace-nowrap">
                        {sec.avgFinal > 0 ? `${sec.avgFinal}% Final` : `CW: ${sec.avgCw}%`}
                      </span>
                    </div>

                    <Progress
                      value={progressVal}
                      className="h-2 bg-[#E2E8F0] [&>div]:bg-[#002D62]"
                    />

                    <div className="flex items-center justify-between text-[10.5px] text-slate-500 font-mono flex-wrap gap-1">
                      <span>
                        Classwork: <strong className="text-slate-700">{sec.avgCw}%</strong> •{" "}
                        {sec.submissions} quizzes
                      </span>
                      <span className="text-[#002D62] font-bold">
                        GPA: {gpaMeta.gpa} ({gpaMeta.label})
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* RIGHT (6 cols): Student Standings Spotlight (Needs Support / Top / Recent Activity) */}
        <Card className="lg:col-span-6 bg-white border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#F0F0F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#C5A059]" />
                Student Insights &amp; Activity
              </h3>
              <p className="text-[11px] text-slate-500">
                Spot students needing help, top performers, and recent turn-ins
              </p>
            </div>

            <div className="flex items-center p-1 rounded-xl bg-slate-200/70 text-[11px] self-start sm:self-auto">
              {[
                { key: "support", label: `Support (${needsSupportStudents.length})` },
                { key: "top", label: "Top" },
                { key: "activity", label: "Recent" }
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSpotlightTab(t.key)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    spotlightTab === t.key
                      ? "bg-white text-[#002D62] font-bold shadow-2xs"
                      : "text-slate-600 hover:text-[#002D62]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-2.5 flex-1">
            {spotlightTab === "support" && (
              <>
                {needsSupportStudents.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                    <ShieldCheck className="h-7 w-7 text-emerald-500 mx-auto" />
                    <div className="font-bold text-[#002D62]">All students on track!</div>
                    <p className="text-[11px] text-slate-400">
                      No students are currently flagged below 75% or missing submissions.
                    </p>
                  </div>
                ) : (
                  needsSupportStudents.map((s) => (
                    <div
                      key={s.uuid || s.id}
                      onClick={() => onNavigate?.("students")}
                      className="p-3 rounded-xl border border-rose-100 bg-rose-50/30 hover:bg-rose-50/70 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-[10.5px] font-mono shrink-0">
                          {getInitials(s.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1E293B] truncate">{s.name}</div>
                          <div className="text-[10.5px] text-slate-500 font-mono">
                            {s.section} •{" "}
                            {s.assessmentsSubmitted === 0
                              ? "No assessments submitted yet"
                              : `${s.assessmentsSubmitted} quiz turn-in(s)`}
                          </div>
                        </div>
                      </div>
                      <Badge className="bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-mono shrink-0 inline-flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {s.effectiveProgressScore > 0 ? `${s.effectiveProgressScore}%` : "0%"}
                      </Badge>
                    </div>
                  ))
                )}
              </>
            )}

            {spotlightTab === "top" && (
              <>
                {topPerformers.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                    <Award className="h-7 w-7 text-slate-300 mx-auto" />
                    <div className="font-semibold text-slate-600">Awaiting student scores</div>
                    <p className="text-[11px] text-slate-400">
                      Top students will appear here as assessments and exams are graded.
                    </p>
                  </div>
                ) : (
                  topPerformers.map((s, index) => (
                    <div
                      key={s.uuid || s.id}
                      onClick={() => onNavigate?.("students")}
                      className="p-3 rounded-xl border border-[#EAEAEA] hover:border-[#002D62]/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`h-7 w-7 rounded-lg flex items-center justify-center font-bold text-xs font-mono shrink-0 ${
                            index === 0
                              ? "bg-[#C5A059] text-[#001F44]"
                              : index === 1
                              ? "bg-slate-200 text-slate-800"
                              : "bg-[#002D62]/10 text-[#002D62]"
                          }`}
                        >
                          #{index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#002D62] truncate">{s.name}</div>
                          <div className="text-[10.5px] text-slate-500 font-mono">
                            {s.section} • {s.assessmentsSubmitted || 0} quizzes completed
                          </div>
                        </div>
                      </div>
                      <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10.5px] font-mono font-bold shrink-0">
                        {s.effectiveProgressScore}%
                      </Badge>
                    </div>
                  ))
                )}
              </>
            )}

            {spotlightTab === "activity" && (
              <>
                {recentActivityFeed.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                    <Activity className="h-7 w-7 text-slate-300 mx-auto" />
                    <div className="font-semibold text-slate-600">No recent submissions yet</div>
                    <p className="text-[11px] text-slate-400">
                      Student quiz attempts and lab turn-ins will stream here live.
                    </p>
                  </div>
                ) : (
                  recentActivityFeed.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-xl border border-[#F0F0F0] hover:bg-slate-50 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[#002D62] truncate">{ev.studentName}</span>
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                            {ev.typeLabel}
                          </span>
                          {ev.isLate && (
                            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono font-bold">
                              Late
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {ev.action} • {ev.displayTime || formatShortDateTime(ev.timestamp)}
                        </div>
                      </div>
                      <Badge
                        className={`text-[10px] font-mono shrink-0 ${
                          ev.status === "pending"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {ev.scoreText}
                      </Badge>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
