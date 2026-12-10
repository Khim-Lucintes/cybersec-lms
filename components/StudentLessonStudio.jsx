"use client";

import React, { useState, useMemo, useEffect } from "react";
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
  Flag,
  Play,
  BookOpen,
  Shield,
  Scale,
  Cpu,
  Network,
  Search,
  Plus,
  CheckCircle2,
  Send,
  Bold,
  Italic,
  ListOrdered,
  List as ListBullet,
  MessageSquare
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import LessonAssessmentActivity from "@/components/LessonAssessmentActivity";
import {
  ACTIVITY_TYPES,
  getLessonAssessment,
  getPublishedActivityTypes,
  getChapterDescriptions,
  getParentLessonId,
  getViewedLessons,
  markLessonViewed,
  getHiddenLessonsMap,
  getAssessmentAvailability,
  isAttemptLate,
  saveStudentActivityAttempt,
  evaluateSituationalResponse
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

function percentageToGrade(pct) {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return "—";
  const val = Math.round(Number(pct));
  if (val >= 96) return "1.0";
  if (val >= 92) return "1.2";
  if (val >= 88) return "1.3";
  if (val >= 84) return "1.5";
  if (val >= 80) return "1.8";
  if (val >= 75) return "2.2";
  if (val >= 60) return "2.8";
  return "3.0";
}

function formatShortDate(iso) {
  if (!iso) return "Open";
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "Open";
  }
}

function formatFullTimestamp(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
    return `${date}, ${time}`;
  } catch {
    return "—";
  }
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

function ScoreDonutRing({ pct = 0, grade = "1.0" }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const ringColor = safePct >= 75 ? "#15803d" : safePct >= 60 ? "#d97706" : "#e11d48";
  return (
    <div
      className="relative h-20 w-20 rounded-full mx-auto flex items-center justify-center"
      style={{
        background: `conic-gradient(${ringColor} ${safePct * 3.6}deg, #e2e8f0 0deg)`
      }}
    >
      <div className="h-[62px] w-[62px] rounded-full bg-white flex items-center justify-center">
        <span className="text-sm font-bold text-slate-900 font-mono">{grade}</span>
      </div>
    </div>
  );
}

