"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  HelpCircle,
  FileUp,
  Check,
  Flag,
  ChevronLeft,
  BarChart3,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Filter
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import LessonAssessmentActivity from "@/components/LessonAssessmentActivity";
import {
  ACTIVITY_TYPES,
  getLessonAssessment,
  getPublishedActivityTypes,
  getAssessmentAvailability,
  isAttemptLate
} from "@/lib/lessonAssessmentsService";

const GRADING_SCALE = [
  { min: 96, max: 100, grade: "1.0", remark: "Excellent Mastery", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { min: 92, max: 95, grade: "1.2", remark: "Superior", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { min: 88, max: 91, grade: "1.3", remark: "Very Good", color: "text-blue-700 bg-blue-50 border-blue-200" },
  { min: 84, max: 87, grade: "1.5", remark: "Good", color: "text-blue-700 bg-blue-50 border-blue-200" },
  { min: 80, max: 83, grade: "1.8", remark: "Above Average", color: "text-indigo-700 bg-indigo-50 border-indigo-200" },
  { min: 75, max: 79, grade: "2.2", remark: "Satisfactory (Passing)", color: "text-amber-700 bg-amber-50 border-amber-200" },
  { min: 60, max: 74, grade: "2.8", remark: "Needs Review", color: "text-orange-700 bg-orange-50 border-orange-200" },
  { min: 0, max: 59, grade: "3.0", remark: "For Retake / Practice", color: "text-rose-700 bg-rose-50 border-rose-200" }
];

function percentageToGrade(pct) {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return "-";
  const val = Math.round(Number(pct));
  const match = GRADING_SCALE.find((row) => val >= row.min && val <= row.max);
  return match ? match.grade : "3.0";
}

function formatShortDate(iso) {
  if (!iso) return { date: "Open", time: "" };
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
    return { date, time };
  } catch {
    return { date: "Open", time: "" };
  }
}

export default function StudentAssessmentsHub({
  assessableItems = [],
  allLessonAttempts = {},
  refreshTick = 0,
  userId = "guest-student",
  studentName = "Criminology Student",
  onAwardXP
}) {
  const [activeSubTab, setActiveSubTab] = useState("all"); // "all" | "analytics" | "grading-scale"
  const [lessonFilter, setLessonFilter] = useState("all");
  const [openedRow, setOpenedRow] = useState(null); // { item, activityType }
  const [clockNow, setClockNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setClockNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Build flat list of every Faculty-enabled assessment activity across lessons
  const assessmentRows = useMemo(() => {
    void refreshTick;
    const rows = [];
    assessableItems.forEach((item) => {
      const cfg = getLessonAssessment(item.id, item.lessonRef, item.title);
      const publishedTypes = getPublishedActivityTypes(cfg);
      const lessonAtt = allLessonAttempts[item.key] || {};

      publishedTypes.forEach((type) => {
        const attempt = lessonAtt[type.id] || null;
        const isSituational = type.id === "situational";

        const maxPoints =
          type.id === "multiple-choice"
            ? (cfg.multipleChoice || []).length
            : type.id === "true-false"
            ? (cfg.trueFalse || []).length
            : type.id === "identification"
            ? (cfg.identification || []).length
            : type.id === "matching"
            ? (cfg.matching?.pairs || []).length
            : 100;

        const submitted = Boolean(attempt);
        const graded = submitted && (!isSituational || attempt.status === "graded");

        let scoreDisplay = `0/${maxPoints}`;
        let pctValue = null;
        if (submitted) {
          if (isSituational) {
            if (attempt.status === "graded" && attempt.facultyScore !== null && attempt.facultyScore !== undefined) {
              pctValue = Math.round(Number(attempt.facultyScore));
              scoreDisplay = `${pctValue}/100`;
            } else {
              scoreDisplay = "Pending";
              pctValue = null;
            }
          } else {
            const sc = Number(attempt.score ?? 0);
            const mx = Number(attempt.maxScore ?? maxPoints) || maxPoints;
            pctValue = mx > 0 ? Math.round((sc / mx) * 100) : 0;
            scoreDisplay = `${sc}/${mx}`;
          }
        }

        const avail = getAssessmentAvailability(cfg, clockNow);
        const wasLate = isAttemptLate(attempt, cfg);
        const dueStamp = cfg.dueDate ? formatShortDate(cfg.dueDate) : null;

        rows.push({
          rowId: `${item.key}:${type.id}`,
          item,
          type,
          isSituational,
          title: `${item.title} (${type.label})`,
          subtitle: `${item.sectionTitle} · ${isSituational ? "Activity" : "Quiz"}${
            avail.hasTimeLimit ? ` · ${avail.timeLimitMinutes}m limit` : ""
          }`,
          submitted,
          graded,
          attempt,
          avail,
          wasLate,
          scoreDisplay,
          pctValue,
          gradeDisplay: graded && pctValue !== null ? percentageToGrade(pctValue) : submitted ? "P" : "—",
          submittedStamp: attempt?.submittedAt ? formatShortDate(attempt.submittedAt) : null,
          dueStamp,
          updatedStamp: cfg.updatedAt ? formatShortDate(cfg.updatedAt) : { date: "Open", time: "" }
        });
      });
    });
    return rows;
  }, [assessableItems, allLessonAttempts, refreshTick, clockNow]);

  const filteredRows = useMemo(() => {
    if (lessonFilter === "all") return assessmentRows;
    return assessmentRows.filter((r) => r.item.key === lessonFilter);
  }, [assessmentRows, lessonFilter]);

  const weightPerRow =
    filteredRows.length > 0 ? Math.round((100 / filteredRows.length) * 10) / 10 : 0;

  // Overall average across filtered table rows
  const overallSummary = useMemo(() => {
    const gradedRows = filteredRows.filter((r) => r.graded && r.pctValue !== null);
    const submittedCount = filteredRows.filter((r) => r.submitted).length;
    if (gradedRows.length === 0) {
      return { avgPct: null, overallGrade: "—", submittedCount, gradedCount: 0 };
    }
    const avgPct = Math.round(
      gradedRows.reduce((sum, r) => sum + r.pctValue, 0) / gradedRows.length
    );
    return {
      avgPct,
      overallGrade: percentageToGrade(avgPct),
      submittedCount,
      gradedCount: gradedRows.length
    };
  }, [filteredRows]);

  // Overall average across ALL assessments (for the Analytics tab)
  const allOverallSummary = useMemo(() => {
    const gradedRows = assessmentRows.filter((r) => r.graded && r.pctValue !== null);
    const submittedCount = assessmentRows.filter((r) => r.submitted).length;
    if (gradedRows.length === 0) {
      return { avgPct: null, overallGrade: "—", submittedCount, gradedCount: 0 };
    }
    const avgPct = Math.round(
      gradedRows.reduce((sum, r) => sum + r.pctValue, 0) / gradedRows.length
    );
    return {
      avgPct,
      overallGrade: percentageToGrade(avgPct),
      submittedCount,
      gradedCount: gradedRows.length
    };
  }, [assessmentRows]);

  // Analytics grouped by the 5 activity types
  const analyticsByType = useMemo(() => {
    return ACTIVITY_TYPES.map((type) => {
      const matching = assessmentRows.filter((r) => r.type.id === type.id);
      const done = matching.filter((r) => r.submitted);
      const graded = matching.filter((r) => r.graded && r.pctValue !== null);
      const avg =
        graded.length > 0
          ? Math.round(graded.reduce((s, r) => s + r.pctValue, 0) / graded.length)
          : null;
      return {
        ...type,
        total: matching.length,
        doneCount: done.length,
        avgPct: avg
      };
    });
  }, [assessmentRows]);

  // Focused interactive assessment view when a student clicks a row in the table
  if (openedRow) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpenedRow(null)}
            className="h-8.5 px-3 text-xs font-semibold text-[#002D62] border-slate-200 bg-white hover:bg-slate-50 rounded-xl gap-1.5 cursor-pointer shadow-2xs"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to Assessments</span>
          </Button>
          <span className="text-xs font-mono text-slate-500">
            {openedRow.item.sectionTitle}
          </span>
        </div>

        <LessonAssessmentActivity
          key={`focused:${userId}:${openedRow.item.key}:${openedRow.activityType}`}
          lessonKey={openedRow.item.key}
          lessonId={openedRow.item.id}
          lessonRef={openedRow.item.lessonRef}
          lessonTitle={openedRow.item.title}
          initialActivityType={openedRow.activityType}
          userId={userId}
          studentName={studentName}
          onAwardXP={onAwardXP}
          onDone={() => setOpenedRow(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Clean Minimal Title & Pill Segmented Tabs (Inspired by Clean LMS Design) */}
      <div className="space-y-3.5">
        <h1 className="text-2xl font-bold text-[#002D62] tracking-tight font-serif">
          Assessments
        </h1>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Rounded-Full Pill Bar: All [N] | Analytics | Grading scale */}
          <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-full border border-slate-200/90 shadow-xs w-fit">
            <button
              type="button"
              onClick={() => setActiveSubTab("all")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeSubTab === "all"
                  ? "bg-[#002D62] text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>All</span>
              <span
                className={`h-5 min-w-5 px-1.5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                  activeSubTab === "all"
                    ? "bg-white text-[#002D62]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {filteredRows.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("analytics")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activeSubTab === "analytics"
                  ? "bg-[#002D62] text-white font-bold shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Analytics
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("grading-scale")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activeSubTab === "grading-scale"
                  ? "bg-[#002D62] text-white font-bold shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Grading scale
            </button>
          </div>

          {/* Optional Clean Lesson Filter */}
          {activeSubTab === "all" && assessableItems.length > 1 && (
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <select
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-700 font-medium shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#002D62]/20"
              >
                <option value="all">All Lessons ({assessableItems.length})</option>
                {assessableItems.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: ALL ASSESSMENTS TABLE
         ===================================================================== */}
      {activeSubTab === "all" && (
        <Card className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          {filteredRows.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ClipboardCheck className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">No Assessments Active</div>
              <p className="text-xs text-slate-500">
                Your instructor has not enabled any assessments for this lesson yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="bg-[#F4F7FB] border-b border-slate-200/80 text-[11.5px] font-bold text-slate-700">
                    <th className="py-3.5 pl-5 pr-4 w-[44%]">Assessment</th>
                    <th className="py-3.5 px-3 text-center">Due</th>
                    <th className="py-3.5 px-3 text-center">Submitted On</th>
                    <th className="py-3.5 px-3 text-center">% of overall</th>
                    <th className="py-3.5 px-3 text-center">Submitted</th>
                    <th className="py-3.5 px-3 text-center">Graded</th>
                    <th className="py-3.5 px-3 text-center">Score</th>
                    <th className="py-3.5 pl-3 pr-5 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.rowId}
                      onClick={() =>
                        setOpenedRow({ item: row.item, activityType: row.type.id })
                      }
                      className="hover:bg-[#F8FAFD] transition-colors cursor-pointer group"
                    >
                      {/* Assessment Icon + Blue Clickable Title + Subtitle */}
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 text-[#002D62] shrink-0">
                            {row.isSituational ? (
                              <FileUp className="h-4 w-4" />
                            ) : (
                              <HelpCircle className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#002D62] group-hover:underline leading-snug">
                              {row.title}
                            </div>
                            <div className="text-[11px] text-[#002D62]/80 mt-0.5">
                              {row.subtitle}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Due Date / Open Status */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {row.dueStamp ? (
                          <>
                            <div
                              className={`font-medium ${
                                row.avail.isPastDue ? "text-rose-600" : "text-slate-700"
                              }`}
                            >
                              {row.dueStamp.date}
                            </div>
                            {row.dueStamp.time && (
                              <div className="text-[10px] text-slate-400">{row.dueStamp.time}</div>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-400">Open</span>
                        )}
                      </td>

                      {/* Submitted On */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {row.submittedStamp ? (
                          <>
                            <div className="text-slate-700 font-medium">{row.submittedStamp.date}</div>
                            <div className="text-[10px] text-slate-400">{row.submittedStamp.time}</div>
                            {row.wasLate && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-bold">
                                Late
                              </span>
                            )}
                          </>
                        ) : row.avail.isClosed ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10.5px] font-semibold">
                            Closed
                          </span>
                        ) : (
                          <span className="text-slate-400">Open</span>
                        )}
                      </td>

                      {/* % of overall */}
                      <td className="py-3.5 px-3 text-center text-slate-700 font-medium">
                        {weightPerRow}%
                      </td>

                      {/* Submitted Checkmark or Flag */}
                      <td className="py-3.5 px-3 text-center">
                        {row.submitted ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto stroke-[2.5]" />
                        ) : (
                          <Flag className="h-3.5 w-3.5 text-slate-400 mx-auto" />
                        )}
                      </td>

                      {/* Graded Checkmark or Dash / Clock */}
                      <td className="py-3.5 px-3 text-center">
                        {row.graded ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto stroke-[2.5]" />
                        ) : row.submitted && row.isSituational ? (
                          <Clock className="h-3.5 w-3.5 text-amber-500 mx-auto" title="Pending faculty review" />
                        ) : (
                          <span className="text-slate-400 font-medium">—</span>
                        )}
                      </td>

                      {/* Score + Percentage */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="text-slate-800 font-semibold">{row.scoreDisplay}</div>
                        {row.pctValue !== null && (
                          <div className="text-[10px] text-slate-400">{row.pctValue}%</div>
                        )}
                      </td>

                      {/* Grade */}
                      <td className="py-3.5 pl-3 pr-5 text-center font-semibold text-slate-700">
                        {row.gradeDisplay}
                      </td>
                    </tr>
                  ))}
                </tbody>

                {/* Overall Result Summary Row */}
                <tfoot>
                  <tr className="border-t border-slate-200 bg-white">
                    <td colSpan={6} className="py-4 pl-5 pr-3 text-right text-xs font-bold text-slate-800">
                      Overall result
                    </td>
                    <td className="py-4 px-3 text-center text-xs font-bold text-slate-800">
                      {overallSummary.avgPct !== null ? `${overallSummary.avgPct}%` : "—"}
                    </td>
                    <td className="py-4 pl-3 pr-5 text-center text-xs font-bold text-slate-800">
                      {overallSummary.overallGrade}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* =====================================================================
          SUB-TAB 2: ANALYTICS
         ===================================================================== */}
      {activeSubTab === "analytics" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Submitted Activities</div>
              <div className="text-2xl font-bold text-[#002D62] font-mono">
                {allOverallSummary.submittedCount}{" "}
                <span className="text-xs font-normal text-slate-400">/ {assessmentRows.length}</span>
              </div>
              <Progress
                value={
                  assessmentRows.length > 0
                    ? Math.round((allOverallSummary.submittedCount / assessmentRows.length) * 100)
                    : 0
                }
                className="h-1.5 bg-slate-100"
              />
            </Card>

            <Card className="p-4 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Overall Average</div>
              <div className="text-2xl font-bold text-[#002D62] font-mono">
                {allOverallSummary.avgPct !== null ? `${allOverallSummary.avgPct}%` : "—"}
              </div>
              <div className="text-[10.5px] text-slate-500">Across {allOverallSummary.gradedCount} graded activities</div>
            </Card>

            <Card className="p-4 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Estimated Rating</div>
              <div className="text-2xl font-bold text-emerald-700 font-mono">
                {allOverallSummary.overallGrade}
              </div>
              <div className="text-[10.5px] text-slate-500">Formative CDI 409 standing</div>
            </Card>

            <Card className="p-4 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">Assessment XP Earned</div>
              <div className="text-2xl font-bold text-[#C5A059] font-mono">
                +{allOverallSummary.submittedCount * 25} XP
              </div>
              <div className="text-[10.5px] text-slate-500">+25 XP per completed activity</div>
            </Card>
          </div>

          <Card className="p-5 bg-white border-slate-200 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <BarChart3 className="h-4 w-4 text-[#002D62]" />
              <h2 className="text-sm font-bold text-slate-900 font-serif">
                Performance Breakdown by Activity Type
              </h2>
            </div>

            <div className="space-y-3.5">
              {analyticsByType.map((t) => {
                const completionPct = t.total > 0 ? Math.round((t.doneCount / t.total) * 100) : 0;
                return (
                  <div key={t.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{t.title}</span>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-slate-500">
                          {t.doneCount}/{t.total} Completed
                        </span>
                        <span className="font-bold text-[#002D62] w-12 text-right">
                          {t.avgPct !== null ? `${t.avgPct}%` : "—"}
                        </span>
                      </div>
                    </div>
                    <Progress value={t.avgPct !== null ? t.avgPct : completionPct} className="h-2 bg-slate-100" />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: GRADING SCALE
         ===================================================================== */}
      {activeSubTab === "grading-scale" && (
        <Card className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 font-serif flex items-center gap-2">
                <Award className="h-4 w-4 text-[#002D62]" />
                CDI 409 Formative Assessment Grading Scale
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reference conversion table for quiz scores and faculty-evaluated Present Case responses.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F7FB] border-b border-slate-200/80 text-xs font-bold text-slate-700">
                  <th className="py-3 px-5">Percentage Range</th>
                  <th className="py-3 px-5 text-center">Grade Equivalent</th>
                  <th className="py-3 px-5">Descriptive Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {GRADING_SCALE.map((row) => (
                  <tr key={row.grade} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono font-semibold text-slate-800">
                      {row.min}% – {row.max}%
                    </td>
                    <td className="py-3 px-5 text-center font-mono font-bold text-[#002D62]">
                      {row.grade}
                    </td>
                    <td className="py-3 px-5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${row.color}`}>
                        <CheckCircle2 className="h-3 w-3" />
                        {row.remark}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
