"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  HelpCircle,
  BarChart2,
  Calendar,
  Check,
  X,
  Clock,
  Lock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  List,
  FileText,
  FileEdit,
  Play,
  BookOpen,
  Shield,
  Scale,
  Cpu,
  Network,
  Search,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Edit2,
  Unlock
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TopicDiscussionEditor from "@/components/TopicDiscussionEditor";
import {
  ACTIVITY_TYPES,
  ALL_ACTIVITY_TYPE_IDS,
  getLessonAssessment,
  getPublishedActivityTypes,
  getCustomLessonAssessments,
  fetchAllLessonAssessments,
  saveCustomLessonAssessment,
  resetCustomLessonAssessment,
  fetchAllStudentAttemptsForFaculty,
  saveFacultyReview,
  subscribeToLessonAssessments,
  subscribeToCourseContent,
  broadcastCourseContentUpdate,
  getChapterDescriptions,
  saveChapterDescription,
  deleteChapterDescription,
  getParentLessonId,
  buildParentLessonRef,
  getHiddenLessonsMap,
  setLessonsHiddenLocal,
  deleteHiddenLessonLocal,
  isAttemptLate
} from "@/lib/lessonAssessmentsService";

const CHAPTER_COVERS = [
  {
    gradient: "from-[#0f3460] via-[#1b5e91] to-[#2e8bc0]",
    accent: "bg-sky-300/25",
    ring: "border-sky-200/30",
    Icon: Shield
  },
  {
    gradient: "from-[#2d3a4b] via-[#3e5673] to-[#5d7ca6]",
    accent: "bg-amber-300/25",
    ring: "border-amber-200/30",
    Icon: Cpu
  },
  {
    gradient: "from-[#1e3a5f] via-[#2b5876] to-[#4e4376]",
    accent: "bg-indigo-300/25",
    ring: "border-indigo-200/30",
    Icon: Scale
  },
  {
    gradient: "from-[#134e5e] via-[#1f6f78] to-[#3ca59d]",
    accent: "bg-emerald-200/25",
    ring: "border-emerald-200/30",
    Icon: Search
  },
  {
    gradient: "from-[#3a2d5c] via-[#533f85] to-[#7459b8]",
    accent: "bg-violet-200/25",
    ring: "border-violet-200/30",
    Icon: BookOpen
  },
  {
    gradient: "from-[#1b3b6f] via-[#065a82] to-[#1c7293]",
    accent: "bg-cyan-200/25",
    ring: "border-cyan-200/30",
    Icon: Network
  }
];

function formatShortDate(iso) {
  if (!iso) return "Not set";
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "Not set";
  }
}

function formatDateTime(iso) {
  if (!iso) return { date: "—", time: "" };
  try {
    const d = new Date(iso);
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase()
    };
  } catch {
    return { date: "—", time: "" };
  }
}

function resolveLessonRefFromLesson(lesson) {
  if (!lesson) return "";
  if (lesson.lesson_ref) return lesson.lesson_ref;
  if (lesson.title) {
    const match =
      lesson.title.match(/(?:Unit|Lesson|Chapter)\s*(\d+)/i) || lesson.title.match(/^(\d+)\./);
    if (match) return `lesson-${parseInt(match[1], 10)}`;
  }
  return lesson.id || "";
}

function getItemCountForType(assessment, typeId) {
  if (!assessment) return 0;
  if (typeId === "multiple-choice") return (assessment.multipleChoice || []).length;
  if (typeId === "true-false") return (assessment.trueFalse || []).length;
  if (typeId === "identification") return (assessment.identification || []).length;
  if (typeId === "matching") return (assessment.matching?.pairs || []).length;
  if (typeId === "situational") return (assessment.situational || []).length;
  return 0;
}

function cloneAssessmentForDraft(lesson) {
  if (!lesson) return null;
  const base = getLessonAssessment(lesson.id, lesson.lessonRef, lesson.title);
  return {
    lessonKey: lesson.key,
    lessonRef: lesson.lessonRef,
    unitTitle: base.unitTitle || lesson.title,
    purpose: base.purpose || "Measure students' understanding of the lesson.",
    expectedOutput:
      base.expectedOutput ||
      "Students complete the assessment to demonstrate their understanding of the lesson.",
    enabledTypes: Array.isArray(base.enabledTypes) ? [...base.enabledTypes] : [],
    multipleChoice: JSON.parse(JSON.stringify(base.multipleChoice || [])),
    trueFalse: JSON.parse(JSON.stringify(base.trueFalse || [])),
    identification: JSON.parse(JSON.stringify(base.identification || [])),
    matching: JSON.parse(
      JSON.stringify(
        base.matching || {
          instructions: "Match each term in Column A with its correct definition in Column B.",
          pairs: [],
          options: []
        }
      )
    ),
    situational: JSON.parse(JSON.stringify(base.situational || []))
  };
}

function ChapterCoverThumbnail({ index, label }) {
  const theme = CHAPTER_COVERS[index % CHAPTER_COVERS.length];
  const IconComp = theme.Icon;
  const num = String(index + 1).padStart(2, "0");

  return (
    <div
      className={`relative w-full sm:w-44 h-28 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br ${theme.gradient} flex flex-col justify-between p-3.5 text-white select-none shadow-2xs`}
    >
      <div className={`absolute -right-5 -top-5 h-20 w-20 rounded-full ${theme.accent} blur-xs`} />
      <div className={`absolute right-3 bottom-2 h-14 w-14 rounded-2xl border ${theme.ring} rotate-12 opacity-60`} />

      <div className="relative z-10 flex items-center justify-between">
        <span className="text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-md bg-white/15 backdrop-blur-xs">
          {label || `CH ${num}`}
        </span>
        <div className="h-7 w-7 rounded-lg bg-white/15 flex items-center justify-center backdrop-blur-xs">
          <IconComp className="h-4 w-4 text-white" />
        </div>
      </div>

      <div className="relative z-10 flex items-end justify-between">
        <div className="space-y-0.5">
          <div className="h-1 w-10 rounded-full bg-white/50" />
          <div className="text-[10px] font-mono text-white/80 tracking-wide">CDI 409</div>
        </div>
        <span className="text-xl font-bold font-mono text-white/30 leading-none">{num}</span>
      </div>
    </div>
  );
}

function CircularProgressRing({ pct = 0 }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <span
      className="relative inline-flex h-5 w-5 rounded-full shrink-0 items-center justify-center"
      style={{
        background: `conic-gradient(#15803d ${safePct * 3.6}deg, #cbd5e1 0deg)`
      }}
    >
      <span className="h-2.5 w-2.5 rounded-full bg-slate-100" />
    </span>
  );
}