export default function StudentLessonStudio({
  dynamicCourseData = { sections: [] },
  onSelectVideo,
  onSelectTab,
  allLessonAttempts = {},
  refreshTick = 0,
  userId = "guest-student",
  studentName = "Criminology Student",
  onAwardXP,
  resolveLessonRef
}) {
  // Level 1 (null) = Chapter List | Level 2 (object) = Chapter Player (Lesson or Assessment)
  const [openedDetail, setOpenedDetail] = useState(null); // { lessonId, activityType, rowTitle }
  const [activitySubTab, setActivitySubTab] = useState("instructions"); // "instructions" | "submissions"
  const [isAnswering, setIsAnswering] = useState(false); // true = Screenshot 4 Prepare Answer / Take Quiz mode
  const [showChapterMenu, setShowChapterMenu] = useState(false);

  // Freeform situational answer drafts (keyed by vignette id)
  const [freeformDrafts, setFreeformDrafts] = useState({});
  const [isSubmittingFreeform, setIsSubmittingFreeform] = useState(false);

  const [viewMode, setViewMode] = useState("list"); // "list" | "grid"
  const [expandedChapters, setExpandedChapters] = useState({});
  const [allExpanded, setAllExpanded] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setClockNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Build chapters strictly from live Supabase course_sections & course_lessons
  const chapters = useMemo(() => {
    void refreshTick;
    const dbSections = Array.isArray(dynamicCourseData?.sections)
      ? dynamicCourseData.sections
      : [];
    const localChapterDescs = getChapterDescriptions();
    const viewedMap = getViewedLessons(userId);
    const hiddenMap = getHiddenLessonsMap();

    return dbSections.map((sec, idx) => {
      const allLessons = [...(sec.lessons || [])]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((les) => {
          const parentLessonId = getParentLessonId(les);
          const isHidden = Boolean(les.is_hidden) || Boolean(hiddenMap[les.id]);
          return {
            key: les.id,
            id: les.id,
            parentLessonId,
            is_hidden: isHidden,
            lessonRef: resolveLessonRef ? resolveLessonRef(les) : les.id,
            title: les.title,
            description: les.description || "",
            reading_content: les.reading_content || "",
            notes: les.notes || "",
            video_url: les.video_url || "",
            sort_order: les.sort_order ?? 0,
            is_locked: Boolean(les.is_locked),
            sectionTitle: sec.title
          };
        });

      const hiddenIdSet = new Set(allLessons.filter((l) => l.is_hidden).map((l) => l.id));
      const lessons = allLessons.filter(
        (l) => !l.is_hidden && (!l.parentLessonId || !hiddenIdSet.has(l.parentLessonId))
      );

      const lessonIdSet = new Set(lessons.map((l) => l.id));
      const parentLessons = lessons.filter(
        (l) => !l.parentLessonId || !lessonIdSet.has(l.parentLessonId)
      );
      const childrenByParentId = new Map();
      lessons.forEach((l) => {
        if (l.parentLessonId && lessonIdSet.has(l.parentLessonId)) {
          if (!childrenByParentId.has(l.parentLessonId)) {
            childrenByParentId.set(l.parentLessonId, []);
          }
          childrenByParentId.get(l.parentLessonId).push(l);
        }
      });

      const rows = [];
      let totalTrackable = 0;
      let completedTrackable = 0;

      const pushLessonAndActivities = (les, depth = 0) => {
        const cfg = getLessonAssessment(les.id, les.lessonRef, les.title);
        const publishedTypes = getPublishedActivityTypes(cfg);
        const attMap = allLessonAttempts[les.key] || {};
        const isViewed = Boolean(viewedMap[les.id]);
        const doneForLesson = publishedTypes.filter((t) => Boolean(attMap[t.id])).length;

        totalTrackable += 1;
        if (isViewed || (publishedTypes.length > 0 && doneForLesson === publishedTypes.length)) {
          completedTrackable += 1;
        }

        rows.push({
          rowId: `${les.key}:overview`,
          kind: "lesson",
          depth,
          lesson: les,
          activityType: null,
          title: les.title,
          subtitle: les.video_url ? "Video Lesson" : "Lesson",
          submitted: null,
          scoreText: "",
          updatedText: "",
          status: les.is_locked
            ? "locked"
            : isViewed || (publishedTypes.length > 0 && doneForLesson === publishedTypes.length)
            ? "completed"
            : doneForLesson > 0
            ? "partial"
            : "available"
        });

        if (depth === 0) {
          const subLessons = childrenByParentId.get(les.id) || [];
          subLessons.forEach((subLes) => {
            pushLessonAndActivities(subLes, 1);
          });
        }

        publishedTypes.forEach((type) => {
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

          totalTrackable += 1;
          let submittedState = "none";
          let scoreText = "";
          let status = les.is_locked ? "locked" : "available";

          if (att) {
            submittedState = "yes";
            if (isSit) {
              if (att.status === "graded" && att.facultyScore !== null && att.facultyScore !== undefined) {
                scoreText = `${Math.round(Number(att.facultyScore))}/100`;
                status = "completed";
                completedTrackable += 1;
              } else {
                scoreText = "Pending";
                status = "partial";
                completedTrackable += 0.5;
              }
            } else {
              const sc = Number(att.score ?? 0);
              const mx = Number(att.maxScore ?? maxPts) || maxPts;
              scoreText = `${sc}/${mx}`;
              status = "completed";
              completedTrackable += 1;
            }
          } else if (isSit) {
            submittedState = "flag";
          }

          rows.push({
            rowId: `${les.key}:${type.id}`,
            kind: isSit ? "activity" : "quiz",
            depth: 1,
            lesson: les,
            activityType: type.id,
            activityTypeMeta: type,
            title: type.title,
            subtitle: type.description,
            submitted: submittedState,
            scoreText,
            updatedText: cfg.dueDate ? formatShortDate(cfg.dueDate) : "—",
            status
          });
        });
      };

      parentLessons.forEach((parentLes) => {
        pushLessonAndActivities(parentLes, 0);
      });

      const isLocked = lessons.length > 0 && lessons.every((les) => Boolean(les.is_locked));
      const progressPct =
        totalTrackable > 0 ? Math.round((completedTrackable / totalTrackable) * 100) : 0;

      const nextTargetRow =
        rows.find((r) => !r.lesson.is_locked && r.status !== "completed") ||
        rows.find((r) => !r.lesson.is_locked) ||
        null;

      return {
        id: sec.id,
        index: idx,
        title: /^\d+\./.test((sec.title || "").trim()) ? sec.title : `${idx + 1}. ${sec.title}`,
        rawTitle: sec.title,
        description: sec.description || localChapterDescs[sec.id] || "",
        lessons,
        rows,
        isLocked,
        progressPct,
        nextTargetRow,
        allLessonsHidden: allLessons.length > 0 && lessons.length === 0
      };
    }).filter((c) => !c.allLessonsHidden);
  }, [dynamicCourseData, allLessonAttempts, refreshTick, resolveLessonRef, userId]);

  const liveLessonById = useMemo(() => {
    const map = new Map();
    chapters.forEach((chap) => {
      chap.lessons.forEach((les) => map.set(les.id, les));
    });
    return map;
  }, [chapters]);

  const firstUnlockedId = useMemo(
    () => chapters.find((c) => !c.isLocked)?.id || chapters[0]?.id || null,
    [chapters]
  );

  const isChapterExpanded = (chapterId) => {
    if (Object.prototype.hasOwnProperty.call(expandedChapters, chapterId)) {
      return Boolean(expandedChapters[chapterId]);
    }
    return allExpanded || chapterId === firstUnlockedId;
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
      updated[c.id] = next && !c.isLocked;
    });
    setExpandedChapters(updated);
  };

  const openDetailRow = (row) => {
    if (!row || row.lesson.is_locked) return;
    if (row.kind === "lesson") {
      markLessonViewed(userId, row.lesson.id);
    }
    onSelectVideo?.(row.lesson.id);
    onSelectTab?.("overview");
    setActivitySubTab("instructions");
    setIsAnswering(false);
    setShowChapterMenu(false);
    setOpenedDetail({
      lessonId: row.lesson.id,
      activityType: row.activityType || null,
      rowTitle: row.title
    });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // =========================================================================
  // LEVEL 2: UNIFIED CHAPTER PLAYER (Previous | Chapter Title | [TOC] Continue >)
  // =========================================================================
  const activeDetailLesson = openedDetail ? liveLessonById.get(openedDetail.lessonId) : null;

  if (openedDetail && activeDetailLesson) {
    const les = activeDetailLesson;
    const focusedTypeId = openedDetail.activityType;
    const focusedTypeMeta = focusedTypeId
      ? ACTIVITY_TYPES.find((t) => t.id === focusedTypeId) || null
      : null;

    const parentChapter = chapters.find((c) => c.lessons.some((l) => l.id === les.id));
    const chapterRows = parentChapter?.rows || [];
    const currentRowId = focusedTypeId ? `${les.key}:${focusedTypeId}` : `${les.key}:overview`;
    const currentRowIdx = chapterRows.findIndex((r) => r.rowId === currentRowId);

    const prevChapterRow =
      currentRowIdx > 0
        ? [...chapterRows.slice(0, currentRowIdx)].reverse().find((r) => !r.lesson.is_locked) || null
        : null;
    const nextChapterRow =
      currentRowIdx >= 0
        ? chapterRows.slice(currentRowIdx + 1).find((r) => !r.lesson.is_locked) || null
        : null;

    // Shared Top Chapter Navigation Bar (Exact NEO-LMS POV Header in Navy Blue #002D62)
    const renderTopChapterNavBar = () => (
      <div className="relative flex items-center justify-between gap-3 pb-1">
        {/* Left: < Previous pill (or < Lessons if on first section) */}
        <div className="flex items-center min-w-[110px]">
          {prevChapterRow ? (
            <button
              type="button"
              onClick={() => openDetailRow(prevChapterRow)}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpenedDetail(null);
                setIsAnswering(false);
                setShowChapterMenu(false);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-[#002D62] text-[#002D62] text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Lessons</span>
            </button>
          )}
        </div>

        {/* Center: Bold Chapter Title */}
        <div className="text-center min-w-0 flex-1 px-2">
          <div className="text-sm sm:text-base font-bold text-[#002D62] font-serif truncate">
            {parentChapter?.rawTitle || les.sectionTitle}
          </div>
        </div>

        {/* Right: Circular Chapter Outline Icon + Continue > pill */}
        <div className="flex items-center justify-end gap-2 min-w-[110px]">
          <button
            type="button"
            title="Chapter sections outline"
            onClick={() => setShowChapterMenu((v) => !v)}
            className={`h-8.5 w-8.5 rounded-full border flex items-center justify-center transition-colors cursor-pointer shadow-2xs ${
              showChapterMenu
                ? "bg-[#002D62] text-white border-[#002D62]"
                : "bg-white text-slate-700 border-slate-200 hover:border-[#002D62] hover:text-[#002D62]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
          </button>

          {nextChapterRow ? (
            <button
              type="button"
              onClick={() => openDetailRow(nextChapterRow)}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>Continue</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpenedDetail(null);
                setIsAnswering(false);
                setShowChapterMenu(false);
              }}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>Finish</span>
              <Check className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Dropdown Chapter Sections Outline Popover */}
        {showChapterMenu && (
          <div className="absolute right-0 top-11 z-40 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#F4F7FB] border-b border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#002D62] truncate">
                {parentChapter?.rawTitle || les.sectionTitle}
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpenedDetail(null);
                  setShowChapterMenu(false);
                }}
                className="text-[11px] font-semibold text-[#002D62] hover:underline shrink-0 cursor-pointer"
              >
                All Chapters
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {chapterRows.map((row) => {
                const isCur = row.rowId === currentRowId;
                const isChild = row.depth > 0;
                return (
                  <button
                    key={row.rowId}
                    type="button"
                    disabled={row.lesson.is_locked}
                    onClick={() => openDetailRow(row)}
                    className={`w-full text-left py-2.5 pr-3 text-xs flex items-center justify-between gap-2 transition-colors ${
                      isChild ? "pl-8" : "pl-4"
                    } ${
                      isCur
                        ? "bg-[#002D62]/[0.07] text-[#002D62] font-bold"
                        : row.lesson.is_locked
                        ? "opacity-45 cursor-not-allowed text-slate-400"
                        : "text-slate-700 hover:bg-slate-50 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {row.kind === "lesson" ? (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      ) : row.kind === "activity" ? (
                        <FileEdit className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      ) : (
                        <HelpCircle className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )}
                      <span className="truncate">{row.title}</span>
                    </div>
                    {row.status === "completed" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 stroke-[2.5]" />
                    ) : row.lesson.is_locked ? (
                      <Lock className="h-3 w-3 text-slate-400 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );

    // =========================================================================
    // CASE A: PURE LESSON / SUB-LESSON PAGE (Screenshot 1 Style in Navy Blue)
    // =========================================================================
    if (!focusedTypeMeta) {
      let embedUrl = null;
      const rawUrl = les.video_url?.trim();
      if (rawUrl) {
        if (rawUrl.includes("youtube.com/watch?v=")) {
          embedUrl = rawUrl.replace("watch?v=", "embed/").split("&")[0];
        } else if (rawUrl.includes("youtu.be/")) {
          embedUrl = rawUrl.replace("youtu.be/", "youtube.com/embed/").split("?")[0];
        } else {
          embedUrl = rawUrl;
        }
      }

      const hasDescription = Boolean(les.description && les.description.trim());
      const objectiveLines = (les.notes || "")
        .split("\n")
        .map((line) => line.replace(/^[\s•\-*\d.)]+/, "").trim())
        .filter(Boolean);
      const hasObjectives = objectiveLines.length > 0;
      const discussionBlocks = (les.reading_content || "")
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean);
      const hasDiscussion = discussionBlocks.length > 0;

      return (
        <div className="space-y-4">
          {renderTopChapterNavBar()}

          <h1 className="text-lg sm:text-xl font-bold text-[#002D62] tracking-tight font-serif">
            {les.title}
          </h1>

          {/* Optional Video Lecture Embed */}
          {embedUrl && (
            <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-xs border border-slate-200/80">
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {/* Clean Full-Width Lesson Card: Topic, Topic Description, 2-Column Objectives & Discussion */}
          <Card className="p-6 sm:p-8 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-6">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Topic
              </div>
              <h2 className="text-lg font-bold text-[#002D62] font-serif leading-snug">
                {les.title}
              </h2>
            </div>

            {hasDescription && (
              <div className="pt-5 border-t border-slate-100 space-y-2">
                <h3 className="text-sm font-bold text-[#002D62]">Topic Description</h3>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                  {les.description}
                </p>
              </div>
            )}

            {(hasObjectives || hasDiscussion) && (
              <div
                className={`pt-5 border-t border-slate-100 grid grid-cols-1 ${
                  hasObjectives && hasDiscussion ? "md:grid-cols-2 gap-8" : ""
                }`}
              >
                {hasObjectives && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#002D62]">Topic Objectives</h3>
                    <ul className="space-y-2.5">
                      {objectiveLines.map((obj, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#002D62] shrink-0 mt-1" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {hasDiscussion && (
                  <div
                    className={`space-y-3 ${
                      hasObjectives ? "md:border-l md:border-slate-100 md:pl-8" : ""
                    }`}
                  >
                    <h3 className="text-sm font-bold text-[#002D62]">Discussion of the Topic</h3>
                    <div
                      className={`text-sm sm:text-[15px] text-slate-700 leading-relaxed ${
                        !hasObjectives && discussionBlocks.length > 3
                          ? "md:columns-2 md:gap-8 space-y-2.5"
                          : "space-y-2.5"
                      }`}
                    >
                      {discussionBlocks.map((block, idx) => (
                        <p key={idx} className="break-inside-avoid">
                          {block}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!hasDescription && !hasObjectives && !hasDiscussion && (
              <div className="pt-5 border-t border-slate-100 py-4 text-center space-y-1.5">
                <BookOpen className="h-7 w-7 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">Lesson content coming soon</p>
                <p className="text-xs text-slate-500">
                  Your instructor has not added the topic description, objectives, or discussion yet.
                </p>
              </div>
            )}
          </Card>
        </div>
      );
    }

    // =========================================================================
    // CASE B: ASSESSMENT ACTIVITY PAGE (Screenshots 2, 3 & 4 Style in Navy Blue)
    // =========================================================================
    const cfg = getLessonAssessment(les.id, les.lessonRef, les.title);
    const avail = getAssessmentAvailability(cfg, clockNow);
    const attMap = allLessonAttempts[les.key] || {};
    const attempt = attMap[focusedTypeId] || null;
    const attemptIsLate = isAttemptLate(attempt, cfg);
    const isSit = focusedTypeId === "situational";

    const maxPoints =
      focusedTypeId === "multiple-choice"
        ? (cfg.multipleChoice || []).length
        : focusedTypeId === "true-false"
        ? (cfg.trueFalse || []).length
        : focusedTypeId === "identification"
        ? (cfg.identification || []).length
        : focusedTypeId === "matching"
        ? (cfg.matching?.pairs || []).length
        : 100;

    let gradedPct = null;
    let scoreFraction = `0/${maxPoints}`;
    if (attempt) {
      if (isSit) {
        if (attempt.status === "graded" && attempt.facultyScore !== null && attempt.facultyScore !== undefined) {
          gradedPct = Math.round(Number(attempt.facultyScore));
          scoreFraction = `${gradedPct}/100`;
        }
      } else {
        const sc = Number(attempt.score ?? 0);
        const mx = Number(attempt.maxScore ?? maxPoints) || maxPoints;
        gradedPct = mx > 0 ? Math.round((sc / mx) * 100) : 0;
        scoreFraction = `${sc}/${mx}`;
      }
    }

    const sitQuestions = cfg.situational || [];

    const openPrepareAnswer = () => {
      if (avail.isClosed) return;
      if (isSit) {
        const prefill = {};
        sitQuestions.forEach((q) => {
          prefill[q.id] = attempt?.answers?.[q.id] || freeformDrafts[q.id] || "";
        });
        setFreeformDrafts(prefill);
      }
      setIsAnswering(true);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    const insertFormatting = (qId, prefix, suffix = "") => {
      setFreeformDrafts((prev) => {
        const cur = prev[qId] || "";
        return { ...prev, [qId]: `${cur}${cur && !cur.endsWith("\n") && prefix.startsWith("\n") ? "" : ""}${prefix}${suffix}` };
      });
    };

    const handleSubmitFreeform = async () => {
      if (sitQuestions.length === 0 || avail.isClosed) return;
      setIsSubmittingFreeform(true);
      try {
        const liveAvail = getAssessmentAvailability(cfg, Date.now());
        let totalWords = 0;
        let conceptsHit = 0;
        let conceptsTotal = 0;
        sitQuestions.forEach((q) => {
          const text = freeformDrafts[q.id] || "";
          const ev = evaluateSituationalResponse(text, q.keyConcepts || []);
          totalWords += ev.wordCount;
          conceptsHit += ev.coveredCount;
          conceptsTotal += ev.totalConcepts;
        });

        const pctEstimate =
          conceptsTotal > 0 ? Math.round((conceptsHit / conceptsTotal) * 100) : totalWords > 0 ? 100 : 0;

        const { isFirstCompletion } = await saveStudentActivityAttempt({
          userId,
          studentName,
          lessonKey: les.key,
          lessonTitle: les.title,
          activityType: "situational",
          answers: freeformDrafts,
          score: conceptsHit,
          maxScore: Math.max(conceptsTotal, 1),
          percentage: pctEstimate,
          status: "submitted",
          isLate: liveAvail.isPastDue
        });

        if (isFirstCompletion && onAwardXP) {
          onAwardXP(focusedTypeMeta.xpReward || 25);
        }

        setIsAnswering(false);
        setActivitySubTab("submissions");
      } finally {
        setIsSubmittingFreeform(false);
      }
    };

    // -------------------------------------------------------------------------
    // SCREENSHOT 4: DISTRACTION-FREE "PREPARE ANSWER / TAKE QUIZ" WORKSPACE
    // -------------------------------------------------------------------------
    if (isAnswering) {
      return (
        <div className="space-y-5">
          {/* Header: Prepare answer for ... + X Cancel pill */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-lg sm:text-xl font-bold text-[#002D62] tracking-tight font-serif">
              {isSit
                ? `Prepare answer for ${focusedTypeMeta.title}`
                : `${focusedTypeMeta.title} — ${les.title}`}
            </h1>
            <button
              type="button"
              onClick={() => setIsAnswering(false)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 shadow-2xs transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          </div>

          {isSit ? (
            <div className="space-y-5">
              {avail.isPastDue && avail.allowLateSubmissions && (
                <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    Past due ({formatFullTimestamp(avail.dueDate)}) — Late submissions are allowed and will be marked as <strong>Late</strong>.
                  </span>
                </div>
              )}
              {/* Scenario & Guiding Questions */}
              {sitQuestions.map((q, qIdx) => {
                const draftText = freeformDrafts[q.id] || "";
                const wordCount = draftText.trim().split(/\s+/).filter(Boolean).length;
                const minWords = q.minWords || 15;

                return (
                  <Card
                    key={q.id}
                    className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4"
                  >
                    <div className="space-y-2">
                      {q.title && (
                        <h2 className="text-sm font-bold text-[#002D62]">
                          {sitQuestions.length > 1 ? `Scenario ${qIdx + 1}: ` : ""}
                          {q.title}
                        </h2>
                      )}
                      {q.scenario && (
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {q.scenario}
                        </p>
                      )}
                      {Array.isArray(q.guidingQuestions) && q.guidingQuestions.filter(Boolean).length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <div className="text-xs font-semibold text-slate-600">
                            Answer the following questions:
                          </div>
                          {q.guidingQuestions
                            .filter((line) => line && line.trim())
                            .map((gq, gIdx) => (
                              <div key={gIdx} className="text-sm text-slate-800">
                                {gIdx + 1}) {gq}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Your Answer Clean Editor Box */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#002D62]">Your answer</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Enter your written response below (minimum {minWords} words recommended), then click Submit Answer.
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#002D62]/20">
                        {/* Clean Minimal Formatting Toolbar */}
                        <div className="px-3 py-2 bg-[#F8FAFC] border-b border-slate-200/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Bold text"
                              onClick={() => insertFormatting(q.id, "**", "**")}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-[#002D62] cursor-pointer"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Italic text"
                              onClick={() => insertFormatting(q.id, "_", "_")}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-[#002D62] cursor-pointer"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Bullet point"
                              onClick={() => insertFormatting(q.id, "\n• ")}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-[#002D62] cursor-pointer"
                            >
                              <ListBullet className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Numbered point"
                              onClick={() => insertFormatting(q.id, "\n1. ")}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-[#002D62] cursor-pointer"
                            >
                              <ListOrdered className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              wordCount >= minWords ? "text-emerald-700" : "text-slate-400"
                            }`}
                          >
                            {wordCount} {wordCount === 1 ? "word" : "words"}
                          </span>
                        </div>

                        <textarea
                          rows={8}
                          placeholder="Write your analysis and legal/forensic justification here..."
                          value={draftText}
                          onChange={(e) =>
                            setFreeformDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          className="w-full p-4 text-sm text-slate-800 leading-relaxed focus:outline-none resize-y"
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAnswering(false)}
                  className="h-9 px-4 text-xs rounded-full border-slate-200 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    isSubmittingFreeform ||
                    sitQuestions.every((q) => !(freeformDrafts[q.id] || "").trim())
                  }
                  onClick={handleSubmitFreeform}
                  className="h-9 px-6 text-xs font-bold rounded-full bg-[#002D62] hover:bg-[#001F44] text-white gap-1.5 shadow-xs cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmittingFreeform ? "Submitting..." : "Save & Submit Answer"}</span>
                </Button>
              </div>
            </div>
          ) : (
            /* Objective Quiz Interactive Workspace */
            <LessonAssessmentActivity
              key={`answering:${userId}:${les.key}:${focusedTypeId}`}
              lessonKey={les.key}
              lessonId={les.id}
              lessonRef={les.lessonRef}
              lessonTitle={les.title}
              initialActivityType={focusedTypeId}
              userId={userId}
              studentName={studentName}
              onAwardXP={onAwardXP}
              onDone={() => {
                setIsAnswering(false);
                setActivitySubTab("submissions");
              }}
            />
          )}
        </div>
      );
    }

    // -------------------------------------------------------------------------
    // SCREENSHOTS 2 & 3: INSTRUCTIONS | SUBMISSIONS + RIGHT SCORE RING CARDS
    // -------------------------------------------------------------------------
    return (
      <div className="space-y-4">
        {renderTopChapterNavBar()}

        <div className="space-y-3">
          <h1 className="text-lg sm:text-xl font-bold text-[#002D62] tracking-tight font-serif">
            {focusedTypeMeta.title}
          </h1>

          {/* Floating Rounded-Full Pill Bar: Instructions | Submissions */}
          <div className="inline-flex items-center gap-1 bg-white p-1.5 rounded-full border border-slate-200/90 shadow-xs w-fit">
            <button
              type="button"
              onClick={() => setActivitySubTab("instructions")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activitySubTab === "instructions"
                  ? "bg-[#002D62] text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Instructions
            </button>

            <button
              type="button"
              onClick={() => setActivitySubTab("submissions")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activitySubTab === "submissions"
                  ? "bg-[#002D62] text-white shadow-2xs"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Submissions
            </button>
          </div>
        </div>

        {/* 2-Column Assessment Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (8 cols): Instructions OR Submissions Card */}
          <div className="lg:col-span-8">
            {activitySubTab === "instructions" ? (
              <Card className="p-6 sm:p-7 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#002D62]">Instructions</h2>

                  {isSit && sitQuestions.length > 0 ? (
                    <div className="space-y-4">
                      {sitQuestions.map((q, qIdx) => (
                        <div key={q.id} className="space-y-2">
                          {q.title && (
                            <div className="text-sm font-semibold text-slate-900">
                              {sitQuestions.length > 1 ? `${qIdx + 1}. ` : ""}
                              {q.title}
                            </div>
                          )}
                          {q.scenario && (
                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {q.scenario}
                            </p>
                          )}
                          {Array.isArray(q.guidingQuestions) &&
                            q.guidingQuestions.filter(Boolean).length > 0 && (
                              <div className="pt-1 space-y-1.5">
                                <div className="text-xs font-semibold text-slate-500">
                                  Answer the following questions:
                                </div>
                                {q.guidingQuestions
                                  .filter((line) => line && line.trim())
                                  .map((gq, gIdx) => (
                                    <div key={gIdx} className="text-sm text-slate-800">
                                      {gIdx + 1}) {gq}
                                    </div>
                                  ))}
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {focusedTypeMeta.description}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        <span className="font-semibold text-slate-800">Lesson:</span> {les.title}
                        <br />
                        <span className="font-semibold text-slate-800">Items:</span> {maxPoints}{" "}
                        {maxPoints === 1 ? "question" : "questions"}
                      </p>
                      {cfg.purpose && (
                        <p className="text-xs text-slate-500 leading-relaxed pt-1">
                          {cfg.purpose}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Primary Action Button: + Prepare answer / Start Quiz */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {avail.isClosed ? (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Submissions closed — past due date</span>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={openPrepareAnswer}
                      className="bg-[#002D62] hover:bg-[#001F44] text-white font-semibold text-xs h-9.5 px-5 rounded-full gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        {isSit
                          ? attempt
                            ? "Prepare another answer"
                            : "Prepare answer"
                          : attempt
                          ? "Retake quiz"
                          : "Start quiz"}
                      </span>
                    </Button>
                  )}

                  {avail.isPastDue && avail.allowLateSubmissions && (
                    <span className="text-xs font-medium text-amber-700 inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Past due — late submissions accepted
                    </span>
                  )}
                </div>
              </Card>
            ) : (
              /* SUBMISSIONS TAB (Screenshot 3 Style) */
              <Card className="p-6 sm:p-7 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-5">
                <h2 className="text-base font-bold text-[#002D62]">Submissions</h2>

                {!attempt ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-slate-500">You have not submitted an answer yet.</p>
                    {avail.isClosed ? (
                      <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        <Lock className="h-3.5 w-3.5" />
                        <span>Submissions closed</span>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={openPrepareAnswer}
                        className="bg-[#002D62] hover:bg-[#001F44] text-white font-semibold text-xs h-9 px-5 rounded-full gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isSit ? "Prepare answer" : "Start quiz"}</span>
                      </Button>
                    )}
                  </div>
                ) : isSit ? (
                  <div className="space-y-5">
                    {sitQuestions.map((q, qIdx) => (
                      <div key={q.id} className="space-y-2">
                        {q.title && (
                          <div className="text-sm font-bold text-slate-900">
                            {sitQuestions.length > 1 ? `${qIdx + 1}. ` : ""}
                            {q.title}
                          </div>
                        )}
                        <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap p-4 rounded-xl bg-[#FAFBFD] border border-slate-200/80">
                          {attempt.answers?.[q.id] || "(No written text)"}
                        </div>
                      </div>
                    ))}

                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={openPrepareAnswer}
                        className="h-8.5 px-4 text-xs font-semibold text-[#002D62] border-slate-200 rounded-full cursor-pointer"
                      >
                        Edit / Submit another answer
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-[#002D62]">
                          Latest Quiz Submission
                        </div>
                        <div className="text-xs text-slate-500">
                          Submitted {formatFullTimestamp(attempt.submittedAt)}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-base font-bold text-emerald-700">
                          {scoreFraction} ({gradedPct}%)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Grade: {percentageToGrade(gradedPct)}
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={openPrepareAnswer}
                      className="h-8.5 px-4 text-xs font-semibold text-[#002D62] border-slate-200 rounded-full cursor-pointer"
                    >
                      Review Answers / Retake Quiz
                    </Button>
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* RIGHT COLUMN (4 cols): Assessment / Score Donut Ring / Submission / Comments */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
            {/* 1. Assessment Card */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
              <h2 className="text-sm font-bold text-[#002D62] mb-3">Assessment</h2>
              <div className="divide-y divide-slate-100 text-xs text-slate-700">
                <div className="py-2.5 flex items-center gap-2.5">
                  {isSit ? (
                    <FileEdit className="h-4 w-4 text-slate-400 shrink-0" />
                  ) : (
                    <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                  <span>
                    Type: <span className="font-medium text-slate-900">{focusedTypeMeta.label}</span>
                  </span>
                </div>

                <div className="py-2.5 flex items-center gap-2.5">
                  <BarChart2 className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>
                    Max score: <span className="font-medium text-slate-900">{maxPoints}</span>
                  </span>
                </div>

                <div className="py-2.5 flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>
                    Time limit:{" "}
                    <span className="font-medium text-slate-900">
                      {avail.hasTimeLimit
                        ? `${avail.timeLimitMinutes} min${avail.timeLimitMinutes === 1 ? "" : "s"}`
                        : "No limit"}
                    </span>
                  </span>
                </div>

                {avail.hasDueDate && (
                  <div className="py-2.5 flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>
                      Due:{" "}
                      <span
                        className={`font-medium ${
                          avail.isPastDue ? "text-rose-600 font-semibold" : "text-slate-900"
                        }`}
                      >
                        {formatFullTimestamp(avail.dueDate)}
                      </span>
                    </span>
                  </div>
                )}

                <div className="py-2.5 flex items-center gap-2.5">
                  {avail.isClosed ? (
                    <>
                      <Lock className="h-4 w-4 text-rose-500 shrink-0" />
                      <span className="text-rose-600 font-medium">Submissions closed</span>
                    </>
                  ) : avail.isPastDue ? (
                    <>
                      <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                      <span className="text-amber-700 font-medium">Past due (Late allowed)</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Submissions are open</span>
                    </>
                  )}
                </div>
              </div>
            </Card>

            {/* 2. Score Card with Large Green Circular Grade Ring (Screenshots 2 & 3) */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3">
              <h2 className="text-sm font-bold text-[#002D62]">Score</h2>

              {!attempt ? (
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500">Your latest submission is used</p>
                  <div className="pt-1 flex items-center gap-2 text-xs text-slate-700">
                    <X className="h-4 w-4 text-slate-600 shrink-0" />
                    <span>Nothing submitted yet</span>
                  </div>
                </div>
              ) : gradedPct !== null ? (
                <div className="py-1 text-center space-y-2.5">
                  <ScoreDonutRing pct={gradedPct} grade={percentageToGrade(gradedPct)} />
                  <div className="text-xs font-semibold text-slate-700">
                    {scoreFraction} ({gradedPct}%)
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500">Submitted and awaiting evaluation</p>
                  <div className="pt-1 flex items-center gap-2 text-xs text-amber-700 font-medium">
                    <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    <span>Pending faculty grading</span>
                  </div>
                </div>
              )}
            </Card>

            {/* 3. Submission Card */}
            <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#002D62]">Submission</h2>
                {attempt && (
                  <button
                    type="button"
                    onClick={() => setActivitySubTab("submissions")}
                    className="text-[11px] font-semibold text-[#002D62] hover:underline cursor-pointer"
                  >
                    details
                  </button>
                )}
              </div>
              <div className="space-y-1.5 text-xs text-slate-700 pt-0.5">
                {attempt?.submittedAt && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>
                      Submitted:{" "}
                      <span className="font-medium text-slate-900">
                        {formatFullTimestamp(attempt.submittedAt)}
                      </span>
                    </span>
                    {attemptIsLate && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        Late
                      </span>
                    )}
                  </div>
                )}
                <div>
                  Attempts: <span className="font-semibold text-slate-900">{attempt ? 1 : 0}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>Allow late submissions:</span>
                  {avail.allowLateSubmissions ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5]" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-rose-500 stroke-[2.5]" />
                  )}
                </div>
              </div>
            </Card>

            {/* 4. Comments / Faculty Feedback Card (shown when Faculty leaves feedback) */}
            {attempt?.facultyFeedback && (
              <Card className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-2">
                <h2 className="text-sm font-bold text-[#002D62] flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Comments</span>
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {attempt.facultyFeedback}
                </p>
                {attempt.reviewedBy && (
                  <p className="text-[10.5px] text-slate-400">— {attempt.reviewedBy}</p>
                )}
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: DYNAMIC CHAPTER LIST VIEW (100% Supabase-Driven, Hierarchical Tree)
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#002D62] tracking-tight font-serif">
            Lessons
          </h1>

          {chapters.length > 0 && (
            <div className="flex items-center gap-2">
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
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>Lessons and sections can be completed in any order.</p>
          {chapters.length > 0 && (
            <div className="flex items-center gap-4 text-[11.5px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5 text-slate-700" />
                <span>Available</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-mono font-bold text-slate-700">~</span>
                <span>Partial</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-slate-700 stroke-[2.5]" />
                <span>Completed</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Empty State when Instructor has not published any chapters yet */}
      {chapters.length === 0 ? (
        <Card className="p-12 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-center space-y-2.5">
          <BookOpen className="h-9 w-9 text-slate-300 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">No Lessons Published Yet</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Your instructor has not added any course chapters or lessons yet. Once chapters, lessons, and assessment activities are published from the Faculty dashboard, they will appear here automatically.
          </p>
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
            const expanded = !chapter.isLocked && isChapterExpanded(chapter.id);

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
                    <div className="space-y-2">
                      <h2
                        onClick={() => !chapter.isLocked && toggleChapter(chapter.id)}
                        className={`text-base sm:text-[17px] font-bold text-slate-900 leading-snug ${
                          chapter.isLocked
                            ? ""
                            : "cursor-pointer hover:text-[#002D62] transition-colors"
                        }`}
                      >
                        {chapter.title}
                      </h2>

                      {chapter.description && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {chapter.description}
                        </p>
                      )}

                      {chapter.isLocked ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold w-fit">
                          <span>Locked</span>
                          <Lock className="h-3.5 w-3.5 text-slate-500" />
                        </span>
                      ) : chapter.rows.length === 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium w-fit">
                          No lessons added yet
                        </span>
                      ) : chapter.progressPct === 100 ? (
                        <button
                          type="button"
                          onClick={() => chapter.nextTargetRow && openDetailRow(chapter.nextTargetRow)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-bold transition-colors cursor-pointer w-fit"
                        >
                          <span>Completed</span>
                          <Check className="h-3.5 w-3.5 text-slate-800 stroke-[2.5]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => chapter.nextTargetRow && openDetailRow(chapter.nextTargetRow)}
                          className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold transition-colors cursor-pointer w-fit"
                        >
                          <CircularProgressRing pct={chapter.progressPct} />
                          <span>
                            {chapter.progressPct}% {chapter.progressPct > 0 ? "Resume" : "Start"}
                          </span>
                          <Play className="h-3 w-3 text-slate-600" />
                        </button>
                      )}
                    </div>

                    {!chapter.isLocked && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleChapter(chapter.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#002D62] transition-colors cursor-pointer"
                        >
                          <span>
                            {chapter.rows.length}{" "}
                            {chapter.rows.length === 1 ? "section" : "sections"}
                          </span>
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded Hierarchical Section Rows Table */}
                {expanded && (
                  <div className="px-4 sm:px-5 pb-4">
                    {chapter.rows.length === 0 ? (
                      <div className="py-5 text-center text-xs text-slate-400 border-t border-slate-100">
                        No lessons have been uploaded under this chapter yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[540px]">
                          <thead>
                            <tr className="bg-[#F4F7FB] text-[11px] font-bold text-slate-600">
                              <th className="py-2.5 pl-4 pr-3 rounded-l-lg w-[56%]">Section</th>
                              <th className="py-2.5 px-3 text-center">Submitted</th>
                              <th className="py-2.5 px-3 text-center">Score</th>
                              <th className="py-2.5 px-3 text-center">Due</th>
                              <th className="py-2.5 pl-3 pr-4 text-center rounded-r-lg">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {chapter.rows.map((row) => {
                              const isChild = row.depth > 0;
                              return (
                                <tr
                                  key={row.rowId}
                                  onClick={() => !row.lesson.is_locked && openDetailRow(row)}
                                  className={`transition-colors ${
                                    row.lesson.is_locked
                                      ? "opacity-50 cursor-not-allowed"
                                      : "hover:bg-[#F8FAFD] cursor-pointer group"
                                  }`}
                                >
                                  <td className={`py-3.5 pr-3 ${isChild ? "pl-11" : "pl-4"}`}>
                                    <div className="flex items-center gap-3 min-w-0">
                                      {row.kind === "lesson" ? (
                                        <FileText
                                          className={`h-4 w-4 shrink-0 ${
                                            isChild ? "text-slate-500" : "text-[#002D62]"
                                          }`}
                                        />
                                      ) : row.kind === "activity" ? (
                                        <FileEdit className="h-4 w-4 text-slate-600 shrink-0" />
                                      ) : (
                                        <HelpCircle className="h-4 w-4 text-slate-600 shrink-0" />
                                      )}
                                      <span
                                        className={`${
                                          isChild
                                            ? "font-medium text-slate-700"
                                            : "font-bold text-slate-900"
                                        } group-hover:text-[#002D62] transition-colors truncate`}
                                      >
                                        {row.title}
                                      </span>
                                    </div>
                                  </td>

                                  <td className="py-3.5 px-3 text-center">
                                    {row.submitted === "yes" ? (
                                      <Check className="h-4 w-4 text-emerald-500 mx-auto stroke-[2.5]" />
                                    ) : row.submitted === "flag" ? (
                                      <Flag className="h-3.5 w-3.5 text-slate-500 mx-auto" />
                                    ) : row.submitted === "none" ? (
                                      <span className="text-slate-400">-</span>
                                    ) : null}
                                  </td>

                                  <td className="py-3.5 px-3 text-center font-medium text-slate-700 whitespace-nowrap">
                                    {row.scoreText || ""}
                                  </td>

                                  <td className="py-3.5 px-3 text-center text-slate-600 whitespace-nowrap">
                                    {row.updatedText || ""}
                                  </td>

                                  <td className="py-3.5 pl-3 pr-4 text-center">
                                    {row.status === "completed" ? (
                                      <Check className="h-4 w-4 text-emerald-500 mx-auto stroke-[2.5]" />
                                    ) : row.status === "partial" ? (
                                      <span className="font-mono font-bold text-amber-600">~</span>
                                    ) : row.status === "locked" ? (
                                      <Lock className="h-3.5 w-3.5 text-slate-400 mx-auto" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4 text-slate-600 mx-auto group-hover:translate-x-0.5 transition-transform" />
                                    )}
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
      )}
    </div>
  );
}
