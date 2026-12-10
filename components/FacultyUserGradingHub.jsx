"use client";

import React, { useState, useMemo } from "react";
import {
  Users,
  Download,
  RefreshCw,
  Search,
  Trash2,
  Key,
  Eye,
  X,
  Check,
  Clock,
  CheckCircle2,
  AlertCircle,
  ClipboardCheck,
  FileEdit,
  HelpCircle,
  Save,
  Award,
  BarChart2,
  UserPlus,
  UserCheck,
  Copy,
  Loader2,
  GraduationCap,
  Trophy,
  Terminal,
  RotateCcw
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ACTIVITY_TYPES,
  getLessonAssessment,
  isAttemptLate,
  saveFacultyReview
} from "@/lib/lessonAssessmentsService";
import {
  saveFacultyCaseReview,
  resetStudentCaseSubmission
} from "@/lib/forensicCaseSubmissionsService";
import {
  saveStudentExamGrades,
  updateStudentProfile,
  deleteStudentProfiles,
  createStudentAccount,
  enrollExistingStudent,
  searchExistingStudentAccounts
} from "@/lib/rosterService";

const DEFAULT_CREATE_STUDENT_FORM = {
  fullName: "",
  email: "",
  studentId: "",
  section: "Section Alpha",
  customSection: "",
  program: "Bachelor of Science in Criminology",
  yearLevel: "4th Year",
  password: ""
};

const DEFAULT_ENROLL_FORM = {
  userId: "",
  email: "",
  fullName: "",
  studentId: "",
  section: "Section Alpha",
  customSection: "",
  program: "Bachelor of Science in Criminology",
  yearLevel: "4th Year"
};

function generateStudentTempPassword() {
  return `Ur10s_${Math.random().toString(36).slice(2, 8)}!`;
}

function computeGpa(finalPct) {
  const n = Number(finalPct || 0);
  if (n >= 97) return "1.00";
  if (n >= 94) return "1.25";
  if (n >= 91) return "1.50";
  if (n >= 88) return "1.75";
  if (n >= 85) return "2.00";
  if (n >= 82) return "2.25";
  if (n >= 79) return "2.50";
  if (n >= 75) return "3.00";
  return "5.00";
}