export default function LessonAssessmentsManager({
  initialLessonKey = null,
  facultyName = "Faculty Instructor"
}) {
  // Top-level navigation: "chapters" | "submissions"
  const [topTab, setTopTab] = useState("chapters");
  const [viewMode, setViewMode] = useState("list"); // "list" | "grid"
  const [expandedChapters, setExpandedChapters] = useState({});
  const [allExpanded, setAllExpanded] = useState(false);

  // Dynamic Supabase sections & lessons
  const [sectionsData, setSectionsData] = useState([]);
  const [lessonsData, setLessonsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [customMap, setCustomMap] = useState(() => getCustomLessonAssessments());

  // Level 2 Drill-Down Editor State (null = Chapter List, lesson object = Editor)
  const [editingLessonKey, setEditingLessonKey] = useState(initialLessonKey || null);
  const [activeEditorTab, setActiveEditorTab] = useState("multiple-choice");
  const [draft, setDraft] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [notice, setNotice] = useState(null);

  // Student Submissions State
  const [submissions, setSubmissions] = useState([]);
  const [submissionFilter, setSubmissionFilter] = useState("all"); // "all" | "pending" | "objective"
  const [expandedSubId, setExpandedSubId] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});
  const [feedbackInputs, setFeedbackInputs] = useState({});

  // Direct Chapter & Lesson Creation / Edit Modals + Bulk Selection
  const [chapterModal, setChapterModal] = useState(null); // null | { id: null | string, title: string }
  const [lessonModal, setLessonModal] = useState(null); // null | { id, section_id, title, description, video_url, is_locked, is_hidden }
  const [lessonModalError, setLessonModalError] = useState(null);
  const discussionGetterRef = useRef(null);
  const [isSavingCourseItem, setIsSavingCourseItem] = useState(false);
  const [selectedLessonIds, setSelectedLessonIds] = useState([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [bulkEditModal, setBulkEditModal] = useState(null); // null | { section_id: "", lockAction: "keep", hideAction: "keep" }
  const [hiddenMapTick, setHiddenMapTick] = useState(0);

  const flashNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const refreshCourseTables = async () => {
    const [secRes, lesRes] = await Promise.all([
      supabase.from("course_sections").select("*").order("sort_order", { ascending: true }),
      supabase.from("course_lessons").select("*").order("sort_order", { ascending: true })
    ]);
    if (secRes?.data) setSectionsData(secRes.data);
    if (lesRes?.data) setLessonsData(lesRes.data);
  };

  // --- DIRECT CHAPTER CRUD ---
  const handleSaveChapter = async () => {
    const title = chapterModal?.title?.trim();
    const description = (chapterModal?.description || "").trim();
    if (!title) return;
    setIsSavingCourseItem(true);
    try {
      let targetSectionId = chapterModal.id || null;

      if (chapterModal.id) {
        let { error } = await supabase
          .from("course_sections")
          .update({ title, description })
          .eq("id", chapterModal.id);

        if (error && String(error.message || "").toLowerCase().includes("description")) {
          const fallback = await supabase
            .from("course_sections")
            .update({ title })
            .eq("id", chapterModal.id);
          error = fallback.error;
        }

        if (error) {
          flashNotice("error", `Could not update chapter: ${error.message}`);
          return;
        }
        flashNotice("success", `Updated chapter "${title}".`);
      } else {
        let { data, error } = await supabase
          .from("course_sections")
          .insert([{ title, description, sort_order: sectionsData.length + 1 }])
          .select();

        if (error && String(error.message || "").toLowerCase().includes("description")) {
          const fallback = await supabase
            .from("course_sections")
            .insert([{ title, sort_order: sectionsData.length + 1 }])
            .select();
          data = fallback.data;
          error = fallback.error;
        }

        if (error) {
          flashNotice("error", `Could not create chapter: ${error.message}`);
          return;
        }
        const created = data?.[0];
        if (created?.id) {
          targetSectionId = created.id;
          setExpandedChapters((prev) => ({ ...prev, [created.id]: true }));
        }
        flashNotice("success", `Created chapter "${title}". Now add lessons to it!`);
      }

      if (targetSectionId) {
        saveChapterDescription(targetSectionId, description);
      }

      setChapterModal(null);
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "section" });
    } finally {
      setIsSavingCourseItem(false);
    }
  };

  const handleDeleteChapter = async (chapter) => {
    if (!confirm(`Delete "${chapter.rawTitle}" and ALL lessons inside it?`)) return;
    const childLessons = lessonsData.filter((l) => l.section_id === chapter.id);
    const { error } = await supabase.from("course_sections").delete().eq("id", chapter.id);
    if (error) {
      flashNotice("error", `Could not delete chapter: ${error.message}`);
      return;
    }
    deleteChapterDescription(chapter.id);
    await Promise.all(childLessons.map((l) => resetCustomLessonAssessment(l.id)));
    setCustomMap(getCustomLessonAssessments());
    await refreshCourseTables();
    broadcastCourseContentUpdate({ type: "section-deleted", id: chapter.id });
    flashNotice("success", `Deleted chapter "${chapter.rawTitle}".`);
  };

  // --- DIRECT LESSON CRUD (Supports Main Lessons & Indented Sub-Lessons) ---
  const openAddLessonModal = (defaultSectionId = null, defaultParentLessonId = "") => {
    const targetSec = defaultSectionId || sectionsData[0]?.id || "";
    const siblings = lessonsData.filter(
      (l) =>
        l.section_id === targetSec &&
        (getParentLessonId(l) || "") === (defaultParentLessonId || "")
    );
    const nextOrder = siblings.length + 1;
    setLessonModalError(null);
    setLessonModal({
      id: null,
      section_id: targetSec,
      parent_lesson_id: defaultParentLessonId || "",
      sort_order: nextOrder,
      title: "",
      description: "",
      notes: "",
      reading_content: "",
      video_url: "",
      is_locked: false,
      is_hidden: false
    });
  };

  const openEditLessonModal = (les) => {
    setLessonModalError(null);
    setLessonModal({
      id: les.id,
      section_id: les.section_id,
      parent_lesson_id: les.parentLessonId || "",
      sort_order: les.sort_order ?? 1,
      title: les.title || "",
      description: les.description || "",
      notes: les.notes || "",
      reading_content: les.reading_content || "",
      video_url: les.video_url || "",
      is_locked: Boolean(les.is_locked),
      is_hidden: Boolean(les.is_hidden)
    });
  };

  const handleSaveLesson = async (addAnother = false) => {
    setLessonModalError(null);
    if (!lessonModal?.section_id) {
      setLessonModalError("Please select a Chapter before saving.");
      return;
    }
    if (!String(lessonModal?.title || "").trim()) {
      setLessonModalError("Please enter a Topic title before saving.");
      return;
    }

    setIsSavingCourseItem(true);
    try {
      const parentId = lessonModal.parent_lesson_id || "";
      const parsedOrder = Number(lessonModal.sort_order);
      const siblingCount = lessonsData.filter(
        (l) =>
          l.section_id === lessonModal.section_id &&
          (getParentLessonId(l) || "") === parentId
      ).length;
      const sortOrder =
        Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : siblingCount + 1;

      const latestDiscussion =
        typeof discussionGetterRef.current === "function"
          ? discussionGetterRef.current()
          : lessonModal.reading_content || "";

      const basePayload = {
        section_id: lessonModal.section_id,
        lesson_ref: buildParentLessonRef(parentId),
        sort_order: sortOrder,
        title: String(lessonModal.title || "").trim(),
        description: String(lessonModal.description || "").trim(),
        notes: String(lessonModal.notes || "").trim(),
        reading_content: String(latestDiscussion || "").trim(),
        video_url: String(lessonModal.video_url || "").trim(),
        is_locked: Boolean(lessonModal.is_locked)
      };
      const isHiddenFlag = Boolean(lessonModal.is_hidden);
      let savedLessonId = lessonModal.id || null;

      // Helper fallback via verified Faculty API route if direct RLS blocks write
      const tryServerFallbackSave = async () => {
        const {
          data: { session }
        } = await supabase.auth.getSession();
        if (!session?.access_token) return { ok: false, error: null };
        const resp = await fetch("/api/faculty/lessons", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            id: lessonModal.id || null,
            ...basePayload,
            is_hidden: isHiddenFlag
          })
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok || !json?.success) {
          return { ok: false, error: json?.error || `HTTP ${resp.status}` };
        }
        return { ok: true, id: json.id || lessonModal.id || null };
      };

      if (lessonModal.id) {
        let { data, error } = await supabase
          .from("course_lessons")
          .update({ ...basePayload, is_hidden: isHiddenFlag })
          .eq("id", lessonModal.id)
          .select("id");
        if (error && String(error.message || "").toLowerCase().includes("is_hidden")) {
          const fallback = await supabase
            .from("course_lessons")
            .update(basePayload)
            .eq("id", lessonModal.id)
            .select("id");
          data = fallback.data;
          error = fallback.error;
        }
        if (error || !Array.isArray(data) || data.length === 0) {
          const serverRes = await tryServerFallbackSave();
          if (!serverRes.ok) {
            const msg = error?.message || serverRes.error || "Update was blocked by database permissions.";
            setLessonModalError(`Could not update lesson: ${msg}`);
            flashNotice("error", `Could not update lesson: ${msg}`);
            return;
          }
          savedLessonId = serverRes.id || lessonModal.id;
        }
        flashNotice("success", `Updated "${basePayload.title}".`);
      } else {
        let { data, error } = await supabase
          .from("course_lessons")
          .insert([{ ...basePayload, is_hidden: isHiddenFlag }])
          .select("id");
        if (error && String(error.message || "").toLowerCase().includes("is_hidden")) {
          const fallback = await supabase
            .from("course_lessons")
            .insert([basePayload])
            .select("id");
          data = fallback.data;
          error = fallback.error;
        }
        if (error) {
          const serverRes = await tryServerFallbackSave();
          if (!serverRes.ok) {
            const msg = error?.message || serverRes.error || "Insert was blocked by database permissions.";
            setLessonModalError(`Could not create lesson: ${msg}`);
            flashNotice("error", `Could not create lesson: ${msg}`);
            return;
          }
          savedLessonId = serverRes.id;
        } else {
          savedLessonId = data?.[0]?.id || null;
        }
        setExpandedChapters((prev) => ({ ...prev, [basePayload.section_id]: true }));
        flashNotice(
          "success",
          parentId
            ? `Added sub-section "${basePayload.title}".`
            : `Added Lesson ${sortOrder}: "${basePayload.title}".`
        );
      }

      if (savedLessonId) {
        setLessonsHiddenLocal([savedLessonId], isHiddenFlag);
        setHiddenMapTick((t) => t + 1);
      }

      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson" });

      if (addAnother && !lessonModal.id) {
        setLessonModal({
          id: null,
          section_id: basePayload.section_id,
          parent_lesson_id: parentId,
          sort_order: sortOrder + 1,
          title: "",
          description: "",
          notes: "",
          reading_content: "",
          video_url: "",
          is_locked: false,
          is_hidden: false
        });
      } else {
        setLessonModal(null);
      }
    } catch (err) {
      const msg = err?.message || "Unexpected error while saving lesson.";
      setLessonModalError(`Save failed: ${msg}`);
      flashNotice("error", `Save failed: ${msg}`);
    } finally {
      setIsSavingCourseItem(false);
    }
  };

  const handleMoveLessonOrder = async (siblingList, index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= siblingList.length) return;

    const reordered = [...siblingList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    try {
      await Promise.all(
        reordered.map((item, idx) =>
          supabase
            .from("course_lessons")
            .update({ sort_order: idx + 1 })
            .eq("id", item.id)
        )
      );
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson-reorder" });
      flashNotice("success", `Moved "${moved.title}" to position ${targetIdx + 1}.`);
    } catch {
      flashNotice("error", "Could not reorder lessons.");
    }
  };

  // --- BULK SELECTION & BATCH EDIT / LOCK / UNLOCK / HIDE / SHOW / DELETE ---
  const toggleSelectLesson = (lessonId) => {
    setSelectedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const toggleSelectChapterLessons = (chapter) => {
    const chapterIds = chapter.lessons.map((l) => l.id);
    if (chapterIds.length === 0) return;
    const allSelected = chapterIds.every((id) => selectedLessonIds.includes(id));
    setSelectedLessonIds((prev) =>
      allSelected
        ? prev.filter((id) => !chapterIds.includes(id))
        : Array.from(new Set([...prev, ...chapterIds]))
    );
  };

  const handleSaveBulkEdit = async () => {
    if (!bulkEditModal || selectedLessonIds.length === 0) return;
    const { section_id, lockAction, hideAction } = bulkEditModal;
    if (!section_id && lockAction === "keep" && hideAction === "keep") {
      setBulkEditModal(null);
      return;
    }

    setIsBulkUpdating(true);
    try {
      const dbUpdates = {};
      if (section_id) {
        dbUpdates.section_id = section_id;
        dbUpdates.lesson_ref = null; // Clear cross-chapter parent nesting cleanly
      }
      if (lockAction === "lock") dbUpdates.is_locked = true;
      if (lockAction === "unlock") dbUpdates.is_locked = false;
      if (hideAction === "hide") dbUpdates.is_hidden = true;
      if (hideAction === "show") dbUpdates.is_hidden = false;

      if (Object.keys(dbUpdates).length > 0) {
        let { error } = await supabase
          .from("course_lessons")
          .update(dbUpdates)
          .in("id", selectedLessonIds);

        // Graceful fallback if optional is_hidden column is not yet added in Supabase
        if (error && String(error.message || "").toLowerCase().includes("is_hidden")) {
          const fallbackUpdates = { ...dbUpdates };
          delete fallbackUpdates.is_hidden;
          if (Object.keys(fallbackUpdates).length > 0) {
            const fallback = await supabase
              .from("course_lessons")
              .update(fallbackUpdates)
              .in("id", selectedLessonIds);
            error = fallback.error;
          } else {
            error = null;
          }
        }

        if (error) {
          flashNotice("error", `Batch edit failed: ${error.message}`);
          return;
        }
      }

      if (hideAction === "hide" || hideAction === "show") {
        setLessonsHiddenLocal(selectedLessonIds, hideAction === "hide");
        setHiddenMapTick((t) => t + 1);
      }

      const count = selectedLessonIds.length;
      setBulkEditModal(null);
      setSelectedLessonIds([]);
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson-bulk-edit" });
      flashNotice("success", `Updated ${count} selected ${count === 1 ? "lesson" : "lessons"}.`);
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkLock = async (shouldLock) => {
    if (selectedLessonIds.length === 0) return;
    setIsBulkUpdating(true);
    try {
      const { error } = await supabase
        .from("course_lessons")
        .update({ is_locked: shouldLock })
        .in("id", selectedLessonIds);
      if (error) {
        flashNotice("error", `Bulk lock update failed: ${error.message}`);
        return;
      }
      const count = selectedLessonIds.length;
      setSelectedLessonIds([]);
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson-bulk-lock" });
      flashNotice(
        "success",
        shouldLock
          ? `Locked ${count} ${count === 1 ? "lesson" : "lessons"} at once.`
          : `Unlocked ${count} ${count === 1 ? "lesson" : "lessons"} at once.`
      );
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkHide = async (shouldHide) => {
    if (selectedLessonIds.length === 0) return;
    setIsBulkUpdating(true);
    try {
      const { error } = await supabase
        .from("course_lessons")
        .update({ is_hidden: shouldHide })
        .in("id", selectedLessonIds);
      if (error && !String(error.message || "").toLowerCase().includes("is_hidden")) {
        flashNotice("error", `Bulk visibility update failed: ${error.message}`);
        return;
      }
      setLessonsHiddenLocal(selectedLessonIds, shouldHide);
      setHiddenMapTick((t) => t + 1);
      const count = selectedLessonIds.length;
      setSelectedLessonIds([]);
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson-bulk-hide" });
      flashNotice(
        "success",
        shouldHide
          ? `Hidden ${count} ${count === 1 ? "lesson" : "lessons"} from students.`
          : `Unhidden ${count} ${count === 1 ? "lesson" : "lessons"} — now visible to students.`
      );
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkDeleteLessons = async () => {
    if (selectedLessonIds.length === 0) return;
    const childSubLessons = lessonsData.filter(
      (l) => selectedLessonIds.includes(getParentLessonId(l)) && !selectedLessonIds.includes(l.id)
    );
    const idsToDelete = Array.from(
      new Set([...selectedLessonIds, ...childSubLessons.map((c) => c.id)])
    );
    const confirmMsg =
      childSubLessons.length > 0
        ? `Delete ${selectedLessonIds.length} selected lesson(s) along with ${childSubLessons.length} nested sub-lesson(s) and their assessments?`
        : `Delete ${selectedLessonIds.length} selected ${selectedLessonIds.length === 1 ? "lesson" : "lessons"} and their assessment activities?`;
    if (!confirm(confirmMsg)) return;

    setIsBulkUpdating(true);
    try {
      const { error } = await supabase.from("course_lessons").delete().in("id", idsToDelete);
      if (error) {
        flashNotice("error", `Could not delete selected lessons: ${error.message}`);
        return;
      }
      idsToDelete.forEach((id) => deleteHiddenLessonLocal(id));
      setHiddenMapTick((t) => t + 1);
      setSelectedLessonIds([]);
      await Promise.all(idsToDelete.map((id) => resetCustomLessonAssessment(id)));
      setCustomMap(getCustomLessonAssessments());
      await refreshCourseTables();
      broadcastCourseContentUpdate({ type: "lesson-bulk-deleted" });
      flashNotice(
        "success",
        `Deleted ${idsToDelete.length} ${idsToDelete.length === 1 ? "lesson" : "lessons"}.`
      );
    } finally {
      setIsBulkUpdating(false);
    }
  };

  // Load real Supabase course_sections & course_lessons + cloud assessments + student attempts
  useEffect(() => {
    let active = true;

    async function hydrateAll() {
      const [cloudMap, attempts, secRes, lesRes] = await Promise.all([
        fetchAllLessonAssessments(),
        fetchAllStudentAttemptsForFaculty(),
        supabase.from("course_sections").select("*").order("sort_order", { ascending: true }),
        supabase.from("course_lessons").select("*").order("sort_order", { ascending: true })
      ]);

      if (!active) return;

      const latestMap = cloudMap || getCustomLessonAssessments();
      const secList = secRes?.data || [];
      const lesList = lesRes?.data || [];

      setCustomMap(latestMap);
      setSubmissions(attempts || []);
      setSectionsData(secList);
      setLessonsData(lesList);

      // If Faculty jumped here directly from a lesson card in VideoCoursesCMS
      if (initialLessonKey) {
        const match = lesList.find((l) => l.id === initialLessonKey);
        if (match) {
          const secTitle = secList.find((s) => s.id === match.section_id)?.title || "Course Lessons";
          const entry = {
            key: match.id,
            id: match.id,
            lessonRef: resolveLessonRefFromLesson(match),
            title: match.title,
            sectionTitle: secTitle,
            is_locked: Boolean(match.is_locked)
          };
          setEditingLessonKey(entry.key);
          setDraft(cloneAssessmentForDraft(entry));
          setHasUnsavedChanges(false);
        }
      }

      setIsLoading(false);
    }

    hydrateAll();

    const unsubAssess = subscribeToLessonAssessments(() => {
      if (!active) return;
      setCustomMap(getCustomLessonAssessments());
      fetchAllStudentAttemptsForFaculty().then((list) => {
        if (active) setSubmissions(list || []);
      });
    });

    const unsubCourse = subscribeToCourseContent(() => {
      if (active) hydrateAll();
    });

    return () => {
      active = false;
      unsubAssess();
      unsubCourse();
    };
  }, [initialLessonKey]);

  // Build chapter cards strictly from Supabase sections + hierarchical lessons (Parent Lesson -> Indented Sub-Lessons & Assessments)
  const chapters = useMemo(() => {
    void hiddenMapTick;
    const localChapterDescs = getChapterDescriptions();
    const hiddenMap = getHiddenLessonsMap();
    return sectionsData.map((sec, idx) => {
      const secLessons = lessonsData
        .filter((l) => l.section_id === sec.id)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((l, lesIdx) => {
          const parentLessonId = getParentLessonId(l);
          const lessonRef = resolveLessonRefFromLesson(l);
          const cfg = getLessonAssessment(l.id, lessonRef, l.title);
          const publishedTypes = getPublishedActivityTypes(cfg);
          const enabledCount = Array.isArray(cfg.enabledTypes) ? cfg.enabledTypes.length : 0;
          const totalItems = ALL_ACTIVITY_TYPE_IDS.reduce(
            (sum, tid) => sum + getItemCountForType(cfg, tid),
            0
          );
          const hasCustom = Boolean(customMap[l.id]);
          const isHidden = Boolean(l.is_hidden) || Boolean(hiddenMap[l.id]);

          return {
            key: l.id,
            id: l.id,
            section_id: l.section_id,
            parentLessonId,
            sort_order: l.sort_order ?? lesIdx + 1,
            lessonRef,
            title: l.title,
            description: l.description || "",
            notes: l.notes || "",
            reading_content: l.reading_content || "",
            video_url: l.video_url || "",
            is_locked: Boolean(l.is_locked),
            is_hidden: isHidden,
            sectionTitle: sec.title,
            cfg,
            publishedTypes,
            enabledCount,
            totalItems,
            hasCustom,
            updatedLabel: formatShortDate(cfg.updatedAt),
            status:
              publishedTypes.length > 0
                ? "published"
                : enabledCount > 0 || totalItems > 0
                ? "partial"
                : "empty"
          };
        });

      const lessonIdSet = new Set(secLessons.map((l) => l.id));
      const parentLessons = secLessons.filter(
        (l) => !l.parentLessonId || !lessonIdSet.has(l.parentLessonId)
      );
      const childrenByParentId = new Map();
      secLessons.forEach((l) => {
        if (l.parentLessonId && lessonIdSet.has(l.parentLessonId)) {
          if (!childrenByParentId.has(l.parentLessonId)) {
            childrenByParentId.set(l.parentLessonId, []);
          }
          childrenByParentId.get(l.parentLessonId).push(l);
        }
      });

      // Build ordered display tree: Parent Lesson -> Indented Sub-Lessons -> Indented Assessments
      const treeRows = [];
      const pushNode = (les, depth, siblings, siblingIdx) => {
        treeRows.push({
          rowId: `les:${les.id}`,
          kind: "lesson",
          depth,
          lesson: les,
          siblings,
          siblingIdx
        });

        if (depth === 0) {
          const subs = childrenByParentId.get(les.id) || [];
          subs.forEach((sub, sIdx) => {
            pushNode(sub, 1, subs, sIdx);
          });
        }

        les.publishedTypes.forEach((type) => {
          treeRows.push({
            rowId: `act:${les.id}:${type.id}`,
            kind: type.id === "situational" ? "activity" : "quiz",
            depth: 1,
            lesson: les,
            activityType: type,
            itemCount: getItemCountForType(les.cfg, type.id)
          });
        });
      };

      parentLessons.forEach((pLes, pIdx) => {
        pushNode(pLes, 0, parentLessons, pIdx);
      });

      const publishedLessonCount = secLessons.filter((l) => l.status === "published").length;
      const readinessPct =
        secLessons.length > 0 ? Math.round((publishedLessonCount / secLessons.length) * 100) : 0;

      return {
        id: sec.id,
        index: idx,
        title: /^\d+\./.test((sec.title || "").trim()) ? sec.title : `${idx + 1}. ${sec.title}`,
        rawTitle: sec.title,
        description: sec.description || localChapterDescs[sec.id] || "",
        lessons: secLessons,
        parentLessons,
        treeRows,
        publishedLessonCount,
        readinessPct
      };
    });
  }, [sectionsData, lessonsData, customMap, hiddenMapTick]);

  const flatLessonMap = useMemo(() => {
    const map = new Map();
    chapters.forEach((c) => c.lessons.forEach((l) => map.set(l.key, l)));
    return map;
  }, [chapters]);

  const handleOpenBulkEdit = () => {
    if (selectedLessonIds.length === 0) return;
    if (selectedLessonIds.length === 1) {
      const target = flatLessonMap.get(selectedLessonIds[0]);
      if (target) {
        openEditLessonModal(target);
      }
      return;
    }
    setBulkEditModal({
      section_id: "",
      lockAction: "keep",
      hideAction: "keep"
    });
  };

  const firstChapterId = chapters[0]?.id || null;

  const isChapterExpanded = (chapterId) => {
    if (Object.prototype.hasOwnProperty.call(expandedChapters, chapterId)) {
      return Boolean(expandedChapters[chapterId]);
    }
    return allExpanded || chapterId === firstChapterId;
  };

  const toggleChapter = (chapterId) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: !isChapterExpanded(chapterId)
    }));
  };

  const toggleAllSections = () => {
    const next = !allExpanded;
    setAllExpanded(next);
    const updated = {};
    chapters.forEach((c) => {
      updated[c.id] = next;
    });
    setExpandedChapters(updated);
  };

  const openLessonEditor = (lesson, preferredTab = null) => {
    if (!lesson) return;
    setEditingLessonKey(lesson.key);
    setDraft(cloneAssessmentForDraft(lesson));
    setActiveEditorTab(
      preferredTab ||
        lesson.publishedTypes?.[0]?.id ||
        lesson.cfg?.enabledTypes?.[0] ||
        "multiple-choice"
    );
    setHasUnsavedChanges(false);
  };

  const closeLessonEditor = () => {
    if (hasUnsavedChanges && !confirm("You have unsaved changes. Leave without saving?")) {
      return;
    }
    setEditingLessonKey(null);
    setDraft(null);
    setHasUnsavedChanges(false);
  };

  const updateDraft = (updater) => {
    setDraft((prev) => (typeof updater === "function" ? updater(prev) : updater));
    setHasUnsavedChanges(true);
  };

  const toggleActivityType = (typeId) => {
    updateDraft((prev) => {
      const exists = prev.enabledTypes.includes(typeId);
      return {
        ...prev,
        enabledTypes: exists
          ? prev.enabledTypes.filter((id) => id !== typeId)
          : [...prev.enabledTypes, typeId]
      };
    });
  };

  const handleSaveAndPublish = async () => {
    const lesson = editingLessonKey ? flatLessonMap.get(editingLessonKey) : null;
    if (!lesson || !draft) return;

    setIsSaving(true);
    try {
      const res = await saveCustomLessonAssessment(lesson.key, draft, facultyName);
      setCustomMap(getCustomLessonAssessments());
      setHasUnsavedChanges(false);
      const publishedCount = getPublishedActivityTypes(res.assessment).length;
      flashNotice(
        "success",
        res.cloudSynced
          ? `Published "${draft.unitTitle}" (${publishedCount} active ${
              publishedCount === 1 ? "activity" : "activities"
            }) live to Supabase & Student Dashboard!`
          : `Saved "${draft.unitTitle}" (${publishedCount} active ${
              publishedCount === 1 ? "activity" : "activities"
            }) — synced live to Student Dashboard.`
      );
    } catch {
      flashNotice("error", "Could not save lesson assessment changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearAssessment = async () => {
    const lesson = editingLessonKey ? flatLessonMap.get(editingLessonKey) : null;
    if (!lesson) return;
    if (!confirm("Clear all assessment activities and questions for this lesson?")) return;
    await resetCustomLessonAssessment(lesson.key);
    setCustomMap(getCustomLessonAssessments());
    setDraft(cloneAssessmentForDraft(lesson));
    setHasUnsavedChanges(false);
    flashNotice("success", "Cleared all assessment activities for this lesson.");
  };

  // --- CRUD Helpers (auto-enable the type when adding an item) ---
  const addMcQuestion = () => {
    updateDraft((prev) => ({
      ...prev,
      enabledTypes: prev.enabledTypes.includes("multiple-choice")
        ? prev.enabledTypes
        : [...prev.enabledTypes, "multiple-choice"],
      multipleChoice: [
        ...prev.multipleChoice,
        {
          id: `mc-${Date.now()}`,
          question: "",
          options: ["", "", "", ""],
          correctIndex: 0,
          explanation: ""
        }
      ]
    }));
  };

  const addTfQuestion = () => {
    updateDraft((prev) => ({
      ...prev,
      enabledTypes: prev.enabledTypes.includes("true-false")
        ? prev.enabledTypes
        : [...prev.enabledTypes, "true-false"],
      trueFalse: [
        ...prev.trueFalse,
        {
          id: `tf-${Date.now()}`,
          statement: "",
          answer: true,
          explanation: ""
        }
      ]
    }));
  };

  const addIdQuestion = () => {
    updateDraft((prev) => ({
      ...prev,
      enabledTypes: prev.enabledTypes.includes("identification")
        ? prev.enabledTypes
        : [...prev.enabledTypes, "identification"],
      identification: [
        ...prev.identification,
        {
          id: `id-${Date.now()}`,
          prompt: "",
          hint: "",
          acceptedAnswers: [],
          displayAnswer: "",
          explanation: ""
        }
      ]
    }));
  };

  const addMatchingOption = () => {
    updateDraft((prev) => {
      const nextLetter = String.fromCharCode(65 + prev.matching.options.length);
      return {
        ...prev,
        enabledTypes: prev.enabledTypes.includes("matching")
          ? prev.enabledTypes
          : [...prev.enabledTypes, "matching"],
        matching: {
          ...prev.matching,
          options: [...prev.matching.options, { id: nextLetter, text: "" }]
        }
      };
    });
  };

  const addMatchingPair = () => {
    updateDraft((prev) => {
      const nextOptions =
        prev.matching.options.length > 0
          ? prev.matching.options
          : [{ id: "A", text: "" }];
      return {
        ...prev,
        enabledTypes: prev.enabledTypes.includes("matching")
          ? prev.enabledTypes
          : [...prev.enabledTypes, "matching"],
        matching: {
          ...prev.matching,
          options: nextOptions,
          pairs: [
            ...prev.matching.pairs,
            {
              id: `m-${Date.now()}`,
              left: "",
              rightId: nextOptions[0].id,
              rightText: ""
            }
          ]
        }
      };
    });
  };

  const addSituationalCase = () => {
    updateDraft((prev) => ({
      ...prev,
      enabledTypes: prev.enabledTypes.includes("situational")
        ? prev.enabledTypes
        : [...prev.enabledTypes, "situational"],
      situational: [
        ...prev.situational,
        {
          id: `sit-${Date.now()}`,
          title: "",
          scenario: "",
          guidingQuestions: [""],
          minWords: 15,
          keyConcepts: [],
          modelAnswer: ""
        }
      ]
    }));
  };

  // --- Faculty Submission Grading ---
  const handleSaveSubmissionGrade = async (sub) => {
    const rawScore = gradeInputs[sub.id] ?? sub.facultyScore ?? 90;
    const rawFeedback = feedbackInputs[sub.id] ?? sub.facultyFeedback ?? "";
    await saveFacultyReview({
      studentId: sub.studentId,
      lessonKey: sub.lessonKey,
      activityType: sub.activityType,
      facultyScore: Number(rawScore),
      facultyFeedback: rawFeedback,
      reviewedBy: facultyName
    });
    const refreshed = await fetchAllStudentAttemptsForFaculty();
    setSubmissions(refreshed || []);
    setExpandedSubId(null);
    flashNotice("success", `Saved grade (${rawScore}%) and feedback for ${sub.studentName}.`);
  };

  const pendingSituationalCount = submissions.filter(
    (s) => s.activityType === "situational" && s.status !== "graded"
  ).length;

  const filteredSubmissions = useMemo(() => {
    if (submissionFilter === "pending") {
      return submissions.filter((s) => s.activityType === "situational");
    }
    if (submissionFilter === "objective") {
      return submissions.filter((s) => s.activityType !== "situational");
    }
    return submissions;
  }, [submissions, submissionFilter]);

  const activeLesson = editingLessonKey ? flatLessonMap.get(editingLessonKey) : null;

  // =========================================================================
  // LEVEL 2: DRILL-DOWN LESSON ASSESSMENT EDITOR
  // (Clean NEO-LMS Detail Style: Pill Tabs + Left White Editor + Right Stacked Cards)
  // =========================================================================
  if (topTab === "chapters" && activeLesson && draft) {
    const currentTypeMeta =
      ACTIVITY_TYPES.find((t) => t.id === activeEditorTab) || ACTIVITY_TYPES[0];
    const isCurrentTabEnabled = draft.enabledTypes.includes(activeEditorTab);
    const publishedTypesInDraft = getPublishedActivityTypes(draft);

    const totalDraftItems = ALL_ACTIVITY_TYPE_IDS.reduce(
      (sum, tid) => sum + getItemCountForType(draft, tid),
      0
    );
    const totalDraftPoints = publishedTypesInDraft.reduce((sum, t) => {
      if (t.id === "situational") return sum + 100;
      return sum + getItemCountForType(draft, t.id);
    }, 0);

    return (
      <div className="space-y-5">
        {/* Top Breadcrumb + Title + Rounded-Full Pill Bar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={closeLessonEditor}
              className="h-8 px-3.5 text-xs font-semibold text-[#002D62] border-slate-200 bg-white hover:bg-slate-50 rounded-full gap-1 cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Lessons</span>
            </Button>
            <span className="text-xs font-mono text-slate-400">{activeLesson.sectionTitle}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-serif">
            {activeLesson.title}
          </h1>

          {/* Floating Rounded-Full Activity Type Pill Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-2xl sm:rounded-full border border-slate-200/90 shadow-xs w-fit max-w-full">
            {ACTIVITY_TYPES.map((type) => {
              const isSel = activeEditorTab === type.id;
              const isOn = draft.enabledTypes.includes(type.id);
              const count = getItemCountForType(draft, type.id);

              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setActiveEditorTab(type.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSel
                      ? "bg-[#002D62] text-white shadow-2xs"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {isOn && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        isSel ? "bg-emerald-300" : "bg-emerald-500"
                      }`}
                    />
                  )}
                  <span>{type.label}</span>
                  <span
                    className={`h-5 min-w-5 px-1.5 rounded-full text-[10.5px] font-mono font-bold flex items-center justify-center ${
                      isSel
                        ? "bg-white text-[#002D62]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Notice Banner */}
        {notice && (
          <div
            className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 border shadow-2xs ${
              notice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{notice.text}</span>
          </div>
        )}

        {/* 2-Column Layout: Left White Editor Card (8 cols) + Right Metadata Stack (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (8 cols): Clean Question & Answer Editor */}
          <div className="lg:col-span-8">
            <Card className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
              {/* Editor Header + ON/OFF Switch + Add Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-base font-bold text-slate-900">
                      {currentTypeMeta.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => toggleActivityType(activeEditorTab)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        isCurrentTabEnabled
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      }`}
                    >
                      {isCurrentTabEnabled ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      <span>{isCurrentTabEnabled ? "Visible to Students" : "Hidden"}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">{currentTypeMeta.description}</p>
                </div>

                {activeEditorTab === "multiple-choice" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={addMcQuestion}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Question
                  </Button>
                )}
                {activeEditorTab === "true-false" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={addTfQuestion}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Statement
                  </Button>
                )}
                {activeEditorTab === "identification" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={addIdQuestion}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Term
                  </Button>
                )}
                {activeEditorTab === "matching" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={addMatchingPair}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Pair
                  </Button>
                )}
                {activeEditorTab === "situational" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={addSituationalCase}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Scenario
                  </Button>
                )}
              </div>

              {/* --- 1. MULTIPLE-CHOICE EDITOR --- */}
              {activeEditorTab === "multiple-choice" && (
                <div className="space-y-4">
                  {draft.multipleChoice.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F9FBFD] space-y-3">
                      <HelpCircle className="h-7 w-7 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500">
                        No multiple-choice questions added yet for this lesson.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        onClick={addMcQuestion}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add First Question
                      </Button>
                    </div>
                  ) : (
                    draft.multipleChoice.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Question {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                multipleChoice: prev.multipleChoice.filter((_, i) => i !== qIdx)
                              }))
                            }
                            className="text-xs text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Enter question text..."
                          value={q.question}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.multipleChoice];
                              list[qIdx] = { ...list[qIdx], question: e.target.value };
                              return { ...prev, multipleChoice: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/20"
                        />

                        <div className="space-y-2">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Choices (select the correct answer):
                          </span>
                          {(q.options || []).map((opt, oIdx) => {
                            const isCorrect = q.correctIndex === oIdx;
                            return (
                              <div key={oIdx} className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraft((prev) => {
                                      const list = [...prev.multipleChoice];
                                      list[qIdx] = { ...list[qIdx], correctIndex: oIdx };
                                      return { ...prev, multipleChoice: list };
                                    })
                                  }
                                  title="Mark as correct answer"
                                  className={`h-7 w-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                    isCorrect
                                      ? "bg-emerald-600 text-white"
                                      : "bg-white border border-slate-300 text-slate-500 hover:border-emerald-500"
                                  }`}
                                >
                                  {isCorrect ? <Check className="h-3.5 w-3.5" /> : String.fromCharCode(65 + oIdx)}
                                </button>
                                <input
                                  type="text"
                                  placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                  value={opt}
                                  onChange={(e) =>
                                    updateDraft((prev) => {
                                      const list = [...prev.multipleChoice];
                                      const nextOpts = [...list[qIdx].options];
                                      nextOpts[oIdx] = e.target.value;
                                      list[qIdx] = { ...list[qIdx], options: nextOpts };
                                      return { ...prev, multipleChoice: list };
                                    })
                                  }
                                  className={`flex-1 px-3 py-1.5 text-xs rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/20 ${
                                    isCorrect ? "border-emerald-400" : "border-slate-200"
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          placeholder="Optional answer explanation shown after student submits..."
                          value={q.explanation || ""}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.multipleChoice];
                              list[qIdx] = { ...list[qIdx], explanation: e.target.value };
                              return { ...prev, multipleChoice: list };
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-600"
                        />
                      </div>
                    ))
                  )}
                  {draft.multipleChoice.length > 0 && (
                    <button
                      type="button"
                      onClick={addMcQuestion}
                      className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#002D62]/40 bg-[#002D62]/[0.03] hover:bg-[#002D62] hover:text-white text-[#002D62] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Question {draft.multipleChoice.length + 1}</span>
                    </button>
                  )}
                </div>
              )}

              {/* --- 2. TRUE OR FALSE EDITOR --- */}
              {activeEditorTab === "true-false" && (
                <div className="space-y-4">
                  {draft.trueFalse.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F9FBFD] space-y-3">
                      <HelpCircle className="h-7 w-7 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500">
                        No True or False statements added yet for this lesson.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        onClick={addTfQuestion}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add First Statement
                      </Button>
                    </div>
                  ) : (
                    draft.trueFalse.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Statement {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                trueFalse: prev.trueFalse.filter((_, i) => i !== qIdx)
                              }))
                            }
                            className="text-xs text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Enter a True or False statement..."
                          value={q.statement}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.trueFalse];
                              list[qIdx] = { ...list[qIdx], statement: e.target.value };
                              return { ...prev, trueFalse: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/20"
                        />

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Correct answer:
                          </span>
                          {[true, false].map((val) => (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => {
                                  const list = [...prev.trueFalse];
                                  list[qIdx] = { ...list[qIdx], answer: val };
                                  return { ...prev, trueFalse: list };
                                })
                              }
                              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                q.answer === val
                                  ? "bg-emerald-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              {val ? "TRUE" : "FALSE"}
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          placeholder="Optional explanation..."
                          value={q.explanation || ""}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.trueFalse];
                              list[qIdx] = { ...list[qIdx], explanation: e.target.value };
                              return { ...prev, trueFalse: list };
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-600"
                        />
                      </div>
                    ))
                  )}
                  {draft.trueFalse.length > 0 && (
                    <button
                      type="button"
                      onClick={addTfQuestion}
                      className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#002D62]/40 bg-[#002D62]/[0.03] hover:bg-[#002D62] hover:text-white text-[#002D62] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Statement {draft.trueFalse.length + 1}</span>
                    </button>
                  )}
                </div>
              )}

              {/* --- 3. IDENTIFICATION EDITOR --- */}
              {activeEditorTab === "identification" && (
                <div className="space-y-4">
                  {draft.identification.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F9FBFD] space-y-3">
                      <HelpCircle className="h-7 w-7 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500">
                        No identification terms added yet for this lesson.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        onClick={addIdQuestion}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add First Term
                      </Button>
                    </div>
                  ) : (
                    draft.identification.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Identification {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                identification: prev.identification.filter((_, i) => i !== qIdx)
                              }))
                            }
                            className="text-xs text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Describe the cybercrime term, statute, or concept..."
                          value={q.prompt}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.identification];
                              list[qIdx] = { ...list[qIdx], prompt: e.target.value };
                              return { ...prev, identification: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/20"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Display answer (e.g. Republic Act No. 10175)"
                            value={q.displayAnswer || ""}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.identification];
                                const val = e.target.value;
                                const existingAcc = list[qIdx].acceptedAnswers || [];
                                list[qIdx] = {
                                  ...list[qIdx],
                                  displayAnswer: val,
                                  acceptedAnswers:
                                    existingAcc.length === 0 && val.trim() ? [val.trim().toLowerCase()] : existingAcc
                                };
                                return { ...prev, identification: list };
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-emerald-300 bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Accepted answers (comma-separated: ra 10175, 10175)"
                            value={(q.acceptedAnswers || []).join(", ")}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.identification];
                                list[qIdx] = {
                                  ...list[qIdx],
                                  acceptedAnswers: e.target.value
                                    .split(",")
                                    .map((s) => s.trim())
                                    .filter(Boolean)
                                };
                                return { ...prev, identification: list };
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Optional hint..."
                            value={q.hint || ""}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.identification];
                                list[qIdx] = { ...list[qIdx], hint: e.target.value };
                                return { ...prev, identification: list };
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-600"
                          />
                          <input
                            type="text"
                            placeholder="Optional explanation..."
                            value={q.explanation || ""}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.identification];
                                list[qIdx] = { ...list[qIdx], explanation: e.target.value };
                                return { ...prev, identification: list };
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-600"
                          />
                        </div>
                      </div>
                    ))
                  )}
                  {draft.identification.length > 0 && (
                    <button
                      type="button"
                      onClick={addIdQuestion}
                      className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#002D62]/40 bg-[#002D62]/[0.03] hover:bg-[#002D62] hover:text-white text-[#002D62] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Identification {draft.identification.length + 1}</span>
                    </button>
                  )}
                </div>
              )}

              {/* --- 4. MATCHING TYPE EDITOR --- */}
              {activeEditorTab === "matching" && (
                <div className="space-y-5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500">
                      Matching Instructions
                    </label>
                    <input
                      type="text"
                      value={draft.matching.instructions || ""}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          matching: { ...prev.matching, instructions: e.target.value }
                        }))
                      }
                      className="w-full mt-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                    />
                  </div>

                  {/* Column B Options */}
                  <div className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Column B — Definitions ({draft.matching.options.length})
                      </span>
                      <button
                        type="button"
                        onClick={addMatchingOption}
                        className="text-xs font-semibold text-[#002D62] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Option
                      </button>
                    </div>

                    {draft.matching.options.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Add definitions (A, B, C...) that students will match to Column A terms.
                      </p>
                    ) : (
                      draft.matching.options.map((opt, oIdx) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <span className="h-7 w-7 rounded-full bg-[#002D62] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                            {opt.id}
                          </span>
                          <input
                            type="text"
                            placeholder={`Definition for ${opt.id}...`}
                            value={opt.text}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const nextOpts = [...prev.matching.options];
                                nextOpts[oIdx] = { ...nextOpts[oIdx], text: e.target.value };
                                return { ...prev, matching: { ...prev.matching, options: nextOpts } };
                              })
                            }
                            className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                matching: {
                                  ...prev.matching,
                                  options: prev.matching.options.filter((_, i) => i !== oIdx)
                                }
                              }))
                            }
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Column A Pairs */}
                  <div className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Column A — Terms &amp; Answer Keys ({draft.matching.pairs.length})
                      </span>
                      <button
                        type="button"
                        onClick={addMatchingPair}
                        className="text-xs font-semibold text-[#002D62] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Pair
                      </button>
                    </div>

                    {draft.matching.pairs.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No matching pairs yet. Click &ldquo;Add Pair&rdquo; to create your first term.
                      </p>
                    ) : (
                      draft.matching.pairs.map((pair, pIdx) => (
                        <div key={pair.id} className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="text-xs font-mono text-slate-400 w-5">{pIdx + 1}.</span>
                          <input
                            type="text"
                            placeholder="Enter term or legal provision..."
                            value={pair.left}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const nextPairs = [...prev.matching.pairs];
                                nextPairs[pIdx] = { ...nextPairs[pIdx], left: e.target.value };
                                return { ...prev, matching: { ...prev.matching, pairs: nextPairs } };
                              })
                            }
                            className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-slate-500">Match:</span>
                            <select
                              value={pair.rightId}
                              onChange={(e) =>
                                updateDraft((prev) => {
                                  const nextPairs = [...prev.matching.pairs];
                                  nextPairs[pIdx] = { ...nextPairs[pIdx], rightId: e.target.value };
                                  return { ...prev, matching: { ...prev.matching, pairs: nextPairs } };
                                })
                              }
                              className="px-2.5 py-1.5 text-xs rounded-xl border border-emerald-400 bg-emerald-50 text-emerald-900 font-mono font-bold"
                            >
                              {draft.matching.options.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.id}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  matching: {
                                    ...prev.matching,
                                    pairs: prev.matching.pairs.filter((_, i) => i !== pIdx)
                                  }
                                }))
                              }
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                    <div className="pt-1 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={addMatchingPair}
                        className="flex-1 py-2 px-4 rounded-xl border border-dashed border-[#002D62]/40 bg-[#002D62]/[0.03] hover:bg-[#002D62] hover:text-white text-[#002D62] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Pair {draft.matching.pairs.length + 1}</span>
                      </button>
                      <button
                        type="button"
                        onClick={addMatchingOption}
                        className="py-2 px-4 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#002D62] hover:text-[#002D62] text-slate-600 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Definition Option</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* --- 5. SHORT SITUATIONAL ANALYSIS EDITOR --- */}
              {activeEditorTab === "situational" && (
                <div className="space-y-4">
                  {draft.situational.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F9FBFD] space-y-3">
                      <FileEdit className="h-7 w-7 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500">
                        No Present Case scenarios added yet for this lesson.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        onClick={addSituationalCase}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8.5 px-4 rounded-full gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add First Scenario
                      </Button>
                    </div>
                  ) : (
                    draft.situational.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Scenario {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                situational: prev.situational.filter((_, i) => i !== qIdx)
                              }))
                            }
                            className="text-xs text-slate-400 hover:text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <input
                            type="text"
                            placeholder="Scenario title..."
                            value={q.title || ""}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.situational];
                                list[qIdx] = { ...list[qIdx], title: e.target.value };
                                return { ...prev, situational: list };
                              })
                            }
                            className="sm:col-span-3 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold"
                          />
                          <input
                            type="number"
                            min={5}
                            max={200}
                            placeholder="Min words"
                            value={q.minWords || 15}
                            onChange={(e) =>
                              updateDraft((prev) => {
                                const list = [...prev.situational];
                                list[qIdx] = { ...list[qIdx], minWords: Number(e.target.value) || 15 };
                                return { ...prev, situational: list };
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-mono"
                          />
                        </div>

                        <textarea
                          rows={3}
                          placeholder="Describe the cybercrime incident scenario..."
                          value={q.scenario || ""}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.situational];
                              list[qIdx] = { ...list[qIdx], scenario: e.target.value };
                              return { ...prev, situational: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                        />

                        <textarea
                          rows={2}
                          placeholder="Guiding questions (one per line)..."
                          value={(q.guidingQuestions || []).join("\n")}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.situational];
                              list[qIdx] = {
                                ...list[qIdx],
                                guidingQuestions: e.target.value.split("\n")
                              };
                              return { ...prev, situational: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                        />

                        <textarea
                          rows={2}
                          placeholder="Model answer / grading rubric for faculty & post-submission feedback..."
                          value={q.modelAnswer || ""}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              const list = [...prev.situational];
                              list[qIdx] = { ...list[qIdx], modelAnswer: e.target.value };
                              return { ...prev, situational: list };
                            })
                          }
                          className="w-full p-2.5 text-xs rounded-xl border border-emerald-300 bg-white"
                        />
                      </div>
                    ))
                  )}
                  {draft.situational.length > 0 && (
                    <button
                      type="button"
                      onClick={addSituationalCase}
                      className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#002D62]/40 bg-[#002D62]/[0.03] hover:bg-[#002D62] hover:text-white text-[#002D62] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Scenario {draft.situational.length + 1}</span>
                    </button>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT COLUMN (4 cols): Stacked Minimalist White Cards (Matching Student Detail View) */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
            {/* Card 1: Assessment Summary & Publish */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-2.5">Assessment</h2>
                <div className="divide-y divide-slate-100 text-xs text-slate-700">
                  <div className="py-2 flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>
                      Active types:{" "}
                      <span className="font-semibold text-slate-900">
                        {publishedTypesInDraft.length} of 5 live
                      </span>
                    </span>
                  </div>
                  <div className="py-2 flex items-center gap-2.5">
                    <BarChart2 className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>
                      Total items:{" "}
                      <span className="font-semibold text-slate-900">
                        {totalDraftItems} ({totalDraftPoints} pts)
                      </span>
                    </span>
                  </div>
                  <div className="py-2 flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>
                      Last saved:{" "}
                      <span className="font-semibold text-slate-900">
                        {activeLesson.updatedLabel}
                      </span>
                    </span>
                  </div>
                  <div className="py-2 flex items-center gap-2.5">
                    {hasUnsavedChanges ? (
                      <>
                        <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                        <span className="text-amber-700 font-medium">Unsaved changes</span>
                      </>
                    ) : activeLesson.status === "published" ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="text-emerald-700 font-medium">Published to students</span>
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="text-slate-500">Not published yet</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveAndPublish}
                  className="w-full bg-[#002D62] hover:bg-[#001F44] text-white font-semibold text-xs h-9.5 rounded-full gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>
                    {isSaving
                      ? "Saving..."
                      : hasUnsavedChanges
                      ? "Save & Publish Changes"
                      : "Save & Publish"}
                  </span>
                </Button>

                <button
                  type="button"
                  onClick={handleClearAssessment}
                  className="w-full py-1.5 text-xs font-medium text-slate-400 hover:text-rose-600 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Clear all activities</span>
                </button>
              </div>
            </Card>

            {/* Card 2: Time Limit & Late Submission Settings */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Timing &amp; Submissions</h2>
                <Clock className="h-4 w-4 text-[#002D62]" />
              </div>

              {/* 1. Time Limit Toggle & Duration */}
              <div className="space-y-2.5 pb-3.5 border-b border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">Time Limit</div>
                    <div className="text-[10.5px] text-slate-400">
                      {Number(draft.timeLimitMinutes) > 0
                        ? `Auto-submits after ${draft.timeLimitMinutes} min${Number(draft.timeLimitMinutes) === 1 ? "" : "s"}`
                        : "Untimed (No time limit)"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        timeLimitMinutes: Number(prev.timeLimitMinutes) > 0 ? 0 : 15
                      }))
                    }
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer shrink-0 ${
                      Number(draft.timeLimitMinutes) > 0
                        ? "bg-[#002D62] text-white"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {Number(draft.timeLimitMinutes) > 0 ? "ON" : "OFF"}
                  </button>
                </div>

                {Number(draft.timeLimitMinutes) > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {[5, 10, 15, 30, 60].map((mins) => {
                        const active = Number(draft.timeLimitMinutes) === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({ ...prev, timeLimitMinutes: mins }))
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? "bg-[#002D62] text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {mins}m
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={draft.timeLimitMinutes || ""}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(240, Number(e.target.value) || 1));
                          updateDraft((prev) => ({ ...prev, timeLimitMinutes: val }));
                        }}
                        className="w-24 px-3 py-1.5 text-xs font-mono font-semibold rounded-xl border border-slate-200 bg-white text-slate-800"
                      />
                      <span className="text-xs text-slate-500">minutes</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Due Date & Time */}
              <div className="space-y-1.5 pb-3.5 border-b border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    Due Date &amp; Time
                  </label>
                  {draft.dueDate && (
                    <button
                      type="button"
                      onClick={() => updateDraft((prev) => ({ ...prev, dueDate: "" }))}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  value={draft.dueDate || ""}
                  onChange={(e) =>
                    updateDraft((prev) => ({ ...prev, dueDate: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800"
                />
                <p className="text-[10.5px] text-slate-400">
                  Leave empty to keep open with no deadline.
                </p>
              </div>

              {/* 3. Allow Late Submissions Toggle */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Allow Late Submissions
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                    {draft.allowLateSubmissions !== false
                      ? "Students can still submit past due (tagged as Late)."
                      : "Submissions automatically lock after the due date."}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((prev) => ({
                      ...prev,
                      allowLateSubmissions: prev.allowLateSubmissions === false
                    }))
                  }
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer shrink-0 ${
                    draft.allowLateSubmissions !== false
                      ? "bg-emerald-600 text-white"
                      : "bg-rose-100 text-rose-700 hover:bg-rose-200"
                  }`}
                >
                  {draft.allowLateSubmissions !== false ? "ON" : "OFF"}
                </button>
              </div>
            </Card>

            {/* Card 3: Quick Activity Visibility Toggles */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Activity Types</h2>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((prev) => ({
                      ...prev,
                      enabledTypes:
                        prev.enabledTypes.length === ALL_ACTIVITY_TYPE_IDS.length
                          ? []
                          : [...ALL_ACTIVITY_TYPE_IDS]
                    }))
                  }
                  className="text-[11px] font-semibold text-[#002D62] hover:underline cursor-pointer"
                >
                  {draft.enabledTypes.length === ALL_ACTIVITY_TYPE_IDS.length
                    ? "Hide all"
                    : "Enable all"}
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {ACTIVITY_TYPES.map((type) => {
                  const isOn = draft.enabledTypes.includes(type.id);
                  const count = getItemCountForType(draft, type.id);
                  return (
                    <div key={type.id} className="py-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveEditorTab(type.id)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="text-xs font-semibold text-slate-800 group-hover:text-[#002D62] truncate">
                          {type.label}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          {count} {count === 1 ? "item" : "items"}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleActivityType(type.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer shrink-0 ${
                          isOn
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {isOn ? "ON" : "OFF"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Card 3: 5Es Instructions */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Instructions (5Es)</h2>
              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Purpose</label>
                  <input
                    type="text"
                    value={draft.purpose || ""}
                    onChange={(e) => updateDraft((prev) => ({ ...prev, purpose: e.target.value }))}
                    className="w-full mt-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Expected Output</label>
                  <textarea
                    rows={2}
                    value={draft.expectedOutput || ""}
                    onChange={(e) =>
                      updateDraft((prev) => ({ ...prev, expectedOutput: e.target.value }))
                    }
                    className="w-full mt-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: CLEAN NEO-LMS CHAPTERS LIST & SUBMISSIONS TABLE
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Minimal Header + Pill Switcher (Chapters | Submissions) */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#002D62] tracking-tight font-serif">
              Lessons &amp; Assessments
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Create chapters and lessons, manage lock/visibility states, configure assessment activities, and grade student submissions.
            </p>
          </div>

          {topTab === "chapters" && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setChapterModal({ id: null, title: "", description: "" })}
                className="h-8.5 px-4 text-xs font-semibold rounded-full bg-[#002D62] hover:bg-[#001F44] text-white gap-1.5 shadow-2xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Chapter</span>
              </Button>

              {chapters.length > 0 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openAddLessonModal()}
                    className="h-8.5 px-3.5 text-xs font-semibold rounded-full bg-white border-slate-200/90 text-[#002D62] hover:bg-blue-50/60 gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Lesson</span>
                  </Button>

                  <button
                    type="button"
                    onClick={toggleAllSections}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {allExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>{allExpanded ? "Hide sections" : "Show sections"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode((m) => (m === "list" ? "grid" : "list"))}
                    title={viewMode === "list" ? "Switch to grid view" : "Switch to list view"}
                    className="h-8 w-8 rounded-full bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {viewMode === "list" ? (
                      <LayoutGrid className="h-4 w-4" />
                    ) : (
                      <List className="h-4 w-4" />
                    )}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Floating Rounded-Full Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-full border border-slate-200/90 shadow-xs w-fit">
            <button
              type="button"
              onClick={() => setTopTab("chapters")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                topTab === "chapters"
                  ? "bg-[#002D62] text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>Chapters</span>
              <span
                className={`h-5 min-w-5 px-1.5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                  topTab === "chapters"
                    ? "bg-white text-[#002D62]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {chapters.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTopTab("submissions")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                topTab === "submissions"
                  ? "bg-[#002D62] text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>Submissions</span>
              <span
                className={`h-5 min-w-5 px-1.5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                  pendingSituationalCount > 0
                    ? "bg-amber-500 text-white"
                    : topTab === "submissions"
                    ? "bg-white text-[#002D62]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {submissions.length}
              </span>
            </button>
          </div>

          {topTab === "chapters" && chapters.length > 0 && (
            <div className="flex items-center gap-4 text-[11.5px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5 text-slate-700" />
                <span>Not set</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-mono font-bold text-amber-600">~</span>
                <span>Draft</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5]" />
                <span>Published</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Live Notice Banner */}
      {notice && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 border shadow-2xs ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span className="font-semibold">{notice.text}</span>
        </div>
      )}

      {/* Bulk Action Bar (Edit / Sub / Lock / Unlock / Hide / Show Selected Lessons at Once) */}
      {topTab === "chapters" && selectedLessonIds.length > 0 && (() => {
        const singleSelectedLesson =
          selectedLessonIds.length === 1 ? flatLessonMap.get(selectedLessonIds[0]) : null;
        const isSingleSubLesson = Boolean(singleSelectedLesson?.parentLessonId);

        return (
          <div className="sticky top-16 z-30 px-4 py-3 rounded-2xl bg-[#002D62] text-white shadow-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-semibold">
              <span className="h-6 min-w-6 px-2 rounded-full bg-white text-[#002D62] font-mono font-bold flex items-center justify-center">
                {selectedLessonIds.length}
              </span>
              <span>
                {selectedLessonIds.length === 1
                  ? isSingleSubLesson
                    ? "sub-lesson selected"
                    : "lesson selected"
                  : "lessons selected"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={handleOpenBulkEdit}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#002D62] hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>
                  {selectedLessonIds.length === 1
                    ? isSingleSubLesson
                      ? "Edit Sub-Lesson"
                      : "Edit Lesson"
                    : "Edit Selected"}
                </span>
              </button>
              {singleSelectedLesson && !isSingleSubLesson && (
                <button
                  type="button"
                  disabled={isBulkUpdating}
                  onClick={() =>
                    openAddLessonModal(singleSelectedLesson.section_id, singleSelectedLesson.id)
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Sub</span>
                </button>
              )}
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={() => handleBulkLock(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock</span>
              </button>
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={() => handleBulkLock(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>Unlock</span>
              </button>
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={() => handleBulkHide(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Hide</span>
              </button>
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={() => handleBulkHide(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Show</span>
              </button>
              <button
                type="button"
                disabled={isBulkUpdating}
                onClick={handleBulkDeleteLessons}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/85 hover:bg-rose-600 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedLessonIds([])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-[#002D62] hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer ml-1"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          TAB 1: CHAPTER CARDS WITH EXPANDABLE LESSON ASSESSMENT TABLES
         ===================================================================== */}
      {topTab === "chapters" && (
        isLoading ? (
          <Card className="p-10 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-center text-xs text-slate-500">
            Loading course chapters and lessons...
          </Card>
        ) : chapters.length === 0 ? (
          <Card className="p-12 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-center space-y-3">
            <BookOpen className="h-9 w-9 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">No Chapters or Lessons Yet</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Click <strong>Add Chapter</strong> to create your first chapter (for example, <em>1. PRELIM</em> or <em>Chapter 1: Overview of Cybercrime</em>), then add lessons and attach your assessment activities right here.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                onClick={() => setChapterModal({ id: null, title: "", description: "" })}
                className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-9 px-5 rounded-full gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add First Chapter
              </Button>
            </div>
          </Card>
        ) : (
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 gap-4"
                : "space-y-4"
            }
          >
            {chapters.map((chapter) => {
              const expanded = isChapterExpanded(chapter.id);
              const firstLesson = chapter.lessons[0] || null;

              return (
                <Card
                  key={chapter.id}
                  className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden transition-all"
                >
                  {/* Chapter Card Header */}
                  <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-stretch gap-4">
                    <ChapterCoverThumbnail
                      index={chapter.index}
                      label={`CH ${String(chapter.index + 1).padStart(2, "0")}`}
                    />

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 py-0.5">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <h2
                              onClick={() => toggleChapter(chapter.id)}
                              className="text-base sm:text-[17px] font-bold text-slate-900 leading-snug cursor-pointer hover:text-[#002D62] transition-colors"
                            >
                              {chapter.title}
                            </h2>
                            {chapter.description && (
                              <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                                {chapter.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Edit chapter"
                              onClick={() =>
                                setChapterModal({
                                  id: chapter.id,
                                  title: chapter.rawTitle,
                                  description: chapter.description || ""
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#002D62] hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete chapter"
                              onClick={() => handleDeleteChapter(chapter)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {chapter.lessons.length === 0 ? (
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium w-fit">
                              No lessons yet
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => firstLesson && openLessonEditor(firstLesson)}
                              className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold transition-colors cursor-pointer w-fit"
                            >
                              <CircularProgressRing pct={chapter.readinessPct} />
                              <span>
                                {chapter.readinessPct}%{" "}
                                {chapter.readinessPct === 100
                                  ? "Published"
                                  : chapter.publishedLessonCount > 0
                                  ? "Manage"
                                  : "Configure"}
                              </span>
                              {chapter.readinessPct === 100 ? (
                                <Check className="h-3.5 w-3.5 text-emerald-700 stroke-[2.5]" />
                              ) : (
                                <Play className="h-3 w-3 text-slate-600" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openAddLessonModal(chapter.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:border-[#002D62] hover:text-[#002D62] text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Lesson</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleChapter(chapter.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#002D62] transition-colors cursor-pointer"
                        >
                          <span>
                            {chapter.treeRows.length}{" "}
                            {chapter.treeRows.length === 1 ? "section" : "sections"}
                          </span>
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Hierarchical Sections Table (Parent Lessons + Indented Sub-Lessons & Assessments) */}
                  {expanded && (
                    <div className="px-4 sm:px-5 pb-4">
                      {chapter.treeRows.length === 0 ? (
                        <div className="py-6 text-center space-y-2.5 border-t border-slate-100">
                          <p className="text-xs text-slate-400">
                            No lessons in this chapter yet.
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => openAddLessonModal(chapter.id)}
                            className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-8 px-4 rounded-full gap-1 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Lesson to Chapter
                          </Button>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse min-w-[680px]">
                            <thead>
                              <tr className="bg-[#F4F7FB] text-[11px] font-bold text-slate-600">
                                <th className="py-2.5 pl-4 pr-2 rounded-l-lg w-9">
                                  <input
                                    type="checkbox"
                                    title="Select all lessons in this chapter"
                                    checked={
                                      chapter.lessons.length > 0 &&
                                      chapter.lessons.every((l) => selectedLessonIds.includes(l.id))
                                    }
                                    onChange={() => toggleSelectChapterLessons(chapter)}
                                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#002D62] cursor-pointer"
                                  />
                                </th>
                                <th className="py-2.5 px-3 w-[44%]">Section</th>
                                <th className="py-2.5 px-3 text-center">Items</th>
                                <th className="py-2.5 px-3 text-center">Updated</th>
                                <th className="py-2.5 px-3 text-center">Status</th>
                                <th className="py-2.5 pl-2 pr-4 text-right rounded-r-lg">Manage</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {chapter.treeRows.map((row) => {
                                const isChild = row.depth > 0;
                                const les = row.lesson;

                                // Indented Published Assessment Activity Row
                                if (row.kind !== "lesson") {
                                  return (
                                    <tr
                                      key={row.rowId}
                                      onClick={() => openLessonEditor(les, row.activityType.id)}
                                      className={`hover:bg-[#F8FAFD] transition-colors cursor-pointer group ${
                                        les.is_hidden ? "opacity-50" : ""
                                      }`}
                                    >
                                      <td className="py-3 pl-4 pr-2" />
                                      <td className="py-3 pl-10 pr-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                          {row.kind === "activity" ? (
                                            <FileEdit className="h-4 w-4 text-slate-500 shrink-0" />
                                          ) : (
                                            <HelpCircle className="h-4 w-4 text-slate-500 shrink-0" />
                                          )}
                                          <span className="font-medium text-slate-700 group-hover:text-[#002D62] truncate">
                                            {row.activityType.title}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="py-3 px-3 text-center text-slate-600 font-medium whitespace-nowrap">
                                        {row.itemCount} {row.itemCount === 1 ? "item" : "items"}
                                      </td>
                                      <td className="py-3 px-3 text-center text-slate-500 whitespace-nowrap">
                                        {les.updatedLabel}
                                      </td>
                                      <td className="py-3 px-3 text-center">
                                        <Check className="h-4 w-4 text-emerald-500 mx-auto stroke-[2.5]" />
                                      </td>
                                      <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                                        <span className="text-[11px] font-semibold text-[#002D62] group-hover:underline">
                                          Edit Quiz
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                }

                                const isChecked = selectedLessonIds.includes(les.id);

                                // Parent Lesson or Nested Sub-Lesson
                                return (
                                  <tr
                                    key={row.rowId}
                                    onClick={() => openLessonEditor(les)}
                                    className={`transition-colors cursor-pointer group ${
                                      isChecked
                                        ? "bg-[#002D62]/[0.05]"
                                        : "hover:bg-[#F8FAFD]"
                                    } ${les.is_hidden ? "opacity-60" : ""}`}
                                  >
                                    <td
                                      className="py-3.5 pl-4 pr-2"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleSelectLesson(les.id)}
                                        aria-label={`Select ${les.title}`}
                                        className="h-3.5 w-3.5 rounded border-slate-300 accent-[#002D62] cursor-pointer"
                                      />
                                    </td>

                                    <td className={`py-3.5 pr-3 ${isChild ? "pl-10" : "pl-3"}`}>
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        {les.is_hidden ? (
                                          <EyeOff className="h-4 w-4 text-slate-400 shrink-0" />
                                        ) : les.is_locked ? (
                                          <Lock className="h-4 w-4 text-rose-500 shrink-0" />
                                        ) : (
                                          <FileText
                                            className={`h-4 w-4 shrink-0 ${
                                              isChild ? "text-slate-500" : "text-[#002D62]"
                                            }`}
                                          />
                                        )}
                                        <span
                                          className={`${
                                            isChild
                                              ? "font-medium text-slate-700"
                                              : "font-bold text-slate-900"
                                          } group-hover:text-[#002D62] transition-colors truncate`}
                                        >
                                          {les.title}
                                        </span>
                                        {les.is_hidden && (
                                          <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600 text-[10px] font-semibold shrink-0">
                                            Hidden
                                          </span>
                                        )}
                                        {les.is_locked && !les.is_hidden && (
                                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-semibold shrink-0">
                                            Locked
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    <td className="py-3.5 px-3 text-center text-slate-600 whitespace-nowrap">
                                      {les.publishedTypes.length > 0
                                        ? `${les.publishedTypes.length} quiz${
                                            les.publishedTypes.length === 1 ? "" : "zes"
                                          }`
                                        : "—"}
                                    </td>

                                    <td className="py-3.5 px-3 text-center text-slate-500 whitespace-nowrap">
                                      {les.updatedLabel}
                                    </td>

                                    <td className="py-3.5 px-3 text-center">
                                      {les.status === "published" ? (
                                        <Check className="h-4 w-4 text-emerald-500 mx-auto stroke-[2.5]" />
                                      ) : les.status === "partial" ? (
                                        <span className="font-mono font-bold text-amber-600">~</span>
                                      ) : (
                                        <ChevronRight className="h-4 w-4 text-slate-500 mx-auto group-hover:translate-x-0.5 transition-transform" />
                                      )}
                                    </td>

                                    <td
                                      className="py-3.5 pl-2 pr-4 text-right whitespace-nowrap"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          title="Add or edit assessment activities (Quiz, True/False, Identification, Matching, Present Case)"
                                          onClick={() => openLessonEditor(les)}
                                          className="px-2.5 py-1 rounded-full bg-[#002D62] hover:bg-[#001F44] text-white text-[10.5px] font-semibold inline-flex items-center gap-0.5 transition-colors cursor-pointer"
                                        >
                                          <Plus className="h-3 w-3" />
                                          <span>Assessment</span>
                                        </button>
                                        {!isChild && (
                                          <button
                                            type="button"
                                            title="Add indented sub-section under this lesson"
                                            onClick={() => openAddLessonModal(chapter.id, les.id)}
                                            className="px-2 py-1 rounded-full border border-slate-200 bg-white hover:border-[#002D62] hover:text-[#002D62] text-[10.5px] font-semibold text-slate-600 inline-flex items-center gap-0.5 transition-colors cursor-pointer mr-0.5"
                                          >
                                            <Plus className="h-3 w-3" />
                                            <span>Sub</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          disabled={row.siblingIdx === 0}
                                          title="Move up"
                                          onClick={() =>
                                            handleMoveLessonOrder(row.siblings, row.siblingIdx, -1)
                                          }
                                          className="p-1 rounded-lg text-slate-400 hover:text-[#002D62] hover:bg-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                                        >
                                          <ChevronUp className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={row.siblingIdx === row.siblings.length - 1}
                                          title="Move down"
                                          onClick={() =>
                                            handleMoveLessonOrder(row.siblings, row.siblingIdx, 1)
                                          }
                                          className="p-1 rounded-lg text-slate-400 hover:text-[#002D62] hover:bg-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                                        >
                                          <ChevronDown className="h-3.5 w-3.5" />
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
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* =====================================================================
          TAB 2: CLEAN NEO-LMS STUDENT SUBMISSIONS & GRADING TABLE
         ===================================================================== */}
      {topTab === "submissions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 bg-white p-1 rounded-full border border-slate-200 shadow-2xs">
              {[
                { id: "all", label: `All (${submissions.length})` },
                {
                  id: "pending",
                  label: `Present Case (${submissions.filter((s) => s.activityType === "situational").length})`
                },
                {
                  id: "objective",
                  label: `Auto-Graded (${submissions.filter((s) => s.activityType !== "situational").length})`
                }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubmissionFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    submissionFilter === tab.id
                      ? "bg-[#002D62] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                const list = await fetchAllStudentAttemptsForFaculty();
                setSubmissions(list || []);
                flashNotice("success", "Refreshed student submissions.");
              }}
              className="h-8 px-3.5 text-xs rounded-full bg-white border-slate-200 gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>

          <Card className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            {filteredSubmissions.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No Student Submissions Yet</div>
                <p className="text-xs text-slate-500">
                  Completed quizzes and Present Case responses will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-[#F4F7FB] border-b border-slate-200/80 text-[11.5px] font-bold text-slate-700">
                      <th className="py-3.5 pl-5 pr-3">Assessment</th>
                      <th className="py-3.5 px-3">Student</th>
                      <th className="py-3.5 px-3 text-center">Submitted</th>
                      <th className="py-3.5 px-3 text-center">Score</th>
                      <th className="py-3.5 px-3 text-center">Graded</th>
                      <th className="py-3.5 pl-3 pr-5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredSubmissions.map((sub) => {
                      const isSit = sub.activityType === "situational";
                      const typeMeta = ACTIVITY_TYPES.find((t) => t.id === sub.activityType);
                      const stamp = formatDateTime(sub.submittedAt);
                      const isExpanded = expandedSubId === sub.id;
                      const isGraded = !isSit || sub.status === "graded";
                      const subAssessmentCfg = getLessonAssessment(sub.lessonKey, sub.lessonKey, sub.lessonTitle);
                      const wasLate = isAttemptLate(sub, subAssessmentCfg);

                      return (
                        <React.Fragment key={sub.id}>
                          <tr className="hover:bg-[#F8FAFD] transition-colors">
                            <td className="py-3.5 pl-5 pr-3">
                              <div className="flex items-start gap-2.5">
                                {isSit ? (
                                  <FileEdit className="h-4 w-4 text-[#002D62] shrink-0 mt-0.5" />
                                ) : (
                                  <HelpCircle className="h-4 w-4 text-[#002D62] shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <div className="font-semibold text-[#002D62]">
                                    {sub.lessonTitle}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {typeMeta?.label || sub.activityType}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 font-medium text-slate-800">
                              {sub.studentName}
                            </td>

                            <td className="py-3.5 px-3 text-center whitespace-nowrap">
                              <div className="text-slate-700 font-medium">{stamp.date}</div>
                              {stamp.time && (
                                <div className="text-[10px] text-slate-400">{stamp.time}</div>
                              )}
                              {(wasLate || sub.timedOut) && (
                                <div className="flex items-center justify-center gap-1 mt-1">
                                  {wasLate && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-bold">
                                      Late
                                    </span>
                                  )}
                                  {sub.timedOut && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9.5px] font-bold">
                                      Time Up
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-center font-semibold text-slate-800 whitespace-nowrap">
                              {isSit ? (
                                sub.status === "graded" && sub.facultyScore !== null ? (
                                  `${sub.facultyScore}%`
                                ) : (
                                  <span className="text-amber-600 font-medium">Pending</span>
                                )
                              ) : (
                                <>
                                  <div>
                                    {sub.score}/{sub.maxScore}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-normal">
                                    {sub.percentage}%
                                  </div>
                                </>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-center">
                              {isGraded ? (
                                <Check className="h-4 w-4 text-emerald-600 mx-auto stroke-[2.5]" />
                              ) : (
                                <Clock className="h-3.5 w-3.5 text-amber-500 mx-auto" />
                              )}
                            </td>

                            <td className="py-3.5 pl-3 pr-5 text-center">
                              {isSit ? (
                                <button
                                  type="button"
                                  onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                                  className="px-3 py-1 rounded-full bg-[#002D62] hover:bg-[#001F44] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {isExpanded ? "Close" : sub.status === "graded" ? "Edit Grade" : "Grade"}
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">Auto</span>
                              )}
                            </td>
                          </tr>

                          {/* Inline Situational Grading Panel */}
                          {isSit && isExpanded && (
                            <tr className="bg-[#F9FBFD]">
                              <td colSpan={6} className="p-5 border-t border-slate-100 space-y-4">
                                <div className="space-y-2">
                                  <div className="text-[11px] font-bold text-slate-500 uppercase">
                                    Student&apos;s Written Response
                                  </div>
                                  {Object.entries(sub.answers || {}).map(([qId, text]) => (
                                    <div
                                      key={qId}
                                      className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed"
                                    >
                                      {String(text || "(No text submitted)")}
                                    </div>
                                  ))}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                                  <div className="sm:col-span-3">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                      Score (0–100)
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={gradeInputs[sub.id] ?? sub.facultyScore ?? 90}
                                      onChange={(e) =>
                                        setGradeInputs((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value
                                        }))
                                      }
                                      className="w-full mt-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-mono font-bold"
                                    />
                                  </div>
                                  <div className="sm:col-span-7">
                                    <label className="text-[11px] font-semibold text-slate-600">
                                      Faculty Feedback
                                    </label>
                                    <input
                                      type="text"
                                      placeholder="Add constructive legal / forensic feedback..."
                                      value={feedbackInputs[sub.id] ?? sub.facultyFeedback ?? ""}
                                      onChange={(e) =>
                                        setFeedbackInputs((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value
                                        }))
                                      }
                                      className="w-full mt-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleSaveSubmissionGrade(sub)}
                                      className="w-full bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold h-9 rounded-full cursor-pointer"
                                    >
                                      Save Grade
                                    </Button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =====================================================================
          CLEAN MODAL: ADD / EDIT CHAPTER
         ===================================================================== */}
      {chapterModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={() => !isSavingCourseItem && setChapterModal(null)}
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg p-6 bg-white border border-slate-200 rounded-2xl shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#002D62] font-serif">
                {chapterModal.id ? "Edit Chapter" : "Add New Chapter"}
              </h3>
              <button
                type="button"
                onClick={() => setChapterModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#002D62]">Chapter / Section Title</label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g., Chapter One: Cybercrime and Cybercrime Trends"
                  value={chapterModal.title}
                  onChange={(e) => setChapterModal((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#002D62]">Topic Description</label>
                <textarea
                  rows={4}
                  placeholder="Write a brief overview or topic description shown on the Chapter card..."
                  value={chapterModal.description || ""}
                  onChange={(e) =>
                    setChapterModal((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                />
                <p className="text-[11px] text-slate-400">
                  Displayed directly beneath the chapter title on both Faculty and Student Lessons pages.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setChapterModal(null)}
                className="h-9 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSavingCourseItem || !chapterModal.title.trim()}
                onClick={handleSaveChapter}
                className="h-9 px-5 text-xs font-semibold rounded-full bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
              >
                {isSavingCourseItem ? "Saving..." : chapterModal.id ? "Update Chapter" : "Save Chapter"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* =====================================================================
          CLEAN MODAL: ADD / EDIT LESSON
         ===================================================================== */}
      {lessonModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4"
          onClick={() => !isSavingCourseItem && setLessonModal(null)}
        >
          <Card
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden"
          >
            {/* Pinned Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-base font-bold text-[#002D62] font-serif">
                  {lessonModal.id ? "Edit Lesson" : "Add New Lesson"}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Configure the chapter, topic details, objectives, and full illustrated discussion of the topic.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLessonModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Two-Column Modal Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Chapter, Nesting & Order, Topic, Description, Objectives */}
              <div className="lg:col-span-5 space-y-3.5">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-[#002D62]">Chapter</label>
                    <select
                      value={lessonModal.section_id}
                      onChange={(e) => {
                        const nextSecId = e.target.value;
                        const nextOrd =
                          lessonsData.filter(
                            (l) => l.section_id === nextSecId && !getParentLessonId(l)
                          ).length + 1;
                        setLessonModal((prev) => ({
                          ...prev,
                          section_id: nextSecId,
                          parent_lesson_id: "",
                          sort_order: prev.id ? prev.sort_order : nextOrd
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                    >
                      <option value="">-- Select Chapter --</option>
                      {sectionsData.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#002D62]">Order</label>
                    <input
                      type="number"
                      min={1}
                      value={lessonModal.sort_order ?? 1}
                      onChange={(e) =>
                        setLessonModal((prev) => ({ ...prev, sort_order: Number(e.target.value) || 1 }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-[#002D62] rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                    />
                  </div>
                </div>

                {/* Optional Parent Lesson selector for indented sub-sections (e.g. Explore and Explain) */}
                {lessonModal.section_id && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#002D62]">
                      Nest under Lesson{" "}
                      <span className="font-normal text-slate-400">
                        (leave as Main Lesson, or pick a parent to indent inside it)
                      </span>
                    </label>
                    <select
                      value={lessonModal.parent_lesson_id || ""}
                      onChange={(e) => {
                        const nextParent = e.target.value;
                        const nextOrd =
                          lessonsData.filter(
                            (l) =>
                              l.section_id === lessonModal.section_id &&
                              (getParentLessonId(l) || "") === nextParent
                          ).length + 1;
                        setLessonModal((prev) => ({
                          ...prev,
                          parent_lesson_id: nextParent,
                          sort_order: prev.id ? prev.sort_order : nextOrd
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                    >
                      <option value="">Main Lesson (top-level inside chapter)</option>
                      {lessonsData
                        .filter(
                          (l) =>
                            l.section_id === lessonModal.section_id &&
                            !getParentLessonId(l) &&
                            l.id !== lessonModal.id
                        )
                        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                        .map((parentLes) => (
                          <option key={parentLes.id} value={parentLes.id}>
                            ↳ Sub-section of: {parentLes.title}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002D62]">Topic</label>
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g., Cybercrime and Cybercrime Trends"
                    value={lessonModal.title}
                    onChange={(e) =>
                      setLessonModal((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002D62]">
                    Topic Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Write a concise description of what this topic covers..."
                    value={lessonModal.description}
                    onChange={(e) =>
                      setLessonModal((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002D62]">
                    Topic Objectives <span className="font-normal text-slate-400">(one objective per line)</span>
                  </label>
                  <textarea
                    rows={4}
                    placeholder={"Define cybercrime and cyberspace\nIdentify the types and motivations of cybercriminals\nExplain the role of digital forensic analysis"}
                    value={lessonModal.notes || ""}
                    onChange={(e) =>
                      setLessonModal((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                  />
                </div>
              </div>

              {/* Right Column: Docs/Word-Style Discussion of the Topic, Video URL, Access Control */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
                <div className="space-y-1.5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#002D62]">
                      Discussion of the Topic
                    </label>
                    <span className="text-[10.5px] text-slate-400">
                      Docs / Word style · Supports formatting &amp; inline images
                    </span>
                  </div>
                  <TopicDiscussionEditor
                    key={lessonModal.id || "new-lesson"}
                    value={lessonModal.reading_content || ""}
                    onRegisterGetter={(fn) => {
                      discussionGetterRef.current = fn;
                    }}
                    onChange={(nextHtml) =>
                      setLessonModal((prev) => (prev ? { ...prev, reading_content: nextHtml } : prev))
                    }
                    minHeight="240px"
                    maxHeight="320px"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002D62]">
                    Video URL <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={lessonModal.video_url}
                    onChange={(e) =>
                      setLessonModal((prev) => ({ ...prev, video_url: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#002D62]/25"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(lessonModal.is_locked)}
                      onChange={(e) =>
                        setLessonModal((prev) => ({ ...prev, is_locked: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-[#002D62]"
                    />
                    <span className="text-xs font-medium text-slate-700">
                      Lock lesson <span className="text-slate-400">(visible, locked)</span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(lessonModal.is_hidden)}
                      onChange={(e) =>
                        setLessonModal((prev) => ({ ...prev, is_hidden: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-[#002D62]"
                    />
                    <span className="text-xs font-medium text-slate-700">
                      Hide lesson <span className="text-slate-400">(invisible to students)</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
            </div>

            {/* Pinned Modal Footer with Inline Error Display */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 shrink-0 space-y-2.5">
              {lessonModalError && (
                <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span className="truncate">{lessonModalError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLessonModalError(null)}
                    className="text-rose-500 hover:text-rose-800 cursor-pointer shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setLessonModal(null)}
                  className="h-9 px-4 text-xs rounded-full border-slate-200 bg-white cursor-pointer"
                >
                  Cancel
                </Button>
                {!lessonModal.id && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSavingCourseItem}
                    onClick={() => handleSaveLesson(true)}
                    className="h-9 px-4 text-xs font-semibold rounded-full border-[#002D62] text-[#002D62] bg-white hover:bg-[#002D62]/5 cursor-pointer"
                  >
                    Save &amp; Add Next Section
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingCourseItem}
                  onClick={() => handleSaveLesson(false)}
                  className="h-9 px-5 text-xs font-semibold rounded-full bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
                >
                  {isSavingCourseItem ? "Saving..." : lessonModal.id ? "Update Lesson" : "Save Lesson"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
      {/* MODAL 3: BATCH EDIT MULTIPLE SELECTED LESSONS */}
      {bulkEditModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !isBulkUpdating && setBulkEditModal(null)}
        >
          <Card
            className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-[#002D62] font-serif">
                  Edit Selected Lessons ({selectedLessonIds.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Apply batch updates below, or click any lesson to edit its full topic and discussion.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkEditModal(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Batch Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Move to Chapter</label>
                <select
                  value={bulkEditModal.section_id}
                  onChange={(e) =>
                    setBulkEditModal((prev) => ({ ...prev, section_id: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#002D62]"
                >
                  <option value="">Keep current chapter</option>
                  {sectionsData.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-3 md:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Lock Status</label>
                <select
                  value={bulkEditModal.lockAction}
                  onChange={(e) =>
                    setBulkEditModal((prev) => ({ ...prev, lockAction: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#002D62]"
                >
                  <option value="keep">Keep current</option>
                  <option value="lock">Lock all selected</option>
                  <option value="unlock">Unlock all selected</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-3 md:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Student Visibility</label>
                <select
                  value={bulkEditModal.hideAction}
                  onChange={(e) =>
                    setBulkEditModal((prev) => ({ ...prev, hideAction: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#002D62]"
                >
                  <option value="keep">Keep current</option>
                  <option value="hide">Hide all from students</option>
                  <option value="show">Show all to students</option>
                </select>
              </div>
            </div>

            {/* Individual Quick-Edit List */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Edit Individual Lesson Details
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {selectedLessonIds.map((id) => {
                  const les = flatLessonMap.get(id);
                  if (!les) return null;
                  return (
                    <div
                      key={id}
                      className="px-3 py-2 rounded-xl bg-[#F8FAFD] border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{les.title}</div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {les.sectionTitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBulkEditModal(null);
                          openEditLessonModal(les);
                        }}
                        className="px-3 py-1 rounded-full bg-[#002D62]/10 hover:bg-[#002D62] text-[#002D62] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      >
                        <Edit2 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBulkUpdating}
                onClick={() => setBulkEditModal(null)}
                className="h-9 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isBulkUpdating}
                onClick={handleSaveBulkEdit}
                className="h-9 px-5 text-xs font-semibold rounded-full bg-[#002D62] hover:bg-[#001F44] text-white cursor-pointer"
              >
                {isBulkUpdating ? "Applying..." : "Apply Batch Changes"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
