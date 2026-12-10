"use client";

import React, { useState, useMemo } from "react";
import {
  Users,
  CheckCircle2,
  Clock,
  Terminal,
  Search,
  RefreshCw,
  Download,
  AlertTriangle,
  Award,
  RotateCcw,
  Check,
  Database,
  X,
  Eye,
  Pencil,
  CircleDashed,
  FolderOpen
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  computeStudentCtfSummary,
  saveFacultyCaseReview,
  resetStudentCaseSubmission
} from "@/lib/forensicCaseSubmissionsService";

function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function escapeCsvCell(val) {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function CaseMissionsScoreboard({
  cases = [],
  submissions = [],
  cohortRoster = [],
  isLoading = false,
  tableMissing = false,
  facultyName = "Faculty Instructor",
  initialCaseFilter = "All",
  onRefresh,
  onAfterMutate
}) {
  const [viewMode, setViewMode] = useState(
    initialCaseFilter && initialCaseFilter !== "All" ? "by-case" : "by-student"
  );
  const [selectedCaseId, setSelectedCaseId] = useState(
    initialCaseFilter && initialCaseFilter !== "All"
      ? initialCaseFilter
      : cases[0]?.id || ""
  );
  const [caseStatusFilter, setCaseStatusFilter] = useState("all"); // "all" | "done" | "missing"
  const [searchQuery, setSearchQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All");

  // Clean Student Detail Modal State
  const [modalStudentKey, setModalStudentKey] = useState(null);
  const [editingCaseId, setEditingCaseId] = useState(null);
  const [viewingStepsCaseId, setViewingStepsCaseId] = useState(null);
  const [scoreInput, setScoreInput] = useState("100");
  const [feedbackInput, setFeedbackInput] = useState("");
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [confirmResetCaseId, setConfirmResetCaseId] = useState(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const flashToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  // Sync external initialCaseFilter when faculty clicks "X solved" badge on a Case Docket card
  const [lastPropCaseFilter, setLastPropCaseFilter] = useState(initialCaseFilter);
  if (initialCaseFilter !== lastPropCaseFilter) {
    setLastPropCaseFilter(initialCaseFilter);
    if (initialCaseFilter && initialCaseFilter !== "All") {
      setSelectedCaseId(initialCaseFilter);
      setViewMode("by-case");
    }
  }

  // Ensure selectedCaseId falls back to the first available case
  const activeCase = useMemo(() => {
    if (!cases || cases.length === 0) return null;
    return cases.find((c) => c.id === selectedCaseId) || cases[0];
  }, [cases, selectedCaseId]);

  // Build unified student list combining enrolled cohortRoster + any external submitters
  const studentRows = useMemo(() => {
    const rowsByKey = new Map();
    const subsByStudent = new Map();

    (submissions || []).forEach((sub) => {
      const key = String(sub.studentId || "");
      if (!key) return;
      if (!subsByStudent.has(key)) subsByStudent.set(key, []);
      subsByStudent.get(key).push(sub);
    });

    // 1. All enrolled students
    (cohortRoster || []).forEach((student) => {
      const uuid = String(student.uuid || student.id || "");
      if (!uuid) return;

      const byUuid = subsByStudent.get(uuid) || [];
      const byDisplay =
        student.id && String(student.id) !== uuid ? subsByStudent.get(String(student.id)) || [] : [];

      const dedup = new Map();
      [...byUuid, ...byDisplay].forEach((s) => dedup.set(s.id, s));
      const studentSubs = Array.from(dedup.values()).sort(
        (a, b) =>
          new Date(b.solvedAt || b.updatedAt || 0).getTime() -
          new Date(a.solvedAt || a.updatedAt || 0).getTime()
      );

      const subByCase = {};
      studentSubs.forEach((s) => {
        subByCase[s.caseId] = s;
      });

      const summary = computeStudentCtfSummary(studentSubs, cases.length);
      rowsByKey.set(uuid, {
        key: uuid,
        studentId: uuid,
        studentIdNumber: student.id || uuid,
        name: student.name || "Unknown Student",
        email: student.email || "",
        section: student.section || "Unassigned",
        submissions: studentSubs,
        subByCase,
        ...summary
      });
    });

    // 2. Any submitters not yet in cohortRoster
    const matchedIds = new Set();
    (cohortRoster || []).forEach((s) => {
      if (s.uuid) matchedIds.add(String(s.uuid));
      if (s.id) matchedIds.add(String(s.id));
    });

    subsByStudent.forEach((subs, sid) => {
      if (matchedIds.has(sid)) return;
      const latest = subs[0];
      const subByCase = {};
      subs.forEach((s) => {
        subByCase[s.caseId] = s;
      });
      const summary = computeStudentCtfSummary(subs, cases.length);
      rowsByKey.set(sid, {
        key: sid,
        studentId: sid,
        studentIdNumber: latest?.studentIdNumber || sid,
        name: latest?.studentName || "Criminology Student",
        email: "",
        section: latest?.section || "Unassigned",
        submissions: subs,
        subByCase,
        ...summary
      });
    });

    return Array.from(rowsByKey.values()).sort((a, b) => {
      if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
      if ((b.ctfAverageScore ?? -1) !== (a.ctfAverageScore ?? -1)) {
        return (b.ctfAverageScore ?? -1) - (a.ctfAverageScore ?? -1);
      }
      return a.name.localeCompare(b.name);
    });
  }, [cohortRoster, submissions, cases.length]);

  const availableSections = useMemo(() => {
    const set = new Set();
    studentRows.forEach((r) => {
      if (r.section) set.add(r.section);
    });
    return Array.from(set).sort();
  }, [studentRows]);

  // 3 Plain-English Summary Stats
  const stats = useMemo(() => {
    const solvedSubs = (submissions || []).filter((s) => s.status === "solved");
    const activeStudents = studentRows.filter((r) => r.solvedCount > 0).length;
    const scoreVals = solvedSubs.map((s) => s.effectiveScore).filter((v) => Number.isFinite(v));
    const avgScore =
      scoreVals.length > 0
        ? Math.round(scoreVals.reduce((a, b) => a + b, 0) / scoreVals.length)
        : null;

    return {
      activeStudents,
      totalStudents: studentRows.length,
      totalSolves: solvedSubs.length,
      avgScore
    };
  }, [submissions, studentRows]);

  // Per-case solve counts
  const solvedCountByCase = useMemo(() => {
    const counts = {};
    studentRows.forEach((row) => {
      Object.values(row.subByCase || {}).forEach((sub) => {
        if (sub.status === "solved") {
          counts[sub.caseId] = (counts[sub.caseId] || 0) + 1;
        }
      });
    });
    return counts;
  }, [studentRows]);

  // Filtered students for By Student view
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return studentRows.filter((row) => {
      if (sectionFilter !== "All" && row.section !== sectionFilter) return false;
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.studentIdNumber.toLowerCase().includes(q) &&
        !row.section.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [studentRows, searchQuery, sectionFilter]);

  // Filtered student status list for the selected case in By Case view
  const activeCaseRoster = useMemo(() => {
    if (!activeCase) return [];
    return filteredStudents
      .map((student) => ({
        student,
        submission: student.subByCase?.[activeCase.id] || null
      }))
      .filter(({ submission }) => {
        if (caseStatusFilter === "done") return submission?.status === "solved";
        if (caseStatusFilter === "missing") return submission?.status !== "solved";
        return true;
      })
      .sort((a, b) => {
        const rank = (sub) => (sub?.status === "solved" ? 0 : sub ? 1 : 2);
        const diff = rank(a.submission) - rank(b.submission);
        if (diff !== 0) return diff;
        return a.student.name.localeCompare(b.student.name);
      });
  }, [activeCase, filteredStudents, caseStatusFilter]);

  const modalStudent = useMemo(
    () => studentRows.find((r) => r.key === modalStudentKey) || null,
    [studentRows, modalStudentKey]
  );

  // Open Student Details Pop-up (optionally pre-opening Edit Score for a specific case)
  const openStudentDetails = (student, focusCaseId = null) => {
    setModalStudentKey(student.key);
    setViewingStepsCaseId(null);
    setConfirmResetCaseId(null);

    if (focusCaseId && student.subByCase?.[focusCaseId]) {
      const sub = student.subByCase[focusCaseId];
      setEditingCaseId(focusCaseId);
      setScoreInput(String(sub.facultyScore ?? sub.score ?? 100));
      setFeedbackInput(sub.facultyFeedback || "");
    } else {
      setEditingCaseId(null);
      setScoreInput("100");
      setFeedbackInput("");
    }
  };

  const handleSaveScore = async (sub) => {
    setIsSavingReview(true);
    try {
      const numeric = Math.max(0, Math.min(100, Number(scoreInput) || 0));
      const res = await saveFacultyCaseReview({
        studentId: sub.studentId,
        caseId: sub.caseId,
        facultyScore: numeric,
        facultyFeedback: feedbackInput,
        reviewedBy: facultyName
      });
      if (!res.success) {
        flashToast("error", res.error || "Could not save score.");
        return;
      }
      setEditingCaseId(null);
      flashToast("success", `Saved CTF score (${numeric}%) for ${sub.studentName}.`);
      if (onRefresh) await onRefresh();
      if (onAfterMutate) await onAfterMutate();
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleAllowRetake = async (sub) => {
    const res = await resetStudentCaseSubmission({
      studentId: sub.studentId,
      caseId: sub.caseId
    });
    if (res.success) {
      setConfirmResetCaseId(null);
      setEditingCaseId(null);
      flashToast("success", `Reset ${sub.caseCode || sub.caseTitle} so ${sub.studentName} can retake it.`);
      if (onRefresh) await onRefresh();
      if (onAfterMutate) await onAfterMutate();
    }
  };

  const handleManualRefresh = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
      flashToast("success", "Scores refreshed.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredStudents.length === 0) {
      flashToast("error", "No student records to export.");
      return;
    }

    const caseHeaders = cases.map((c) => `${c.caseCode || c.title} (%)`);
    const headers = [
      "Student ID",
      "Student Name",
      "Section",
      "Cases Solved",
      "Total Cases",
      "CTF / Practicum Score (%)",
      "CTF XP",
      "Last Submitted",
      ...caseHeaders
    ];

    const rows = filteredStudents.map((s) => {
      const perCase = cases.map((c) => {
        const sub = s.subByCase?.[c.id];
        if (!sub) return "Not Started";
        if (sub.status !== "solved") return "Trying";
        return `${sub.effectiveScore}%`;
      });

      return [
        s.studentIdNumber,
        s.name,
        s.section,
        s.solvedCount,
        cases.length,
        s.ctfAverageScore !== null ? `${s.ctfAverageScore}%` : "—",
        s.totalXp,
        formatShortDate(s.latestSolvedAt),
        ...perCase
      ];
    });

    const csvContent =
      "\uFEFF" + [headers, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CDI409_CTF_Scores_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flashToast("success", `Exported ${filteredStudents.length} student CTF scores to CSV.`);
  };

  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Missing SQL table notice (only shown if cloud table isn't set up yet) */}
      {tableMissing && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <Database className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">One-time cloud setup needed: </span>
            Run{" "}
            <code className="px-1.5 py-0.5 rounded bg-white border border-amber-200 font-mono text-[10.5px]">
              supabase/create_forensic_case_submissions_table.sql
            </code>{" "}
            in Supabase SQL Editor to sync scores across devices.
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border animate-in fade-in ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 1. Simple 3-Stat Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Students Participating</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-[#002D62]">
                {stats.activeStudents}
              </span>
              <span className="text-xs text-slate-400">of {stats.totalStudents}</span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#002D62]/10 text-[#002D62] flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Cases Solved</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-emerald-700">
                {stats.totalSolves}
              </span>
              <span className="text-xs text-slate-400">
                across {cases.length} case{cases.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Average CTF Score</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-[#002D62]">
                {stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
              </span>
              <span className="text-[11px] text-slate-400">Separate from 40% Classwork</span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-[#C5A059] flex items-center justify-center">
            <Award className="h-5 w-5" />
          </div>
        </Card>
      </div>

      {/* 2. One Clean Toolbar */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Simple View Toggle: By Student vs By Case */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 gap-1 w-fit">
          <button
            type="button"
            onClick={() => setViewMode("by-student")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "by-student"
                ? "bg-[#002D62] text-white shadow-2xs"
                : "text-slate-600 hover:text-[#002D62]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>By Student</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("by-case")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === "by-case"
                ? "bg-[#002D62] text-white shadow-2xs"
                : "text-slate-600 hover:text-[#002D62]"
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>By Case Mission</span>
          </button>
        </div>

        {/* Search + Section + Sync + Export */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student name or ID..."
              className="w-full h-9 pl-8.5 pr-3 rounded-xl border border-slate-200 bg-[#FAFBFD] focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#002D62]"
            />
          </div>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAFBFD] text-xs font-semibold text-[#002D62] focus:outline-none cursor-pointer"
          >
            <option value="All">All Sections</option>
            {availableSections.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            title="Refresh scores"
            className="h-9 px-3 rounded-xl text-xs bg-white border-slate-200 text-[#002D62] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs bg-[#002D62] hover:bg-[#001F44] text-[#DFCA95] font-bold gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* =========================================================================
          VIEW A: BY STUDENT (Clean 5-Column Class Gradebook)
         ========================================================================= */}
      {viewMode === "by-student" && (
        <Card className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-500">Loading student scores...</div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-1.5">
              <Users className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-[#002D62]">No students found</div>
              <p className="text-xs text-slate-500">
                Try clearing your search or section filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-[#F4F7FB] border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <th className="py-3.5 pl-5 pr-3">Student</th>
                    <th className="py-3.5 px-3">Section</th>
                    <th className="py-3.5 px-3">Cases Completed</th>
                    <th className="py-3.5 px-3 text-center">CTF Score</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.key}
                      onClick={() => openStudentDetails(student)}
                      className="hover:bg-[#F8FAFD] transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-[#002D62]/10 text-[#002D62] font-bold text-xs flex items-center justify-center shrink-0">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-[#002D62] truncate">
                              {student.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 truncate">
                              {student.studentIdNumber}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {student.section}
                      </td>

                      <td className="py-3.5 px-3 min-w-[170px]">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-semibold text-slate-800">
                            {student.solvedCount} of {cases.length} done
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {student.completionPct}%
                          </span>
                        </div>
                        <Progress
                          value={student.completionPct}
                          className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
                        />
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {student.ctfAverageScore !== null ? (
                          <div className="inline-flex flex-col items-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-mono font-bold text-xs border ${
                                student.ctfAverageScore >= 75
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {student.ctfAverageScore}%
                            </span>
                            <span className="text-[10px] font-mono text-[#9A742E] mt-0.5">
                              +{student.totalXp} XP
                            </span>
                          </div>
                        ) : student.inProgressCount > 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            In Progress
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Not started</span>
                        )}
                      </td>

                      <td
                        className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openStudentDetails(student)}
                          className="h-8 px-3 rounded-xl text-xs font-semibold text-[#002D62] border-slate-200 hover:bg-[#002D62] hover:text-white gap-1.5 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Details</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* =========================================================================
          VIEW B: BY CASE MISSION (Pick 1 Case -> See Who's Done vs Not Done)
         ========================================================================= */}
      {viewMode === "by-case" && (
        <div className="space-y-3.5">
          {cases.length === 0 ? (
            <Card className="p-10 bg-white border border-dashed border-slate-300 rounded-2xl text-center text-xs text-slate-500">
              No published Case Missions yet. Publish a case in the Case Dockets tab first.
            </Card>
          ) : (
            <>
              {/* Clickable Case Picker Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {cases.map((c) => {
                  const isSelected = activeCase?.id === c.id;
                  const doneCount = solvedCountByCase[c.id] || 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCaseId(c.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#002D62] text-white border-[#002D62] shadow-sm"
                          : "bg-white text-slate-800 border-slate-200 hover:border-[#002D62]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isSelected
                              ? "bg-white/15 text-[#DFCA95]"
                              : "bg-[#002D62]/10 text-[#002D62]"
                          }`}
                        >
                          {c.caseCode}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            isSelected ? "text-[#DFCA95]" : "text-emerald-700"
                          }`}
                        >
                          {doneCount} / {studentRows.length} done
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-bold truncate">{c.title}</div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Case Status Table */}
              {activeCase && (
                <Card className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#002D62]">{activeCase.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {activeCase.caseCode} · Reward: +{activeCase.xpReward} XP
                      </div>
                    </div>

                    {/* Simple Done / Not Done filter pills */}
                    <div className="inline-flex items-center p-0.5 rounded-xl bg-white border border-slate-200 gap-0.5">
                      {[
                        { id: "all", label: "All Students" },
                        { id: "done", label: "Done" },
                        { id: "missing", label: "Not Done" }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCaseStatusFilter(tab.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                            caseStatusFilter === tab.id
                              ? "bg-[#002D62] text-white"
                              : "text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeCaseRoster.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-500">
                      No students match this filter.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="bg-[#F4F7FB] border-b border-slate-200 text-[11px] font-bold text-slate-600">
                            <th className="py-3 pl-5 pr-3">Student</th>
                            <th className="py-3 px-3">Section</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-3 text-center">Score</th>
                            <th className="py-3 pl-3 pr-5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {activeCaseRoster.map(({ student, submission }) => {
                            const isDone = submission?.status === "solved";
                            return (
                              <tr
                                key={student.key}
                                onClick={() => openStudentDetails(student, activeCase.id)}
                                className="hover:bg-[#F8FAFD] transition-colors cursor-pointer"
                              >
                                <td className="py-3 pl-5 pr-3">
                                  <div className="font-bold text-slate-900">{student.name}</div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    {student.studentIdNumber}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-slate-700">{student.section}</td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  {isDone ? (
                                    <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                      <span>Done</span>
                                      <span className="text-[10.5px] font-normal text-slate-400">
                                        · {formatDateTime(submission.solvedAt || submission.updatedAt)}
                                      </span>
                                    </div>
                                  ) : submission ? (
                                    <div className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                                      <Clock className="h-3.5 w-3.5" />
                                      <span>Trying ({submission.attemptsCount} tries)</span>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5 text-slate-400">
                                      <CircleDashed className="h-3.5 w-3.5" />
                                      <span>Not started</span>
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-3 text-center font-mono font-bold text-[#002D62]">
                                  {isDone || submission?.facultyScore !== null && submission?.facultyScore !== undefined
                                    ? `${submission.effectiveScore}%`
                                    : "—"}
                                </td>
                                <td
                                  className="py-3 pl-3 pr-5 text-right"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {submission ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openStudentDetails(student, activeCase.id)}
                                      className="h-7.5 px-3 rounded-lg text-[11px] font-semibold text-[#002D62] border-slate-200 hover:bg-[#002D62] hover:text-white cursor-pointer"
                                    >
                                      Review / Edit
                                    </Button>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">Waiting</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          CLEAN POP-UP MODAL: STUDENT CTF DETAILS & QUICK SCORE EDITOR
         ========================================================================= */}
      {modalStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setModalStudentKey(null)}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[88vh] rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#002D62] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-full bg-white/15 text-[#DFCA95] font-bold text-sm flex items-center justify-center shrink-0">
                  {modalStudent.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold font-serif truncate">{modalStudent.name}</h3>
                  <div className="text-xs text-sky-200 truncate">
                    {modalStudent.studentIdNumber} · {modalStudent.section}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalStudentKey(null)}
                className="p-1.5 rounded-xl text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Compact Student CTF Summary */}
            <div className="px-6 py-3.5 bg-[#F4F7FB] border-b border-slate-200/80 grid grid-cols-3 gap-3 text-center shrink-0">
              <div className="bg-white rounded-xl p-2.5 border border-slate-200/70">
                <div className="text-[10.5px] font-semibold text-slate-500">Cases Done</div>
                <div className="text-lg font-bold font-mono text-[#002D62]">
                  {modalStudent.solvedCount} / {cases.length}
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-slate-200/70">
                <div className="text-[10.5px] font-semibold text-slate-500">CTF Score</div>
                <div className="text-lg font-bold font-mono text-emerald-700">
                  {modalStudent.ctfAverageScore !== null ? `${modalStudent.ctfAverageScore}%` : "—"}
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-slate-200/70">
                <div className="text-[10.5px] font-semibold text-slate-500">Total XP</div>
                <div className="text-lg font-bold font-mono text-[#9A742E]">
                  +{modalStudent.totalXp} XP
                </div>
              </div>
            </div>

            {/* Clean Case-by-Case Checklist */}
            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#002D62]">Case Missions Checklist</span>
                <span className="text-[11px] text-slate-500">
                  Tracked separately from 40% Classwork
                </span>
              </div>

              {cases.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                  No published Case Missions yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {cases.map((c) => {
                    const sub = modalStudent.subByCase?.[c.id] || null;
                    const isDone = sub?.status === "solved";
                    const isEditing = editingCaseId === c.id;
                    const isViewingSteps = viewingStepsCaseId === c.id;
                    const cmdCount = sub?.commandsUsed?.length || 0;
                    const fewStepsWarning = isDone && cmdCount < 2;

                    return (
                      <div
                        key={c.id}
                        className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                          isDone
                            ? "bg-white border-emerald-200/90"
                            : sub
                            ? "bg-amber-50/40 border-amber-200/80"
                            : "bg-slate-50/70 border-slate-200/70"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : sub ? (
                                <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                              ) : (
                                <CircleDashed className="h-4 w-4 text-slate-400 shrink-0" />
                              )}
                              <span className="font-bold text-xs text-slate-900">{c.title}</span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {c.caseCode}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-500 pl-6 flex items-center gap-2 flex-wrap">
                              {isDone ? (
                                <>
                                  <span>Done {formatDateTime(sub.solvedAt || sub.updatedAt)}</span>
                                  <span>
                                    · {sub.attemptsCount} {sub.attemptsCount === 1 ? "try" : "tries"}
                                  </span>
                                  {fewStepsWarning && (
                                    <span className="text-amber-700 font-semibold">
                                      · Only {cmdCount} step{cmdCount === 1 ? "" : "s"} ran (check work)
                                    </span>
                                  )}
                                </>
                              ) : sub ? (
                                <span>
                                  In progress · {sub.attemptsCount}{" "}
                                  {sub.attemptsCount === 1 ? "attempt" : "attempts"} so far
                                </span>
                              ) : (
                                <span>Not started yet</span>
                              )}
                            </div>
                          </div>

                          {/* Score + Simple Buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            {sub ? (
                              <>
                                <span
                                  className={`font-mono font-bold text-sm px-2.5 py-0.5 rounded-lg ${
                                    isDone
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-amber-50 text-amber-800"
                                  }`}
                                >
                                  {isDone || sub.facultyScore !== null ? `${sub.effectiveScore}%` : "Trying"}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewingStepsCaseId(isViewingSteps ? null : c.id);
                                  }}
                                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                                    isViewingSteps
                                      ? "bg-slate-800 text-white border-slate-800"
                                      : "bg-white text-slate-700 border-slate-200 hover:border-[#002D62]"
                                  }`}
                                >
                                  <Terminal className="h-3 w-3" />
                                  <span>Steps ({cmdCount})</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditing) {
                                      setEditingCaseId(null);
                                    } else {
                                      setEditingCaseId(c.id);
                                      setScoreInput(String(sub.facultyScore ?? sub.score ?? 100));
                                      setFeedbackInput(sub.facultyFeedback || "");
                                      setConfirmResetCaseId(null);
                                    }
                                  }}
                                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                    isEditing
                                      ? "bg-[#002D62] text-white"
                                      : "bg-[#002D62]/10 text-[#002D62] hover:bg-[#002D62] hover:text-white"
                                  }`}
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>{isEditing ? "Close" : "Edit Score"}</span>
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">—</span>
                            )}
                          </div>
                        </div>

                        {/* Existing Faculty Note Preview */}
                        {sub?.facultyFeedback && !isEditing && (
                          <div className="ml-6 px-3 py-2 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-[11px] text-slate-700">
                            <span className="font-bold text-[#002D62]">Your Note: </span>
                            {sub.facultyFeedback}
                          </div>
                        )}

                        {/* Collapsible Steps / Terminal Commands */}
                        {sub && isViewingSteps && (
                          <div className="ml-0 sm:ml-6 space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-600">
                              Commands typed by {modalStudent.name}:
                            </div>
                            <div className="rounded-xl bg-[#0B1220] text-slate-200 p-3 font-mono text-[11px] max-h-40 overflow-y-auto space-y-1">
                              {cmdCount === 0 ? (
                                <div className="text-slate-400 italic">
                                  No terminal commands were typed before submitting the flag.
                                </div>
                              ) : (
                                sub.commandsUsed.map((cmd, idx) => (
                                  <div key={idx} className="flex gap-2">
                                    <span className="text-slate-500 select-none w-5 text-right shrink-0">
                                      {idx + 1}
                                    </span>
                                    <span className="text-emerald-400 shrink-0">$</span>
                                    <span className="break-all">{cmd}</span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}

                        {/* Simple Inline Edit Score Form */}
                        {sub && isEditing && (
                          <div className="ml-0 sm:ml-6 p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-700">
                                  Score (0–100)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={scoreInput}
                                  onChange={(e) => setScoreInput(e.target.value)}
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-[#002D62]"
                                />
                              </div>
                              <div className="sm:col-span-3 space-y-1">
                                <label className="text-[11px] font-semibold text-slate-700">
                                  Short Note for Student (optional)
                                </label>
                                <input
                                  type="text"
                                  value={feedbackInput}
                                  onChange={(e) => setFeedbackInput(e.target.value)}
                                  placeholder="e.g., Great investigation steps!"
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {confirmResetCaseId === c.id ? (
                                <div className="flex items-center gap-1.5 text-[11px]">
                                  <span className="text-rose-700 font-semibold">
                                    Clear this submission?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleAllowRetake(sub)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                                  >
                                    Yes, Reset
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmResetCaseId(null)}
                                    className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmResetCaseId(c.id)}
                                  className="text-[11px] text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Allow Retake</span>
                                </button>
                              )}

                              <Button
                                type="button"
                                size="sm"
                                disabled={isSavingReview}
                                onClick={() => handleSaveScore(sub)}
                                className="h-8 px-4 rounded-xl bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{isSavingReview ? "Saving..." : "Save Score"}</span>
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setModalStudentKey(null)}
                className="h-8 px-4 rounded-xl text-xs border-slate-300 text-slate-700 cursor-pointer"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