function formatDateCompact(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function escapeCsvCell(val) {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function FacultyUserGradingHub({
  cohortRoster = [],
  isLoadingRoster = false,
  gradeCurveOffset = 0,
  facultyName = "Faculty Instructor",
  liveSubmissionNotice = null,
  onDismissNotice,
  onRefreshRoster,
  onResetPassword,
  onOpenAssessmentsTab
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "pending" | "passing" | "at-risk"
  const [selectedUuids, setSelectedUuids] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  // Student Detail / Grading Modal state
  const [selectedStudentUuid, setSelectedStudentUuid] = useState(null);
  const [modalTab, setModalTab] = useState("assessments"); // "assessments" | "exams" | "profile"

  // Exam form inside modal
  const [examForm, setExamForm] = useState({ prelims: 0, midterms: 0, semiFinals: 0, finals: 0 });
  const [isSavingExams, setIsSavingExams] = useState(false);

  // Profile form inside modal
  const [profileForm, setProfileForm] = useState({
    name: "",
    studentId: "",
    program: "",
    yearLevel: "",
    section: ""
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Inline situational grading state inside modal
  const [gradingAttemptId, setGradingAttemptId] = useState(null);
  const [sitScoreInput, setSitScoreInput] = useState("90");
  const [sitFeedbackInput, setSitFeedbackInput] = useState("");
  const [isSavingSitGrade, setIsSavingSitGrade] = useState(false);

  // Inline CTF / Practicum audit & review state inside modal
  const [inspectingCtfId, setInspectingCtfId] = useState(null);
  const [ctfScoreInput, setCtfScoreInput] = useState("100");
  const [ctfFeedbackInput, setCtfFeedbackInput] = useState("");
  const [isSavingCtfReview, setIsSavingCtfReview] = useState(false);
  const [confirmResetCtfId, setConfirmResetCtfId] = useState(null);

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState(null); // { uuids: [], label: "" }
  const [isDeleting, setIsDeleting] = useState(false);

  // Add / Enroll Student Modal state
  const [isAddEnrollOpen, setIsAddEnrollOpen] = useState(false);
  const [addEnrollTab, setAddEnrollTab] = useState("create"); // "create" | "enroll"
  const [createForm, setCreateForm] = useState(DEFAULT_CREATE_STUDENT_FORM);
  const [createError, setCreateError] = useState(null); // { message, alreadyExistsEmail? }
  const [createdStudentCreds, setCreatedStudentCreds] = useState(null);
  const [isCreatingStudent, setIsCreatingStudent] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Enroll existing student state
  const [existingSearch, setExistingSearch] = useState("");
  const [existingAccounts, setExistingAccounts] = useState([]);
  const [isSearchingExisting, setIsSearchingExisting] = useState(false);
  const [enrollForm, setEnrollForm] = useState(DEFAULT_ENROLL_FORM);
  const [enrollError, setEnrollError] = useState("");
  const [isEnrollingStudent, setIsEnrollingStudent] = useState(false);

  const flashToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Dynamic section list from real enrolled students
  const availableSections = useMemo(() => {
    const set = new Set();
    cohortRoster.forEach((s) => {
      if (s.section && s.section.trim()) set.add(s.section.trim());
    });
    return Array.from(set).sort();
  }, [cohortRoster]);

  // Preset section choices for Create / Enroll forms
  const sectionChoices = useMemo(() => {
    const set = new Set(["Section Alpha", "Section Bravo", ...availableSections]);
    return Array.from(set).sort();
  }, [availableSections]);

  const loadExistingAccountsList = async (query = "") => {
    setIsSearchingExisting(true);
    try {
      const res = await searchExistingStudentAccounts(query);
      if (res.success) {
        setExistingAccounts(res.accounts || []);
      }
    } finally {
      setIsSearchingExisting(false);
    }
  };

  const openAddEnrollModal = (defaultTab = "create") => {
    setAddEnrollTab(defaultTab);
    setCreateForm(DEFAULT_CREATE_STUDENT_FORM);
    setCreateError(null);
    setCreatedStudentCreds(null);
    setCopiedCreds(false);
    setEnrollForm(DEFAULT_ENROLL_FORM);
    setEnrollError("");
    setExistingSearch("");
    setIsAddEnrollOpen(true);
    loadExistingAccountsList("");
  };

  const handleSelectExistingAccount = (acc) => {
    const currentSec = String(acc.section || "").trim();
    const isKnownSec = sectionChoices.includes(currentSec);
    setEnrollForm({
      userId: acc.id || "",
      email: acc.email || "",
      fullName: acc.full_name || "",
      studentId: acc.student_or_faculty_id || "",
      section: isKnownSec ? currentSec : currentSec ? "__custom__" : "Section Alpha",
      customSection: isKnownSec ? "" : currentSec,
      program: acc.program || "Bachelor of Science in Criminology",
      yearLevel: acc.year_level || "4th Year"
    });
    setEnrollError("");
  };

  const handleCreateNewStudent = async (e) => {
    e.preventDefault();
    setCreateError(null);

    const resolvedSection =
      createForm.section === "__custom__"
        ? createForm.customSection.trim() || "Section Alpha"
        : createForm.section;

    setIsCreatingStudent(true);
    try {
      const res = await createStudentAccount({
        fullName: createForm.fullName,
        email: createForm.email,
        studentId: createForm.studentId,
        section: resolvedSection,
        program: createForm.program,
        yearLevel: createForm.yearLevel,
        password: createForm.password
      });

      if (!res.success) {
        setCreateError({
          message: res.error || "Could not create student account.",
          alreadyExistsEmail: res.code === "ALREADY_EXISTS" ? createForm.email.trim() : null
        });
        return;
      }

      setCreatedStudentCreds({
        fullName: res.profile?.full_name || createForm.fullName.trim(),
        email: res.profile?.email || createForm.email.trim().toLowerCase(),
        studentId: res.profile?.student_or_faculty_id || createForm.studentId,
        section: res.profile?.section || resolvedSection,
        password: res.passwordUsed || createForm.password || "user123",
        emailConfirmed: Boolean(res.emailConfirmed)
      });
      setCreateForm(DEFAULT_CREATE_STUDENT_FORM);
      if (onRefreshRoster) await onRefreshRoster();
      flashToast(
        "success",
        `Created & enrolled ${res.profile?.full_name || "student"} in ${resolvedSection}.`
      );
    } finally {
      setIsCreatingStudent(false);
    }
  };

  const handleEnrollExistingSubmit = async (e) => {
    e.preventDefault();
    setEnrollError("");

    const resolvedSection =
      enrollForm.section === "__custom__"
        ? enrollForm.customSection.trim() || "Section Alpha"
        : enrollForm.section;

    if (!enrollForm.userId && !enrollForm.email.trim()) {
      setEnrollError("Select a student from the list or enter their institutional email.");
      return;
    }

    setIsEnrollingStudent(true);
    try {
      const res = await enrollExistingStudent({
        userId: enrollForm.userId,
        email: enrollForm.email,
        fullName: enrollForm.fullName,
        studentId: enrollForm.studentId,
        section: resolvedSection,
        program: enrollForm.program,
        yearLevel: enrollForm.yearLevel
      });

      if (!res.success) {
        setEnrollError(res.error || "Failed to enroll existing student.");
        return;
      }

      setIsAddEnrollOpen(false);
      if (onRefreshRoster) await onRefreshRoster();
      flashToast(
        "success",
        `Enrolled ${res.profile?.full_name || enrollForm.email} into ${resolvedSection}.`
      );
    } finally {
      setIsEnrollingStudent(false);
    }
  };

  const handleCopyStudentCreds = async () => {
    if (!createdStudentCreds) return;
    try {
      await navigator.clipboard.writeText(
        `Urios CyberLearn Student Login\nName: ${createdStudentCreds.fullName}\nStudent ID: ${createdStudentCreds.studentId}\nEmail: ${createdStudentCreds.email}\nPassword: ${createdStudentCreds.password}\nSection: ${createdStudentCreds.section}`
      );
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 1800);
    } catch {
      flashToast("error", "Could not copy credentials.");
    }
  };

  // Enrich each student with computed final grade & standing
  const enrichedRoster = useMemo(() => {
    return cohortRoster.map((student) => {
      const sum = Math.min(100, Math.max(0, Number(student.sum || 0) + Number(gradeCurveOffset || 0)));
      const cw = Math.min(100, Math.max(0, Number(student.cw || 0) + Number(gradeCurveOffset || 0)));
      const finalGrade = Number((sum * 0.6 + cw * 0.4).toFixed(2));
      const hasAnyScore =
        student.assessmentsSubmitted > 0 ||
        Number(student.sum || 0) > 0 ||
        Number(student.cw || 0) > 0;
      const standing = !hasAnyScore
        ? "No Grades Yet"
        : finalGrade >= 75
        ? "Passing"
        : "Needs Attention";
      return {
        ...student,
        computedSum: sum,
        computedCw: cw,
        computedFinal: finalGrade,
        computedGpa: hasAnyScore ? computeGpa(finalGrade) : "—",
        hasAnyScore,
        standing
      };
    });
  }, [cohortRoster, gradeCurveOffset]);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRoster.filter((s) => {
      const matchesSearch =
        !q ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.id || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q);
      const matchesSection = sectionFilter === "All" || s.section === sectionFilter;
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "pending"
          ? (s.pendingReview || 0) > 0
          : statusFilter === "passing"
          ? s.hasAnyScore && s.computedFinal >= 75
          : statusFilter === "at-risk"
          ? s.hasAnyScore && s.computedFinal < 75
          : true;
      return matchesSearch && matchesSection && matchesStatus;
    });
  }, [enrichedRoster, searchQuery, sectionFilter, statusFilter]);

  // KPI metrics
  const kpis = useMemo(() => {
    const totalStudents = enrichedRoster.length;
    const totalSubmissions = enrichedRoster.reduce(
      (sum, s) => sum + Number(s.assessmentsSubmitted || 0),
      0
    );
    const totalPending = enrichedRoster.reduce(
      (sum, s) => sum + Number(s.pendingReview || 0),
      0
    );
    const studentsWithCw = enrichedRoster.filter((s) => Number(s.computedCw || 0) > 0);
    const avgCw =
      studentsWithCw.length > 0
        ? Math.round(
            studentsWithCw.reduce((sum, s) => sum + s.computedCw, 0) / studentsWithCw.length
          )
        : 0;
    return { totalStudents, totalSubmissions, totalPending, avgCw };
  }, [enrichedRoster]);

  const activeStudent = useMemo(
    () => enrichedRoster.find((s) => s.uuid === selectedStudentUuid) || null,
    [enrichedRoster, selectedStudentUuid]
  );

  const openStudentModal = (student, defaultTab = "assessments") => {
    setSelectedStudentUuid(student.uuid);
    setModalTab(defaultTab);
    setExamForm({
      prelims: Number(student.grades?.prelims || 0),
      midterms: Number(student.grades?.midterms || 0),
      semiFinals: Number(student.grades?.semiFinals || 0),
      finals: Number(student.grades?.finals || 0)
    });
    setProfileForm({
      name: student.name || "",
      studentId: student.id || "",
      program: student.program || "BS Criminology",
      yearLevel: student.yearLevel || "4th Year",
      section: student.section || "Unassigned"
    });
    setGradingAttemptId(null);
    setInspectingCtfId(null);
    setConfirmResetCtfId(null);
  };

  const handleRefresh = async () => {
    if (!onRefreshRoster) return;
    setIsRefreshing(true);
    try {
      await onRefreshRoster();
      flashToast("success", "Synced latest student profiles and assessment scores.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredRoster.length === 0) {
      flashToast("error", "No students to export with the current filter.");
      return;
    }

    const headers = [
      "Student ID",
      "Full Name",
      "Email",
      "Program",
      "Year Level",
      "Section",
      "Assessments Submitted",
      "Pending Review",
      "Prelim Exam",
      "Midterm Exam",
      "Semi-Final Exam",
      "Final Exam",
      "Summative (60%)",
      "Classwork (40%)",
      "Computed Final (%)",
      "FSUU GPA",
      "Standing",
      "CTF Cases Solved",
      "CTF / Practicum Score (%)",
      "CTF Total XP"
    ];

    const rows = filteredRoster.map((s) => [
      s.id,
      s.name,
      s.email || "",
      s.program || "BS Criminology",
      s.yearLevel || "4th Year",
      s.section || "Unassigned",
      s.assessmentsSubmitted || 0,
      s.pendingReview || 0,
      s.grades?.prelims ?? 0,
      s.grades?.midterms ?? 0,
      s.grades?.semiFinals ?? 0,
      s.grades?.finals ?? 0,
      s.computedSum.toFixed(2),
      s.computedCw.toFixed(2),
      s.computedFinal.toFixed(2),
      s.computedGpa,
      s.standing,
      `${s.ctfSolvedCount || 0}/${s.ctfTotalCases || 0}`,
      s.ctfScore !== null && s.ctfScore !== undefined ? `${s.ctfScore}%` : "—",
      s.ctfXp || 0
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `CDI409_Student_Grades_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    flashToast("success", `Exported ${filteredRoster.length} student grade records to CSV.`);
  };

  const handleSaveExams = async (e) => {
    e.preventDefault();
    if (!activeStudent) return;
    setIsSavingExams(true);
    try {
      const res = await saveStudentExamGrades(
        activeStudent.uuid,
        examForm,
        activeStudent.grades?.id || null
      );
      if (!res.success) {
        flashToast("error", res.error || "Could not save exam grades.");
        return;
      }
      if (onRefreshRoster) await onRefreshRoster();
      flashToast("success", `Saved exam grades for ${activeStudent.name}.`);
    } finally {
      setIsSavingExams(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!activeStudent) return;
    setIsSavingProfile(true);
    try {
      const res = await updateStudentProfile(activeStudent.uuid, profileForm);
      if (!res.success) {
        flashToast("error", res.error || "Could not update student profile.");
        return;
      }
      if (onRefreshRoster) await onRefreshRoster();
      flashToast("success", `Updated profile for ${profileForm.name || activeStudent.name}.`);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleGradeSituational = async (attempt) => {
    if (!activeStudent) return;
    setIsSavingSitGrade(true);
    try {
      const numeric = Math.max(0, Math.min(100, Number(sitScoreInput || 0)));
      await saveFacultyReview({
        studentId: attempt.studentId || activeStudent.uuid,
        lessonKey: attempt.lessonKey,
        activityType: attempt.activityType,
        facultyScore: numeric,
        facultyFeedback: sitFeedbackInput,
        reviewedBy: facultyName
      });
      setGradingAttemptId(null);
      if (onRefreshRoster) await onRefreshRoster();
      flashToast("success", `Saved ${numeric}% grade for ${activeStudent.name}.`);
    } finally {
      setIsSavingSitGrade(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || confirmDelete.uuids.length === 0) return;
    setIsDeleting(true);
    try {
      const res = await deleteStudentProfiles(confirmDelete.uuids);
      if (!res.success) {
        flashToast("error", res.error || "Failed to delete student profile.");
        return;
      }
      if (selectedStudentUuid && confirmDelete.uuids.includes(selectedStudentUuid)) {
        setSelectedStudentUuid(null);
      }
      setSelectedUuids((prev) => prev.filter((id) => !confirmDelete.uuids.includes(id)));
      setConfirmDelete(null);
      if (onRefreshRoster) await onRefreshRoster();
      flashToast("success", `Removed ${confirmDelete.label} from the roster.`);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedUuids(filteredRoster.map((s) => s.uuid));
    } else {
      setSelectedUuids([]);
    }
  };

  const toggleRowSelect = (uuid) => {
    setSelectedUuids((prev) =>
      prev.includes(uuid) ? prev.filter((id) => id !== uuid) : [...prev, uuid]
    );
  };

  // Live preview inside Edit Exam Grades tab
  const examPreviewSum = Number(
    (
      ((Number(examForm.prelims || 0) + Number(examForm.midterms || 0)) / 2 +
        (Number(examForm.semiFinals || 0) + Number(examForm.finals || 0)) / 2) /
      2
    ).toFixed(2)
  );
  const examPreviewFinal = activeStudent
    ? Number((examPreviewSum * 0.6 + activeStudent.computedCw * 0.4).toFixed(2))
    : 0;

  return (
    <div className="space-y-5">
      {/* Live Practicum Notice */}
      {liveSubmissionNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-semibold">{liveSubmissionNotice}</span>
          </div>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Action Feedback Toast */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header & Top Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#002D62] tracking-tight font-serif">
            User Management &amp; Grading
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track enrolled students, review dynamic quiz &amp; activity scores, and record summative exam grades.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={handleRefresh}
            className="h-8.5 px-3.5 text-xs font-semibold text-[#002D62] border-slate-200 bg-white hover:bg-slate-50 rounded-full gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-8.5 px-3.5 text-xs font-semibold text-[#002D62] border-slate-200 bg-white hover:bg-slate-50 rounded-full gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Export CSV</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => openAddEnrollModal("create")}
            className="h-8.5 px-4 text-xs font-semibold bg-[#002D62] hover:bg-[#001F44] text-white rounded-full gap-1.5 cursor-pointer shadow-2xs"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Add / Enroll Student</span>
          </Button>
        </div>
      </div>

      {/* 4 Live KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Enrolled Students</span>
            <Users className="h-4 w-4 text-[#002D62]" />
          </div>
          <div className="text-xl font-bold text-[#002D62] font-mono">{kpis.totalStudents}</div>
          <div className="text-[11px] text-slate-400">
            {availableSections.length} {availableSections.length === 1 ? "section" : "sections"}
          </div>
        </Card>

        <Card className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Avg Classwork (40%)</span>
            <BarChart2 className="h-4 w-4 text-[#002D62]" />
          </div>
          <div className="text-xl font-bold text-[#002D62] font-mono">{kpis.avgCw}%</div>
          <div className="text-[11px] text-slate-400">From graded assessments</div>
        </Card>

        <Card className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Assessment Submissions</span>
            <ClipboardCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-[#002D62] font-mono">{kpis.totalSubmissions}</div>
          <div className="text-[11px] text-slate-400">Synced live across students</div>
        </Card>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === "pending" ? "all" : "pending"))}
          className={`text-left p-4 bg-white border rounded-2xl shadow-xs space-y-1 transition-colors cursor-pointer ${
            statusFilter === "pending"
              ? "border-amber-400 ring-1 ring-amber-300"
              : "border-slate-200/80 hover:border-[#002D62]/40"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-amber-700 font-mono">{kpis.totalPending}</div>
          <div className="text-[11px] text-slate-400">
            {kpis.totalPending > 0 ? "Click to filter pending" : "All situational graded"}
          </div>
        </button>
      </div>

      {/* Filters + Bulk Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-2xl sm:rounded-full border border-slate-200/90 shadow-xs w-fit">
          {[
            { id: "all", label: `All (${enrichedRoster.length})` },
            { id: "pending", label: `Pending (${enrichedRoster.filter((s) => s.pendingReview > 0).length})` },
            { id: "passing", label: `Passing (${enrichedRoster.filter((s) => s.hasAnyScore && s.computedFinal >= 75).length})` },
            { id: "at-risk", label: `Below 75% (${enrichedRoster.filter((s) => s.hasAnyScore && s.computedFinal < 75).length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#002D62] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedUuids.length > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() =>
                setConfirmDelete({
                  uuids: selectedUuids,
                  label: `${selectedUuids.length} selected student${selectedUuids.length === 1 ? "" : "s"}`
                })
              }
              className="h-8.5 px-3.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-full gap-1.5 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete ({selectedUuids.length})</span>
            </Button>
          )}

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="h-8.5 px-3 rounded-full border border-slate-200 bg-white text-xs text-[#002D62] font-semibold focus:outline-none cursor-pointer"
          >
            <option value="All">All Sections</option>
            {availableSections.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-56">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, or email..."
              className="w-full h-8.5 pl-8.5 pr-3 rounded-full bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#002D62]"
            />
          </div>
        </div>
      </div>

      {/* Main Dynamic Student Roster & Live Grading Table */}
      <Card className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        {isLoadingRoster ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading student roster...</div>
        ) : filteredRoster.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="h-8 w-8 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-[#002D62]">No matching students found</div>
            <p className="text-xs text-slate-500">
              Enrolled students will appear here automatically after registering an account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#F4F7FB] border-b border-slate-200/80 text-[11px] font-bold text-slate-700">
                  <th className="py-3.5 pl-4 pr-2 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        filteredRoster.length > 0 &&
                        filteredRoster.every((s) => selectedUuids.includes(s.uuid))
                      }
                      onChange={(e) => toggleSelectAll(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-[#002D62] cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3">Student</th>
                  <th className="py-3.5 px-3">Section &amp; Year</th>
                  <th className="py-3.5 px-3 text-center">Assessments</th>
                  <th className="py-3.5 px-3 text-center">CTF / Practicum</th>
                  <th className="py-3.5 px-3 text-center">Classwork (40%)</th>
                  <th className="py-3.5 px-3 text-center">Exams (60%)</th>
                  <th className="py-3.5 px-3 text-center">Final Grade</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRoster.map((student) => {
                  const isChecked = selectedUuids.includes(student.uuid);
                  return (
                    <tr
                      key={student.uuid}
                      onClick={() => openStudentModal(student, "assessments")}
                      className={`transition-colors cursor-pointer group ${
                        isChecked ? "bg-[#002D62]/[0.04]" : "hover:bg-[#F8FAFD]"
                      }`}
                    >
                      <td
                        className="py-3.5 pl-4 pr-2 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRowSelect(student.uuid)}
                          className="h-3.5 w-3.5 rounded border-slate-300 accent-[#002D62] cursor-pointer"
                        />
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-8 w-8 rounded-full bg-[#002D62]/10 text-[#002D62] font-bold text-xs flex items-center justify-center shrink-0">
                            {(student.name || "S").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-[#002D62] truncate">
                              {student.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              <span className="font-mono">{student.id}</span>
                              {student.email && <span> · {student.email}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{student.section}</div>
                        <div className="text-[11px] text-slate-400">
                          {student.yearLevel} · {student.program}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="font-semibold text-slate-800">
                          {student.assessmentsSubmitted || 0} done
                        </div>
                        {student.pendingReview > 0 ? (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            {student.pendingReview} to grade
                          </span>
                        ) : (
                          <div className="text-[10.5px] text-slate-400">
                            {student.assessmentsGraded || 0} graded
                          </div>
                        )}
                      </td>

                      <td
                        className="py-3.5 px-3 text-center whitespace-nowrap"
                        onClick={(e) => {
                          e.stopPropagation();
                          openStudentModal(student, "ctf");
                        }}
                      >
                        {(student.ctfSolvedCount || 0) > 0 || (student.ctfSubmissions || []).length > 0 ? (
                          <div className="inline-flex flex-col items-center">
                            <span className="font-mono font-bold text-[#002D62]">
                              {student.ctfScore !== null && student.ctfScore !== undefined
                                ? `${student.ctfScore}%`
                                : "In Progress"}
                            </span>
                            <span className="text-[10px] font-mono text-[#9A742E] font-semibold">
                              {student.ctfSolvedCount || 0}/{student.ctfTotalCases || 0} solved · +{student.ctfXp || 0} XP
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-center font-mono font-bold text-[#002D62] whitespace-nowrap">
                        {student.computedCw.toFixed(1)}%
                      </td>

                      <td className="py-3.5 px-3 text-center font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {student.computedSum.toFixed(1)}%
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {student.hasAnyScore ? (
                          <div className="inline-flex flex-col items-center">
                            <span
                              className={`font-mono font-bold ${
                                student.computedFinal >= 75 ? "text-emerald-700" : "text-rose-600"
                              }`}
                            >
                              {student.computedFinal.toFixed(1)}%
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              GPA {student.computedGpa}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">—</span>
                        )}
                      </td>

                      <td
                        className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openStudentModal(student, "assessments")}
                            className="px-3 py-1 rounded-full bg-[#002D62]/10 hover:bg-[#002D62] text-[#002D62] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View / Grade</span>
                          </button>

                          {onResetPassword && (
                            <button
                              type="button"
                              title="Send password reset email"
                              onClick={() => onResetPassword(student.email)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Key className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            title="Delete student from roster"
                            onClick={() =>
                              setConfirmDelete({
                                uuids: [student.uuid],
                                label: student.name
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 bg-[#FAFBFD] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-700">{filteredRoster.length}</strong> of{" "}
            <strong className="text-slate-700">{enrichedRoster.length}</strong> enrolled students
          </span>
          {onOpenAssessmentsTab && (
            <button
              type="button"
              onClick={onOpenAssessmentsTab}
              className="text-[#002D62] font-semibold hover:underline cursor-pointer"
            >
              Manage Lessons &amp; Assessments &rarr;
            </button>
          )}
        </div>
      </Card>

      {/* =====================================================================
          STUDENT DETAIL, ASSESSMENT BREAKDOWN & INLINE GRADING MODAL
         ===================================================================== */}
      {activeStudent && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedStudentUuid(null)}
        >
          <Card
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Navy Header */}
            <div className="bg-[#002D62] text-white p-5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-full bg-white/15 flex items-center justify-center text-base font-bold shrink-0">
                  {(activeStudent.name || "S").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold font-serif truncate">{activeStudent.name}</div>
                  <div className="text-xs text-slate-200 truncate">
                    <span className="font-mono">{activeStudent.id}</span> · {activeStudent.section} ·{" "}
                    {activeStudent.yearLevel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentUuid(null)}
                className="p-1.5 rounded-full text-white/75 hover:text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Pill Sub-Tabs */}
            <div className="px-5 pt-4 pb-3 border-b border-slate-100 bg-[#FAFBFD] shrink-0">
              <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-2xl sm:rounded-full border border-slate-200">
                {[
                  { id: "assessments", label: `Assessments (${activeStudent.assessmentsSubmitted || 0})` },
                  { id: "ctf", label: `CTF / Practicum (${activeStudent.ctfSolvedCount || 0})` },
                  { id: "exams", label: "Edit Exam Grades" },
                  { id: "profile", label: "Edit Profile" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setModalTab(tab.id);
                      setInspectingCtfId(null);
                      setConfirmResetCtfId(null);
                    }}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      modalTab === tab.id
                        ? "bg-[#002D62] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Modal Content */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* TAB 1: LIVE ASSESSMENTS & STANDING */}
              {modalTab === "assessments" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10.5px] font-semibold text-slate-500 uppercase">
                        Final Standing
                      </div>
                      <div className="text-xl font-bold text-[#002D62] font-mono mt-0.5">
                        {activeStudent.hasAnyScore ? `${activeStudent.computedFinal.toFixed(1)}%` : "—"}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        GPA {activeStudent.computedGpa}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10.5px] font-semibold text-slate-500 uppercase">
                        Classwork (40%)
                      </div>
                      <div className="text-xl font-bold text-[#002D62] font-mono mt-0.5">
                        {activeStudent.computedCw.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {activeStudent.assessmentsGraded || 0} graded
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10.5px] font-semibold text-slate-500 uppercase">
                        Status
                      </div>
                      <div
                        className={`text-base font-bold mt-1 ${
                          activeStudent.standing === "Passing"
                            ? "text-emerald-700"
                            : activeStudent.standing === "Needs Attention"
                            ? "text-rose-600"
                            : "text-slate-500"
                        }`}
                      >
                        {activeStudent.standing}
                      </div>
                    </div>
                  </div>

                  {/* Progress Bars */}
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 font-medium">Summative Exams (60%)</span>
                        <span className="font-mono font-bold text-[#002D62]">
                          {activeStudent.computedSum.toFixed(1)}%
                        </span>
                      </div>
                      <Progress
                        value={activeStudent.computedSum}
                        className="h-1.5 bg-slate-100 [&>div]:bg-[#002D62]"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 font-medium">
                          Formative Classwork &amp; Quizzes (40%)
                        </span>
                        <span className="font-mono font-bold text-[#002D62]">
                          {activeStudent.computedCw.toFixed(1)}%
                        </span>
                      </div>
                      <Progress
                        value={activeStudent.computedCw}
                        className="h-1.5 bg-slate-100 [&>div]:bg-[#C5A059]"
                      />
                    </div>
                  </div>

                  {/* Per-Quiz / Assessment Breakdown */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-[#002D62]">
                      Submitted Lesson Assessments
                    </div>

                    {!activeStudent.assessmentAttempts ||
                    activeStudent.assessmentAttempts.length === 0 ? (
                      <div className="p-6 text-center rounded-xl bg-[#FAFBFD] border border-dashed border-slate-200 text-xs text-slate-500">
                        This student has not submitted any lesson quizzes or activities yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {activeStudent.assessmentAttempts.map((att) => {
                          const isSit = att.activityType === "situational";
                          const typeMeta = ACTIVITY_TYPES.find((t) => t.id === att.activityType);
                          const cfg = getLessonAssessment(
                            att.lessonKey,
                            att.lessonKey,
                            att.lessonTitle
                          );
                          const wasLate = isAttemptLate(att, cfg);
                          const isGradingThis = gradingAttemptId === att.id;

                          return (
                            <div
                              key={att.id}
                              className="p-3.5 rounded-xl bg-[#FAFBFD] border border-slate-200/80 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  {isSit ? (
                                    <FileEdit className="h-4 w-4 text-[#002D62] shrink-0 mt-0.5" />
                                  ) : (
                                    <HelpCircle className="h-4 w-4 text-[#002D62] shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 truncate">
                                      {att.lessonTitle}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                      <span>{typeMeta?.label || att.activityType}</span>
                                      <span>· {formatDateCompact(att.submittedAt)}</span>
                                      {wasLate && (
                                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-bold">
                                          Late
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {isSit ? (
                                    att.status === "graded" && att.facultyScore !== null ? (
                                      <span className="font-mono font-bold text-xs text-emerald-700">
                                        {att.facultyScore}%
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold">
                                        Pending
                                      </span>
                                    )
                                  ) : (
                                    <span className="font-mono font-bold text-xs text-[#002D62]">
                                      {att.score}/{att.maxScore} ({att.percentage}%)
                                    </span>
                                  )}

                                  {isSit && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isGradingThis) {
                                          setGradingAttemptId(null);
                                        } else {
                                          setGradingAttemptId(att.id);
                                          setSitScoreInput(String(att.facultyScore ?? 90));
                                          setSitFeedbackInput(att.facultyFeedback || "");
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-full bg-[#002D62] text-white text-[10.5px] font-semibold cursor-pointer"
                                    >
                                      {isGradingThis ? "Close" : att.status === "graded" ? "Re-grade" : "Grade"}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Inline Situational Grading Drawer */}
                              {isSit && isGradingThis && (
                                <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
                                  <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                                    {Object.values(att.answers || {}).filter(Boolean).join("\n\n") ||
                                      "(No text provided)"}
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={sitScoreInput}
                                      onChange={(e) => setSitScoreInput(e.target.value)}
                                      placeholder="Score (0-100)"
                                      className="px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 bg-white"
                                    />
                                    <input
                                      type="text"
                                      value={sitFeedbackInput}
                                      onChange={(e) => setSitFeedbackInput(e.target.value)}
                                      placeholder="Optional instructor feedback..."
                                      className="sm:col-span-3 px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                                    />
                                  </div>
                                  <div className="flex justify-end">
                                    <Button
                                      type="button"
                                      size="sm"
                                      disabled={isSavingSitGrade}
                                      onClick={() => handleGradeSituational(att)}
                                      className="h-8 px-4 text-xs bg-[#002D62] hover:bg-[#001F44] text-white rounded-full gap-1 cursor-pointer"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      <span>{isSavingSitGrade ? "Saving..." : "Save Grade"}</span>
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
                </div>
              )}

              {/* TAB 1B: SEPARATE CTF / PRACTICUM CASE MISSIONS SCORE */}
              {modalTab === "ctf" && (
                <div className="space-y-4">
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F7FB] border border-slate-200/80 text-[11.5px] text-slate-700 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#C5A059] shrink-0" />
                    <span>
                      <strong className="text-[#002D62]">Tracked Separately:</strong> Case Mission &amp;
                      CTF scores are recorded as a standalone Practicum score and do not change this
                      student&apos;s 40% Lesson Classwork average.
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Cases Solved
                      </div>
                      <div className="text-lg font-bold text-[#002D62] font-mono mt-0.5">
                        {activeStudent.ctfSolvedCount || 0} / {activeStudent.ctfTotalCases || 0}
                      </div>
                      <div className="text-[10.5px] text-slate-500 font-mono">
                        {activeStudent.ctfCompletionPct || 0}% complete
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        CTF / Practicum Score
                      </div>
                      <div className="text-lg font-bold text-emerald-700 font-mono mt-0.5">
                        {activeStudent.ctfScore !== null && activeStudent.ctfScore !== undefined
                          ? `${activeStudent.ctfScore}%`
                          : "—"}
                      </div>
                      <div className="text-[10.5px] text-slate-500">Separate practicum mean</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200/70 text-center">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Total CTF XP
                      </div>
                      <div className="text-lg font-bold text-[#9A742E] font-mono mt-0.5">
                        +{activeStudent.ctfXp || 0} XP
                      </div>
                      <div className="text-[10.5px] text-slate-500">Terminal badges &amp; flags</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#002D62]">
                      Case Mission Submissions &amp; Command Audit
                    </div>

                    {!activeStudent.ctfSubmissions || activeStudent.ctfSubmissions.length === 0 ? (
                      <div className="p-6 text-center rounded-xl bg-[#FAFBFD] border border-dashed border-slate-200 text-xs text-slate-500">
                        This student has not attempted or solved any Case Missions yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {activeStudent.ctfSubmissions.map((sub) => {
                          const isInspecting = inspectingCtfId === sub.id;
                          const cmdCount = sub.commandsUsed?.length || 0;
                          return (
                            <div
                              key={sub.id}
                              className="p-3.5 rounded-xl bg-[#FAFBFD] border border-slate-200/80 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#002D62] text-[#DFCA95]">
                                      {sub.caseCode || "CASE"}
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 truncate">
                                      {sub.caseTitle}
                                    </span>
                                    {sub.status === "solved" ? (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                        Solved
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                        In Progress
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {formatDateCompact(sub.solvedAt || sub.updatedAt)} ·{" "}
                                    {sub.attemptsCount} attempt{sub.attemptsCount === 1 ? "" : "s"} ·{" "}
                                    {cmdCount} terminal cmd{cmdCount === 1 ? "" : "s"}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono font-bold text-xs text-[#002D62]">
                                    {sub.status === "solved" || sub.facultyScore !== null
                                      ? `${sub.effectiveScore}%`
                                      : "—"}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isInspecting) {
                                        setInspectingCtfId(null);
                                      } else {
                                        setInspectingCtfId(sub.id);
                                        setCtfScoreInput(String(sub.facultyScore ?? sub.score ?? 100));
                                        setCtfFeedbackInput(sub.facultyFeedback || "");
                                        setConfirmResetCtfId(null);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-full bg-[#002D62] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Terminal className="h-3 w-3" />
                                    <span>{isInspecting ? "Close" : "Audit / Score"}</span>
                                  </button>
                                </div>
                              </div>

                              {isInspecting && (
                                <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
                                  <div className="rounded-lg bg-[#0B1220] text-slate-200 p-2.5 font-mono text-[11px] max-h-36 overflow-y-auto space-y-1">
                                    {cmdCount === 0 ? (
                                      <div className="text-slate-400 italic">
                                        (No terminal commands logged before flag submission.)
                                      </div>
                                    ) : (
                                      sub.commandsUsed.map((cmd, idx) => (
                                        <div key={idx} className="flex gap-2">
                                          <span className="text-slate-500 select-none w-4 text-right shrink-0">
                                            {idx + 1}
                                          </span>
                                          <span className="text-emerald-400 shrink-0">$</span>
                                          <span className="break-all">{cmd}</span>
                                        </div>
                                      ))
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={ctfScoreInput}
                                      onChange={(e) => setCtfScoreInput(e.target.value)}
                                      placeholder="CTF Score (0-100)"
                                      className="px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 bg-white"
                                    />
                                    <input
                                      type="text"
                                      value={ctfFeedbackInput}
                                      onChange={(e) => setCtfFeedbackInput(e.target.value)}
                                      placeholder="Optional practicum feedback for student..."
                                      className="sm:col-span-3 px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                                    />
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    {confirmResetCtfId === sub.id ? (
                                      <div className="flex items-center gap-1.5 text-[11px]">
                                        <span className="text-rose-700 font-semibold">Reset case?</span>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const res = await resetStudentCaseSubmission({
                                              studentId: sub.studentId,
                                              caseId: sub.caseId
                                            });
                                            if (res.success) {
                                              setConfirmResetCtfId(null);
                                              setInspectingCtfId(null);
                                              if (onRefreshRoster) await onRefreshRoster();
                                              flashToast("success", `Reset ${sub.caseCode || sub.caseTitle} for ${activeStudent.name}.`);
                                            }
                                          }}
                                          className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmResetCtfId(null)}
                                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmResetCtfId(sub.id)}
                                        className="text-[11px] text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <RotateCcw className="h-3 w-3" />
                                        <span>Reset for Retake</span>
                                      </button>
                                    )}

                                    <Button
                                      type="button"
                                      size="sm"
                                      disabled={isSavingCtfReview}
                                      onClick={async () => {
                                        setIsSavingCtfReview(true);
                                        try {
                                          const res = await saveFacultyCaseReview({
                                            studentId: sub.studentId,
                                            caseId: sub.caseId,
                                            facultyScore: Number(ctfScoreInput),
                                            facultyFeedback: ctfFeedbackInput,
                                            reviewedBy: facultyName
                                          });
                                          if (!res.success) {
                                            flashToast("error", res.error || "Could not save CTF score.");
                                            return;
                                          }
                                          setInspectingCtfId(null);
                                          if (onRefreshRoster) await onRefreshRoster();
                                          flashToast(
                                            "success",
                                            `Saved CTF score (${Number(ctfScoreInput)}%) for ${activeStudent.name}.`
                                          );
                                        } finally {
                                          setIsSavingCtfReview(false);
                                        }
                                      }}
                                      className="h-8 px-4 text-xs bg-[#002D62] hover:bg-[#001F44] text-white rounded-full gap-1 cursor-pointer"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      <span>{isSavingCtfReview ? "Saving..." : "Save CTF Score"}</span>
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
                </div>
              )}

              {/* TAB 2: EDIT SUMMATIVE EXAM GRADES */}
              {modalTab === "exams" && (
                <form onSubmit={handleSaveExams} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3.5">
                    {[
                      { key: "prelims", label: "Prelim Exam (0–100)" },
                      { key: "midterms", label: "Midterm Exam (0–100)" },
                      { key: "semiFinals", label: "Semi-Final Exam (0–100)" },
                      { key: "finals", label: "Final Exam (0–100)" }
                    ].map((field) => (
                      <div key={field.key} className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={examForm[field.key]}
                          onChange={(e) =>
                            setExamForm((prev) => ({
                              ...prev,
                              [field.key]: Number(e.target.value)
                            }))
                          }
                          className="w-full px-3 py-2 text-sm font-mono font-semibold rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Live Grade Formula Preview */}
                  <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5 text-slate-600">
                      <div>
                        Summative (60%):{" "}
                        <strong className="text-[#002D62] font-mono">{examPreviewSum}%</strong>
                      </div>
                      <div>
                        Live Classwork (40%):{" "}
                        <strong className="text-[#002D62] font-mono">
                          {activeStudent.computedCw.toFixed(1)}%
                        </strong>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10.5px] uppercase text-slate-500 font-semibold flex items-center justify-end gap-1">
                        <Award className="h-3.5 w-3.5 text-[#002D62]" /> Projected Final
                      </div>
                      <div className="text-lg font-bold text-[#002D62] font-mono">
                        {examPreviewFinal.toFixed(2)}%{" "}
                        <span className="text-xs font-semibold text-emerald-700">
                          (GPA {computeGpa(examPreviewFinal)})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button
                      type="submit"
                      disabled={isSavingExams}
                      className="h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white rounded-full gap-1.5 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isSavingExams ? "Saving..." : "Save Exam Grades"}</span>
                    </Button>
                  </div>
                </form>
              )}

              {/* TAB 3: EDIT STUDENT PROFILE */}
              {modalTab === "profile" && (
                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Full Name</label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Student ID</label>
                      <input
                        type="text"
                        value={profileForm.studentId}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, studentId: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Program</label>
                      <input
                        type="text"
                        value={profileForm.program}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, program: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Year Level</label>
                      <input
                        type="text"
                        value={profileForm.yearLevel}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, yearLevel: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Section</label>
                      <input
                        type="text"
                        value={profileForm.section}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, section: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button
                      type="submit"
                      disabled={isSavingProfile}
                      className="h-9 px-5 text-xs font-bold bg-[#002D62] hover:bg-[#001F44] text-white rounded-full gap-1.5 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isSavingProfile ? "Saving..." : "Save Profile"}</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* ADD NEW STUDENT / ENROLL EXISTING ACCOUNT MODAL */}
      {isAddEnrollOpen && (
        <div
          className="fixed inset-0 z-[105] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !isCreatingStudent && !isEnrollingStudent && setIsAddEnrollOpen(false)}
        >
          <Card
            className="w-full max-w-xl max-h-[90vh] overflow-hidden bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#002D62] text-white px-6 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#C5A059]/20 border border-[#C5A059]/40 flex items-center justify-center shrink-0">
                  <GraduationCap className="h-5 w-5 text-[#C5A059]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold font-serif truncate">
                    Add or Enroll Student
                  </h3>
                  <p className="text-[11px] text-slate-200 truncate">
                    Create a new student account or enroll an existing student into CDI 409
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEnrollOpen(false)}
                className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="px-6 pt-4 pb-3 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setAddEnrollTab("create");
                    setCreateError(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    addEnrollTab === "create"
                      ? "bg-[#002D62] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#002D62]"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Create New Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddEnrollTab("enroll");
                    setEnrollError("");
                    loadExistingAccountsList(existingSearch);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    addEnrollTab === "enroll"
                      ? "bg-[#002D62] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#002D62]"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Enroll Existing Account</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {addEnrollTab === "create" ? (
                createdStudentCreds ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-xs">
                      <div className="flex items-center gap-2 font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>Student Account Created &amp; Enrolled!</span>
                      </div>
                      <div className="bg-white rounded-lg border border-emerald-100 p-3 space-y-1.5 font-mono text-[11px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Full Name:</span>
                          <span className="font-bold text-[#002D62]">{createdStudentCreds.fullName}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Student ID:</span>
                          <span className="font-bold text-[#002D62]">{createdStudentCreds.studentId}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Email:</span>
                          <span className="font-bold text-[#002D62]">{createdStudentCreds.email}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Password:</span>
                          <span className="font-bold text-[#002D62]">{createdStudentCreds.password}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Section:</span>
                          <span className="font-bold text-[#002D62]">{createdStudentCreds.section}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Email Status:</span>
                          <span className={createdStudentCreds.emailConfirmed ? "text-emerald-700 font-bold" : "text-amber-700 font-bold"}>
                            {createdStudentCreds.emailConfirmed ? "Auto-Confirmed (Ready to Sign In)" : "Verification Sent"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyStudentCreds}
                        className="h-8.5 px-3.5 text-xs rounded-full border-slate-200 cursor-pointer gap-1.5"
                      >
                        {copiedCreds ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy Login Details
                          </>
                        )}
                      </Button>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setCreatedStudentCreds(null)}
                          className="h-8.5 px-3.5 text-xs rounded-full border-slate-200 cursor-pointer"
                        >
                          Add Another
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setIsAddEnrollOpen(false)}
                          className="h-8.5 px-4 text-xs bg-[#002D62] hover:bg-[#001F44] text-white rounded-full cursor-pointer"
                        >
                          Done
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleCreateNewStudent} className="space-y-3.5">
                    {createError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                          <span>{createError.message}</span>
                        </div>
                        {createError.alreadyExistsEmail && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const email = createError.alreadyExistsEmail;
                              setCreateError(null);
                              setAddEnrollTab("enroll");
                              setExistingSearch(email);
                              setEnrollForm((prev) => ({ ...prev, email, userId: "" }));
                              loadExistingAccountsList(email);
                            }}
                            className="h-7 px-3 text-[11px] border-rose-300 text-rose-800 hover:bg-rose-100 rounded-full cursor-pointer"
                          >
                            Switch to Enroll Existing Account &rarr;
                          </Button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Juan Dela Cruz"
                          value={createForm.fullName}
                          onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Institutional Email *</label>
                        <input
                          type="email"
                          required
                          placeholder="e.g. juan.delacruz@urios.edu.ph"
                          value={createForm.email}
                          onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Student ID Number</label>
                        <input
                          type="text"
                          placeholder="Auto-generated if left blank"
                          value={createForm.studentId}
                          onChange={(e) => setCreateForm({ ...createForm, studentId: e.target.value })}
                          className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Assigned Section *</label>
                        <select
                          value={createForm.section}
                          onChange={(e) => setCreateForm({ ...createForm, section: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#002D62]"
                        >
                          {sectionChoices.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                          <option value="__custom__">+ Custom Section...</option>
                        </select>
                      </div>
                    </div>

                    {createForm.section === "__custom__" && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Custom Section Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Section Charlie"
                          value={createForm.customSection}
                          onChange={(e) => setCreateForm({ ...createForm, customSection: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Academic Program</label>
                        <input
                          type="text"
                          value={createForm.program}
                          onChange={(e) => setCreateForm({ ...createForm, program: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#002D62]">Year Level</label>
                        <select
                          value={createForm.yearLevel}
                          onChange={(e) => setCreateForm({ ...createForm, yearLevel: e.target.value })}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#002D62]"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-[#002D62]">Initial Password</label>
                        <button
                          type="button"
                          onClick={() =>
                            setCreateForm({
                              ...createForm,
                              password: generateStudentTempPassword()
                            })
                          }
                          className="text-[10.5px] font-bold text-[#C5A059] hover:underline cursor-pointer"
                        >
                          Auto-Generate
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Leave blank for default password (user123)"
                        value={createForm.password}
                        onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsAddEnrollOpen(false)}
                        className="h-8.5 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isCreatingStudent}
                        className="h-8.5 px-5 text-xs font-semibold bg-[#002D62] hover:bg-[#001F44] text-white rounded-full cursor-pointer gap-1.5"
                      >
                        {isCreatingStudent ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Creating...
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5 text-[#C5A059]" /> Create &amp; Enroll Student
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                )
              ) : (
                <form onSubmit={handleEnrollExistingSubmit} className="space-y-4">
                  {enrollError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{enrollError}</span>
                    </div>
                  )}

                  {/* Search Existing Accounts */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-[#002D62] block">
                      Find Existing Student Account
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={existingSearch}
                          onChange={(e) => {
                            const val = e.target.value;
                            setExistingSearch(val);
                            loadExistingAccountsList(val);
                          }}
                          placeholder="Search by name, email, or student ID..."
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSearchingExisting}
                        onClick={() => loadExistingAccountsList(existingSearch)}
                        className="h-8.5 px-3 text-xs rounded-xl border-slate-200 cursor-pointer"
                      >
                        {isSearchingExisting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Search"}
                      </Button>
                    </div>

                    {/* Clickable Existing Accounts List */}
                    <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/40">
                      {isSearchingExisting ? (
                        <div className="py-5 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching accounts...
                        </div>
                      ) : existingAccounts.length === 0 ? (
                        <div className="py-5 px-3 text-center text-xs text-slate-500">
                          No matching student profiles found. You can still type an existing Supabase Auth email below to enroll it directly.
                        </div>
                      ) : (
                        existingAccounts.slice(0, 12).map((acc) => {
                          const isPicked = enrollForm.userId === acc.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => handleSelectExistingAccount(acc)}
                              className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                                isPicked ? "bg-[#002D62]/10" : "hover:bg-white"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-[#002D62] truncate">
                                  {acc.full_name || "Unnamed Student"}
                                </div>
                                <div className="text-[10.5px] text-slate-500 font-mono truncate">
                                  {acc.email || "No email"} • {acc.student_or_faculty_id || "No ID"}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono">
                                  {acc.section || "Unassigned"}
                                </span>
                                {acc.isEnrolledInCourse ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                    Enrolled
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                    Not Enrolled
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Enrollment Details for Selected / Direct Email Account */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="text-[11px] font-bold text-[#002D62] uppercase tracking-wider font-mono">
                      Course &amp; Section Assignment (CDI 409)
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Account Email *</label>
                        <input
                          type="email"
                          required
                          placeholder="existing.student@urios.edu.ph"
                          value={enrollForm.email}
                          onChange={(e) =>
                            setEnrollForm({ ...enrollForm, email: e.target.value, userId: "" })
                          }
                          className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Target Section *</label>
                        <select
                          value={enrollForm.section}
                          onChange={(e) => setEnrollForm({ ...enrollForm, section: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        >
                          {sectionChoices.map((sec) => (
                            <option key={sec} value={sec}>
                              {sec}
                            </option>
                          ))}
                          <option value="__custom__">+ Custom Section...</option>
                        </select>
                      </div>
                    </div>

                    {enrollForm.section === "__custom__" && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Custom Section Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Section Charlie"
                          value={enrollForm.customSection}
                          onChange={(e) => setEnrollForm({ ...enrollForm, customSection: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Student ID (optional update)</label>
                        <input
                          type="text"
                          placeholder="Keep existing or enter ID"
                          value={enrollForm.studentId}
                          onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
                          className="w-full px-3 py-2 text-xs font-mono bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Year Level</label>
                        <select
                          value={enrollForm.yearLevel}
                          onChange={(e) => setEnrollForm({ ...enrollForm, yearLevel: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62]"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddEnrollOpen(false)}
                      className="h-8.5 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isEnrollingStudent}
                      className="h-8.5 px-5 text-xs font-semibold bg-[#002D62] hover:bg-[#001F44] text-white rounded-full cursor-pointer gap-1.5"
                    >
                      {isEnrollingStudent ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Enrolling...
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5 text-[#C5A059]" /> Enroll Student in Course
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[110] bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !isDeleting && setConfirmDelete(null)}
        >
          <Card
            className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#002D62] font-serif">Confirm Removal</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to remove <strong>{confirmDelete.label}</strong> from the
                student roster? This deletes their profile record in Supabase.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(null)}
                className="h-8.5 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="h-8.5 px-4 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-full cursor-pointer"
              >
                {isDeleting ? "Removing..." : "Remove"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
