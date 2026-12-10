"use client";

import React, { useState, useMemo } from "react";
import {
  Users,
  UserPlus,
  Search,
  Download,
  RefreshCw,
  List,
  LayoutGrid,
  Shield,
  ShieldCheck,
  Scale,
  GraduationCap,
  Pencil,
  Key,
  Trash2,
  Eye,
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  Copy,
  Mail,
  Clock,
  ChevronLeft,
  ChevronRight,
  Lock,
  Sparkles,
  BookOpen,
  Terminal
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";

import {
  createUserProfile,
  updateUserProfile,
  updateUserRole,
  bulkUpdateUserRoles,
  deleteUserProfile,
  bulkDeleteUsers,
  resetUserPasswordDirect,
  confirmUserEmail,
  sendPasswordReset
} from "@/lib/superAdminService";

const DEFAULT_NEW_FACULTY_FORM = {
  fullName: "",
  email: "",
  studentOrFacultyId: "",
  role: "instructor",
  program: "College of Criminal Justice Education",
  section: "All Sections",
  yearLevel: "Faculty Instructor",
  password: ""
};

function getInitials(name) {
  const parts = String(name || "U").trim().split(/\s+/).filter(Boolean);
  return parts
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function normalizeRole(role) {
  const lower = String(role || "student").toLowerCase();
  if (lower === "superadmin") return "superadmin";
  if (lower === "instructor" || lower === "faculty" || lower === "admin") return "instructor";
  return "student";
}

function formatDateShort(iso) {
  if (!iso) return "Prior Record";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Prior Record";
  return d.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(iso) {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Never";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeCsvField(val) {
  return `"${String(val ?? "").replace(/"/g, '""')}"`;
}

function downloadUsersCsv(users, filenamePrefix = "FSUU_CCJE_Users") {
  const headers = [
    "Full Name",
    "Email",
    "Email Verified",
    "ID Number",
    "Role",
    "Program / Department",
    "Section",
    "Year Level / Designation",
    "Labs Submitted",
    "Assessments Taken",
    "Created At",
    "Last Sign-In"
  ];
  const rows = users.map((u) => [
    escapeCsvField(u.full_name || ""),
    escapeCsvField(u.email || ""),
    escapeCsvField(
      u.email_confirmed === true
        ? "Verified"
        : u.email_confirmed === false
        ? "Unverified"
        : "Unknown"
    ),
    escapeCsvField(u.student_or_faculty_id || ""),
    escapeCsvField(u.role || "student"),
    escapeCsvField(u.program || ""),
    escapeCsvField(u.section || ""),
    escapeCsvField(u.year_level || ""),
    escapeCsvField(u.lab_count ?? 0),
    escapeCsvField(u.assessment_count ?? 0),
    escapeCsvField(u.created_at || ""),
    escapeCsvField(u.last_sign_in_at || "")
  ]);

  const csvBody = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvBody], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function generateTempPassword() {
  return `Ur10s_${Math.random().toString(36).slice(2, 8)}!`;
}

export default function SuperAdminUserManagement({
  profiles = [],
  authSynced = false,
  hasLiveAuthSession = true,
  currentAdmin = null,
  isLoading = false,
  onRefresh,
  onNotify,
  onSignOut
}) {
  // Filtering, Sorting, View & Pagination
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkRoleTarget, setBulkRoleTarget] = useState("instructor");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmingEmailId, setConfirmingEmailId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState(DEFAULT_NEW_FACULTY_FORM);
  const [createdCredentials, setCreatedCredentials] = useState(null);

  const [inspectUser, setInspectUser] = useState(null);

  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    studentOrFacultyId: "",
    role: "student",
    program: "",
    section: "",
    yearLevel: ""
  });

  const [roleModalUser, setRoleModalUser] = useState(null);
  const [targetRole, setTargetRole] = useState("instructor");

  const [passwordModalUser, setPasswordModalUser] = useState(null);
  const [directPasswordInput, setDirectPasswordInput] = useState("user123");

  const [deleteTargets, setDeleteTargets] = useState([]);

  const notify = (type, message) => {
    if (typeof onNotify === "function") onNotify(type, message);
  };

  const triggerRefresh = async () => {
    if (typeof onRefresh !== "function") return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(String(text || ""));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify("error", "Could not copy to clipboard.");
    }
  };

  // Dynamic Counts & Section Options from Live Data
  const counts = useMemo(() => {
    let students = 0;
    let faculty = 0;
    let superadmins = 0;
    let unverified = 0;

    for (const p of profiles) {
      const r = normalizeRole(p.role);
      if (r === "superadmin") superadmins += 1;
      else if (r === "instructor") faculty += 1;
      else students += 1;

      if (p.email_confirmed === false) unverified += 1;
    }

    return {
      total: profiles.length,
      students,
      faculty,
      superadmins,
      unverified
    };
  }, [profiles]);

  const availableSections = useMemo(() => {
    const set = new Set();
    for (const p of profiles) {
      const sec = String(p.section || "").trim();
      if (sec) set.add(sec);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [profiles]);

  // Filtered & Sorted Users
  const filteredProfiles = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return profiles
      .filter((p) => {
        const matchesSearch =
          !q ||
          String(p.full_name || "").toLowerCase().includes(q) ||
          String(p.email || "").toLowerCase().includes(q) ||
          String(p.student_or_faculty_id || "").toLowerCase().includes(q) ||
          String(p.section || "").toLowerCase().includes(q) ||
          String(p.program || "").toLowerCase().includes(q) ||
          String(p.year_level || "").toLowerCase().includes(q) ||
          String(p.role || "").toLowerCase().includes(q);

        const normRole = normalizeRole(p.role);
        const matchesRole =
          roleFilter === "all" ||
          (roleFilter === "unverified" && p.email_confirmed === false) ||
          normRole === roleFilter;

        const matchesSection =
          sectionFilter === "all" ||
          String(p.section || "").trim().toLowerCase() === sectionFilter.toLowerCase();

        return matchesSearch && matchesRole && matchesSection;
      })
      .sort((a, b) => {
        if (sortBy === "name-asc") return (a.full_name || "").localeCompare(b.full_name || "");
        if (sortBy === "name-desc") return (b.full_name || "").localeCompare(a.full_name || "");
        if (sortBy === "role") {
          const order = { superadmin: 0, instructor: 1, student: 2 };
          return (order[normalizeRole(a.role)] ?? 3) - (order[normalizeRole(b.role)] ?? 3);
        }
        if (sortBy === "activity") {
          const actA = (a.lab_count || 0) + (a.assessment_count || 0);
          const actB = (b.lab_count || 0) + (b.assessment_count || 0);
          return actB - actA;
        }
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      });
  }, [profiles, userSearch, roleFilter, sectionFilter, sortBy]);

  // Pagination (safe clamping, no setState in useEffect)
  const totalPages = Math.max(1, Math.ceil(filteredProfiles.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProfiles = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredProfiles.slice(start, start + pageSize);
  }, [filteredProfiles, safePage, pageSize]);

  // Keep valid selected IDs computed cleanly (excluding deleted rows and own account)
  const validSelectedIds = useMemo(() => {
    const existingSet = new Set(profiles.map((p) => p.id));
    return selectedIds.filter((id) => existingSet.has(id) && id !== currentAdmin?.id);
  }, [selectedIds, profiles, currentAdmin?.id]);

  const selectableOnPage = useMemo(
    () => paginatedProfiles.filter((u) => u.id !== currentAdmin?.id),
    [paginatedProfiles, currentAdmin?.id]
  );

  const allOnPageSelected =
    selectableOnPage.length > 0 &&
    selectableOnPage.every((u) => validSelectedIds.includes(u.id));

  const toggleSelectRow = (id) => {
    if (id === currentAdmin?.id) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectPage = () => {
    const pageIds = selectableOnPage.map((u) => u.id);
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // === HANDLERS ===

  const handleCreateFaculty = async (e) => {
    e.preventDefault();
    if (!newUserForm.fullName.trim() || !newUserForm.email.trim()) {
      notify("error", "Full Name and Institutional Email are required.");
      return;
    }

    setIsSubmitting(true);
    const chosenPassword = newUserForm.password.trim() || "user123";
    const result = await createUserProfile(
      {
        ...newUserForm,
        fullName: newUserForm.fullName.trim(),
        email: newUserForm.email.trim().toLowerCase(),
        role: "instructor",
        password: chosenPassword
      },
      currentAdmin
    );
    setIsSubmitting(false);

    if (result.success) {
      setCreatedCredentials({
        fullName: result.profile?.full_name || newUserForm.fullName.trim(),
        email: result.profile?.email || newUserForm.email.trim().toLowerCase(),
        password: result.passwordUsed || chosenPassword,
        emailConfirmed: Boolean(result.emailConfirmed)
      });
      setNewUserForm(DEFAULT_NEW_FACULTY_FORM);
      await triggerRefresh();
      notify(
        "success",
        result.emailConfirmed
          ? `Admin / Faculty account created & email confirmed for ${result.profile?.full_name || "instructor"}.`
          : `Admin / Faculty account created for ${result.profile?.full_name || "instructor"}. Configure SUPABASE_SERVICE_ROLE_KEY or run superadmin_user_management_rpc.sql to auto-confirm emails.`
      );
    } else {
      notify("error", result.error || "Failed to provision Admin / Faculty account.");
    }
  };

  const openEditModal = (user) => {
    setEditUser(user);
    setEditForm({
      fullName: user.full_name || "",
      email: user.email || "",
      studentOrFacultyId: user.student_or_faculty_id || "",
      role: normalizeRole(user.role),
      program: user.program || "Bachelor of Science in Criminology",
      section: user.section || "Section Alpha",
      yearLevel: user.year_level || (normalizeRole(user.role) === "instructor" ? "Faculty Instructor" : "4th Year")
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    if (!editForm.fullName.trim()) {
      notify("error", "Full Legal Name is required.");
      return;
    }

    setIsSubmitting(true);
    const result = await updateUserProfile(
      editUser.id,
      {
        full_name: editForm.fullName.trim(),
        email: editForm.email.trim().toLowerCase(),
        student_or_faculty_id: editForm.studentOrFacultyId.trim() || "N/A",
        role: editUser.id === currentAdmin?.id ? "superadmin" : editForm.role,
        program: editForm.program.trim() || "Bachelor of Science in Criminology",
        section: editForm.section.trim() || "Section Alpha",
        year_level: editForm.yearLevel.trim() || "4th Year"
      },
      currentAdmin
    );
    setIsSubmitting(false);

    if (result.success) {
      setEditUser(null);
      await triggerRefresh();
      notify("success", `Updated profile for ${editForm.fullName.trim()}.`);
    } else {
      notify("error", result.error || "Failed to update user profile.");
    }
  };

  const openRoleModal = (user) => {
    if (user.id === currentAdmin?.id) {
      notify("error", "You cannot modify the security tier of your own active SuperAdmin account.");
      return;
    }
    setRoleModalUser(user);
    const current = normalizeRole(user.role);
    setTargetRole(current === "instructor" ? "student" : "instructor");
  };

  const handleConfirmRoleChange = async () => {
    if (!roleModalUser) return;
    setIsSubmitting(true);
    const result = await updateUserRole(roleModalUser.id, targetRole, currentAdmin);
    setIsSubmitting(false);

    if (result.success) {
      const targetName = roleModalUser.full_name;
      setRoleModalUser(null);
      await triggerRefresh();
      notify("success", `Role for ${targetName} updated to ${targetRole}.`);
    } else {
      notify("error", result.error || "Failed to update user role.");
    }
  };

  const handleBulkRoleUpdate = async () => {
    if (validSelectedIds.length === 0) return;
    setIsSubmitting(true);
    const result = await bulkUpdateUserRoles(validSelectedIds, bulkRoleTarget, currentAdmin);
    setIsSubmitting(false);

    if (result.success) {
      setSelectedIds([]);
      await triggerRefresh();
      notify(
        "success",
        `Updated ${result.updatedCount || validSelectedIds.length} account(s) to ${bulkRoleTarget}.`
      );
    } else {
      notify("error", result.error || "Bulk role update failed.");
    }
  };

  const handleConfirmEmail = async (user) => {
    setConfirmingEmailId(user.id);
    const result = await confirmUserEmail(user.id, user.email, currentAdmin);
    setConfirmingEmailId(null);

    if (result.success) {
      await triggerRefresh();
      if (inspectUser?.id === user.id) {
        setInspectUser((prev) =>
          prev
            ? {
                ...prev,
                email_confirmed: true,
                email_confirmed_at: result.email_confirmed_at
              }
            : null
        );
      }
      notify("success", `Email confirmed for ${user.full_name || user.email}. They can now sign in.`);
    } else {
      notify("error", result.error || "Could not confirm user email.");
    }
  };

  const openPasswordModal = (user) => {
    setPasswordModalUser(user);
    setDirectPasswordInput("user123");
  };

  const handleDirectPasswordReset = async (e) => {
    e.preventDefault();
    if (!passwordModalUser) return;
    const pwd = directPasswordInput.trim() || "user123";
    if (pwd.length < 6) {
      notify("error", "Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    const result = await resetUserPasswordDirect(passwordModalUser.id, pwd);
    setIsSubmitting(false);

    if (result.success) {
      const targetName = passwordModalUser.full_name || passwordModalUser.email;
      setPasswordModalUser(null);
      await triggerRefresh();
      notify("success", `Password for ${targetName} has been reset to "${pwd}".`);
    } else {
      notify("error", result.error || "Could not directly reset password.");
    }
  };

  const handleSendRecoveryEmail = async () => {
    if (!passwordModalUser?.email) {
      notify("error", "This account does not have an institutional email on record.");
      return;
    }
    setIsSubmitting(true);
    const result = await sendPasswordReset(passwordModalUser.email, currentAdmin);
    setIsSubmitting(false);

    if (result.success) {
      const email = passwordModalUser.email;
      setPasswordModalUser(null);
      await triggerRefresh();
      notify("success", `Password recovery link dispatched to ${email}.`);
    } else {
      notify("error", result.error || "Failed to send password recovery email.");
    }
  };

  const openSingleDelete = (user) => {
    if (user.id === currentAdmin?.id) {
      notify("error", "You cannot delete your own active SuperAdmin account.");
      return;
    }
    setDeleteTargets([user]);
  };

  const openBulkDelete = () => {
    const targets = profiles.filter((p) => validSelectedIds.includes(p.id));
    if (targets.length === 0) return;
    setDeleteTargets(targets);
  };

  const handleConfirmDelete = async () => {
    if (deleteTargets.length === 0) return;
    setIsSubmitting(true);

    if (deleteTargets.length === 1) {
      const target = deleteTargets[0];
      const result = await deleteUserProfile(target.id, target.full_name, currentAdmin);
      setIsSubmitting(false);

      if (result.success) {
        setDeleteTargets([]);
        setSelectedIds((prev) => prev.filter((id) => id !== target.id));
        if (inspectUser?.id === target.id) setInspectUser(null);
        await triggerRefresh();
        notify(
          "success",
          result.deletedAuth
            ? `Permanently deleted ${target.full_name} from Auth and Profiles.`
            : `Deleted profile for ${target.full_name}.`
        );
      } else {
        notify("error", result.error || "Failed to delete account.");
      }
      return;
    }

    const result = await bulkDeleteUsers(deleteTargets, currentAdmin);
    setIsSubmitting(false);

    if (result.success) {
      const deletedSet = new Set(result.deletedIds || []);
      setDeleteTargets([]);
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      await triggerRefresh();
      notify(
        result.partialError ? "info" : "success",
        result.partialError
          ? `Deleted ${result.deletedCount} account(s). Some items had issues: ${result.partialError}`
          : `Permanently deleted ${result.deletedCount} user account(s).`
      );
    } else {
      notify("error", result.error || "Failed to delete selected accounts.");
    }
  };

  const renderRoleBadge = (role) => {
    const norm = normalizeRole(role);
    if (norm === "superadmin") {
      return (
        <Badge className="bg-[#001F44] text-[#C5A059] border border-[#C5A059]/30 text-[9.5px] font-mono font-bold inline-flex items-center gap-1 w-fit">
          <Shield className="h-3 w-3" /> SuperAdmin
        </Badge>
      );
    }
    if (norm === "instructor") {
      return (
        <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9.5px] font-mono font-bold inline-flex items-center gap-1 w-fit">
          <Scale className="h-3 w-3" /> Faculty Instructor
        </Badge>
      );
    }
    return (
      <Badge className="bg-slate-100 text-slate-700 border border-slate-200 text-[9.5px] font-mono inline-flex items-center gap-1 w-fit">
        <GraduationCap className="h-3 w-3" /> Student
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {!hasLiveAuthSession && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-950">
                Offline Fallback Session Detected — Live Supabase Auth Token Required for CRUD
              </div>
              <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                Your SuperAdmin account was signed in via local fallback because its seeded <span className="font-mono font-semibold">auth.users</span> token fields were NULL. Run <span className="font-mono font-semibold">supabase/repair_seeded_auth_users.sql</span> once in Supabase SQL Editor, then sign out and sign back in.
              </p>
            </div>
          </div>
          {typeof onSignOut === "function" && (
            <Button
              type="button"
              size="sm"
              onClick={onSignOut}
              className="bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Sign Out &amp; Re-Login
            </Button>
          )}
        </div>
      )}

      {/* 1. Header & Main Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAEAEA] pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-[#002D62] font-serif flex items-center gap-2">
              <Users className="h-5 w-5 text-[#C5A059]" />
              Identity &amp; Access Governance (IAM)
            </h2>
            <Badge className="bg-[#002D62] text-white text-[9.5px] font-mono">
              {counts.total} Live Accounts
            </Badge>
            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-mono inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Realtime Sync
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Provision Admin / Faculty accounts (default password <span className="font-mono font-semibold text-[#002D62]">user123</span>), manage roles, verify emails, and maintain live directory records.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={triggerRefresh}
            disabled={isRefreshing || isLoading}
            className="h-8 px-3 text-xs border-[#E5E5E5] text-[#002D62] font-semibold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#C5A059] ${isRefreshing || isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              downloadUsersCsv(filteredProfiles, "FSUU_CCJE_User_Roster");
              notify("success", `Exported ${filteredProfiles.length} user record(s) to CSV.`);
            }}
            className="h-8 px-3 text-xs border-[#E5E5E5] text-[#002D62] font-semibold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Export CSV</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setCreatedCredentials(null);
              setNewUserForm(DEFAULT_NEW_FACULTY_FORM);
              setIsAddModalOpen(true);
            }}
            className="h-8 px-3 text-xs bg-[#002D62] hover:bg-[#001F44] text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#C5A059]" />
            <span>Add Admin / Faculty</span>
          </Button>
        </div>
      </div>

      {/* 2. Interactive Dynamic KPI Cards (Click to Filter) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            key: "all",
            label: "Total Accounts",
            value: counts.total,
            sub: "All directory users",
            icon: Users,
            accent: "text-[#002D62] bg-[#002D62]/10"
          },
          {
            key: "instructor",
            label: "Admin / Faculty",
            value: counts.faculty,
            sub: "Instructors & Deans",
            icon: Scale,
            accent: "text-emerald-700 bg-emerald-50"
          },
          {
            key: "student",
            label: "Students",
            value: counts.students,
            sub: "BS Criminology cohort",
            icon: GraduationCap,
            accent: "text-blue-700 bg-blue-50"
          },
          {
            key: "superadmin",
            label: "SuperAdmins",
            value: counts.superadmins,
            sub: "Level 0 Governance",
            icon: Shield,
            accent: "text-[#9A742E] bg-[#C5A059]/15"
          }
        ].map((card) => {
          const Icon = card.icon;
          const isActive = roleFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setRoleFilter(card.key);
                setPage(1);
              }}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                isActive
                  ? "bg-[#002D62] text-white border-[#002D62] shadow-md"
                  : "bg-white text-[#1E293B] border-[#E2E8F0] hover:border-[#002D62]/40 shadow-2xs"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold font-mono uppercase tracking-wider ${isActive ? "text-[#DFCA95]" : "text-slate-500"}`}>
                  {card.label}
                </span>
                <span className={`h-7 w-7 rounded-xl flex items-center justify-center ${isActive ? "bg-white/15 text-[#C5A059]" : card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className={`text-2xl font-bold font-serif mt-1.5 ${isActive ? "text-white" : "text-[#002D62]"}`}>
                {card.value}
              </div>
              <div className={`text-[10.5px] mt-0.5 ${isActive ? "text-slate-200" : "text-slate-500"}`}>
                {card.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Search, Dynamic Section Filter, Role Pills, Sort & View Switcher */}
      <div className="p-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => {
                setUserSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, ID, program, or section..."
              className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#002D62] bg-[#F8FAFC]"
            />
            {userSearch && (
              <button
                type="button"
                onClick={() => {
                  setUserSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filters & Controls */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Role Filter Pills */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 text-xs overflow-x-auto max-w-full">
              {[
                { key: "all", label: `All (${counts.total})` },
                { key: "instructor", label: `Faculty (${counts.faculty})` },
                { key: "student", label: `Students (${counts.students})` },
                { key: "superadmin", label: `SuperAdmin (${counts.superadmins})` },
                ...(authSynced && counts.unverified > 0
                  ? [{ key: "unverified", label: `Unverified (${counts.unverified})` }]
                  : [])
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setRoleFilter(tab.key);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    roleFilter === tab.key
                      ? "bg-white text-[#002D62] font-bold shadow-xs"
                      : "text-slate-600 hover:text-[#002D62]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Dynamic Section Dropdown */}
            <select
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by section"
              className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:border-[#002D62]"
            >
              <option value="all">All Sections ({availableSections.length})</option>
              {availableSections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort users"
              className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:border-[#002D62]"
            >
              <option value="newest">Newest First</option>
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="role">Role Hierarchy</option>
              <option value="activity">Most Active</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 ${viewMode === "table" ? "bg-[#002D62] text-white" : "text-slate-500 hover:text-slate-900"} cursor-pointer`}
                title="Table View"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`p-1.5 ${viewMode === "cards" ? "bg-[#002D62] text-white" : "text-slate-500 hover:text-slate-900"} cursor-pointer`}
                title="Card Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Sticky Bulk Action Bar (Shown when 1+ rows selected) */}
      {validSelectedIds.length > 0 && (
        <div className="sticky top-16 z-20 p-3 rounded-2xl bg-[#001F44] text-white shadow-lg border border-[#C5A059]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-[#C5A059] text-[#001F44] font-bold font-mono">
              {validSelectedIds.length} Selected
            </span>
            <span className="text-slate-200">
              Apply bulk role updates, export, or permanently delete selected accounts.
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={bulkRoleTarget}
              onChange={(e) => setBulkRoleTarget(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white focus:outline-none"
            >
              <option value="student" className="text-slate-900">Set Role: Student</option>
              <option value="instructor" className="text-slate-900">Set Role: Faculty Instructor</option>
              <option value="superadmin" className="text-slate-900">Set Role: SuperAdmin</option>
            </select>

            <Button
              type="button"
              size="sm"
              disabled={isSubmitting}
              onClick={handleBulkRoleUpdate}
              className="h-8 px-3 text-xs bg-[#C5A059] hover:bg-[#b58f48] text-[#001F44] font-bold cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Apply Role
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const selectedUsers = profiles.filter((p) => validSelectedIds.includes(p.id));
                downloadUsersCsv(selectedUsers, "FSUU_CCJE_Selected_Users");
                notify("success", `Exported ${selectedUsers.length} selected user(s) to CSV.`);
              }}
              className="h-8 px-3 text-xs bg-white/10 hover:bg-white/20 text-white border-white/20 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> Export
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={isSubmitting}
              onClick={openBulkDelete}
              className="h-8 px-3 text-xs bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete ({validSelectedIds.length})
            </Button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              title="Clear selection"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* 5. Directory Content: Table View OR Card Grid View */}
      {viewMode === "table" ? (
        <Card className="bg-white border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#F8FAFC] text-[10px] text-[#002D62] font-bold uppercase tracking-wider font-mono">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectPage}
                      disabled={selectableOnPage.length === 0}
                      className="rounded border-slate-300 accent-[#002D62] cursor-pointer"
                      aria-label="Select all users on this page"
                    />
                  </th>
                  <th className="py-3 px-3">User &amp; Auth Status</th>
                  <th className="py-3 px-3">ID Number</th>
                  <th className="py-3 px-3">Program &amp; Section</th>
                  <th className="py-3 px-3">Role Tier</th>
                  <th className="py-3 px-3">Activity &amp; Enlisted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs text-slate-700 divide-y divide-[#F0F0F0]">
                {paginatedProfiles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      <div className="font-semibold text-slate-700">No matching users found</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Try clearing your search, role filter, or section filter.
                      </p>
                      {(userSearch || roleFilter !== "all" || sectionFilter !== "all") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setUserSearch("");
                            setRoleFilter("all");
                            setSectionFilter("all");
                            setPage(1);
                          }}
                          className="mt-3 h-7 text-xs cursor-pointer"
                        >
                          Reset All Filters
                        </Button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedProfiles.map((user) => {
                    const isSelf = user.id === currentAdmin?.id;
                    const isChecked = validSelectedIds.includes(user.id);
                    const normRole = normalizeRole(user.role);

                    return (
                      <tr
                        key={user.id}
                        className={`transition-colors ${
                          isChecked ? "bg-[#002D62]/[0.04]" : "hover:bg-slate-50/80"
                        }`}
                      >
                        {/* Bulk Checkbox */}
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isSelf}
                            onChange={() => toggleSelectRow(user.id)}
                            title={isSelf ? "Active SuperAdmin session cannot be bulk-modified" : "Select user"}
                            className="rounded border-slate-300 accent-[#002D62] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          />
                        </td>

                        {/* User & Auth Status */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-[10.5px] font-mono shrink-0 ${
                                normRole === "superadmin"
                                  ? "bg-[#001F44] text-[#C5A059] ring-1 ring-[#C5A059]/40"
                                  : normRole === "instructor"
                                  ? "bg-emerald-700 text-white"
                                  : "bg-[#002D62] text-white"
                              }`}
                            >
                              {getInitials(user.full_name)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setInspectUser(user)}
                                  className="font-bold text-[#002D62] hover:underline truncate max-w-[190px] text-left cursor-pointer"
                                >
                                  {user.full_name || "Unnamed Account"}
                                </button>
                                {isSelf && (
                                  <span className="px-1.5 py-0.2 rounded bg-[#C5A059]/20 text-[#8B6723] text-[9px] font-mono font-bold">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-[10.5px] text-slate-500 font-mono truncate max-w-[180px]">
                                  {user.email || "No email recorded"}
                                </span>
                                {user.email && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(`email-${user.id}`, user.email)}
                                    className="text-slate-400 hover:text-[#002D62] cursor-pointer"
                                    title="Copy email"
                                  >
                                    {copiedKey === `email-${user.id}` ? (
                                      <Check className="h-3 w-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                )}
                                {user.email_confirmed === true && (
                                  <span className="inline-flex items-center gap-0.5 text-[9.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full font-mono">
                                    <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                                  </span>
                                )}
                                {user.email_confirmed === false && (
                                  <button
                                    type="button"
                                    disabled={confirmingEmailId === user.id}
                                    onClick={() => handleConfirmEmail(user)}
                                    className="inline-flex items-center gap-0.5 text-[9.5px] text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded-full font-mono font-semibold cursor-pointer"
                                    title="Click to confirm this user's email immediately"
                                  >
                                    <AlertCircle className="h-2.5 w-2.5" />
                                    {confirmingEmailId === user.id ? "Confirming..." : "Confirm Email"}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* ID Number */}
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                          {user.student_or_faculty_id || "N/A"}
                        </td>

                        {/* Program & Section */}
                        <td className="py-3 px-3">
                          <div className="text-xs text-slate-800 font-medium truncate max-w-[190px]">
                            {user.program || "BS Criminology"}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {user.section || "Unassigned"} • {user.year_level || "—"}
                          </div>
                        </td>

                        {/* Role Tier */}
                        <td className="py-3 px-3">{renderRoleBadge(user.role)}</td>

                        {/* Live Activity & Enlisted Date */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="text-[10.5px] font-mono text-slate-700 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-slate-600" title="Lab submissions">
                              <Terminal className="h-3 w-3 text-[#C5A059]" />
                              {user.lab_count || 0}
                            </span>
                            <span className="inline-flex items-center gap-1 text-slate-600" title="Lesson assessments completed">
                              <BookOpen className="h-3 w-3 text-[#002D62]" />
                              {user.assessment_count || 0}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            Joined {formatDateShort(user.created_at)}
                          </div>
                        </td>

                        {/* Row Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setInspectUser(user)}
                              className="h-7 w-7 p-0 rounded-lg text-slate-500 hover:text-[#002D62] hover:bg-slate-100 cursor-pointer"
                              title="Inspect User Details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => openEditModal(user)}
                              className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-[#002D62] hover:bg-slate-100 cursor-pointer"
                              title="Edit Profile"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isSelf}
                              onClick={() => openRoleModal(user)}
                              className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-[#002D62] hover:bg-slate-100 cursor-pointer disabled:opacity-30"
                              title={isSelf ? "Cannot change own SuperAdmin role" : "Reassign Security Role"}
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => openPasswordModal(user)}
                              className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                              title="Reset Password / Send Recovery"
                            >
                              <Key className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isSelf}
                              onClick={() => openSingleDelete(user)}
                              className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-30"
                              title={isSelf ? "Cannot delete active SuperAdmin account" : "Permanently Delete User"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-[#F0F0F0] bg-[#FAFAFA] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
            <div className="flex items-center gap-2">
              <span>
                Showing{" "}
                <strong className="text-[#002D62]">
                  {filteredProfiles.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredProfiles.length)}
                </strong>{" "}
                of <strong className="text-[#002D62]">{filteredProfiles.length}</strong> filtered ({profiles.length} total)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 px-2 text-[11px] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="px-1.5 text-[#002D62] font-bold">
                {safePage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 px-2 text-[11px] cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        /* Card Grid View */
        <div className="space-y-4">
          {paginatedProfiles.length === 0 ? (
            <Card className="p-10 bg-white border-[#E2E8F0] rounded-2xl text-center text-slate-500 text-xs">
              No matching users found.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedProfiles.map((user) => {
                const isSelf = user.id === currentAdmin?.id;
                const isChecked = validSelectedIds.includes(user.id);

                return (
                  <Card
                    key={user.id}
                    className={`p-4 bg-white shadow-xs rounded-2xl transition-all flex flex-col justify-between space-y-3 border ${
                      isChecked ? "border-[#002D62] ring-1 ring-[#002D62]/20" : "border-[#E2E8F0] hover:border-[#002D62]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isSelf}
                          onChange={() => toggleSelectRow(user.id)}
                          className="rounded border-slate-300 accent-[#002D62] cursor-pointer disabled:opacity-30"
                        />
                        <div className="h-9 w-9 rounded-full bg-[#002D62] text-white flex items-center justify-center font-bold text-xs font-mono shrink-0">
                          {getInitials(user.full_name)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs text-[#002D62] truncate flex items-center gap-1">
                            <span>{user.full_name || "Unnamed"}</span>
                            {isSelf && (
                              <span className="px-1 py-0.2 rounded bg-[#C5A059]/20 text-[#8B6723] text-[9px] font-mono">
                                YOU
                              </span>
                            )}
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-mono truncate">
                            {user.email || "No email"}
                          </p>
                        </div>
                      </div>
                      {renderRoleBadge(user.role)}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] space-y-1 font-mono">
                      <div className="text-slate-600 flex justify-between gap-2">
                        <span>ID:</span>
                        <span className="font-bold text-[#002D62] truncate">{user.student_or_faculty_id || "N/A"}</span>
                      </div>
                      <div className="text-slate-600 flex justify-between gap-2">
                        <span>Section:</span>
                        <span className="truncate">{user.section || "Unassigned"}</span>
                      </div>
                      <div className="text-slate-600 flex justify-between gap-2">
                        <span>Activity:</span>
                        <span>{user.lab_count || 0} labs • {user.assessment_count || 0} quizzes</span>
                      </div>
                      {user.email_confirmed === false && (
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={confirmingEmailId === user.id}
                            onClick={() => handleConfirmEmail(user)}
                            className="w-full py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                          >
                            {confirmingEmailId === user.id ? "Confirming..." : "Confirm Email Now"}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectUser(user)}
                          className="h-7 text-[10.5px] px-2 cursor-pointer"
                        >
                          Details
                        </Button>
                        {!isSelf && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openRoleModal(user)}
                            className="h-7 text-[10.5px] px-2 cursor-pointer"
                          >
                            Role
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(user)}
                          className="h-7 w-7 p-0 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openPasswordModal(user)}
                          className="h-7 w-7 p-0 text-amber-600 hover:bg-amber-50 cursor-pointer"
                          title="Password"
                        >
                          <Key className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isSelf}
                          onClick={() => openSingleDelete(user)}
                          className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-30"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Card View Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 text-xs cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
              </Button>
              <span className="text-xs font-mono text-[#002D62] font-bold px-2">
                Page {safePage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-3 text-xs cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 1: ADD ADMIN / FACULTY ACCOUNT (ADMIN/FACULTY ONLY)        */}
      {/* ================================================================= */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-[#002D62] text-white text-[10px] font-mono">Admin / Faculty Only</Badge>
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono">
                Auto-Confirm Email
              </Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-[#002D62] font-serif">
              {createdCredentials ? "Admin / Faculty Provisioned" : "Add Admin / Faculty Account"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {createdCredentials
                ? "Share these sign-in credentials with the newly provisioned faculty member."
                : "SuperAdmin provisions Admin / Faculty instructor accounts only. Students register independently via the Student Portal."}
            </DialogDescription>
          </DialogHeader>

          {createdCredentials ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>{createdCredentials.fullName}</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 font-mono text-[11px] bg-white p-3 rounded-lg border border-emerald-100">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Email:</span>
                    <span className="font-bold text-[#002D62]">{createdCredentials.email}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Password:</span>
                    <span className="font-bold text-[#002D62]">{createdCredentials.password}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Email Status:</span>
                    <span className={createdCredentials.emailConfirmed ? "text-emerald-700 font-bold" : "text-amber-700 font-bold"}>
                      {createdCredentials.emailConfirmed ? "Auto-Confirmed (Ready to Sign In)" : "Pending Verification"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleCopy(
                      "new-creds",
                      `Urios CyberLearn Admin/Faculty Login\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`
                    )
                  }
                  className="text-xs cursor-pointer"
                >
                  {copiedKey === "new-creds" ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copy Credentials
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCreatedCredentials(null)}
                    className="text-xs cursor-pointer"
                  >
                    Add Another
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsAddModalOpen(false)}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs cursor-pointer"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateFaculty} className="space-y-3.5 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Full Legal Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Prof. Maria C. Santos"
                    value={newUserForm.fullName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Institutional Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. msantos@urios.edu.ph"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Faculty / Employee ID</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank (e.g. FAC-2026-01)"
                    value={newUserForm.studentOrFacultyId}
                    onChange={(e) => setNewUserForm({ ...newUserForm, studentOrFacultyId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#002D62]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Assigned Role</label>
                  <div className="w-full p-2.5 rounded-xl border border-slate-200 bg-[#F4F7FB] text-xs font-semibold text-[#002D62] flex items-center justify-between">
                    <span>Admin / Faculty (Instructor)</span>
                    <Shield className="h-3.5 w-3.5 text-[#002D62]" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Department / College</label>
                  <input
                    type="text"
                    value={newUserForm.program}
                    onChange={(e) => setNewUserForm({ ...newUserForm, program: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Designation / Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Faculty Instructor"
                    value={newUserForm.yearLevel}
                    onChange={(e) => setNewUserForm({ ...newUserForm, yearLevel: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#002D62] block mb-1">Assigned Sections</label>
                  <input
                    type="text"
                    placeholder="e.g. All Sections"
                    value={newUserForm.section}
                    onChange={(e) => setNewUserForm({ ...newUserForm, section: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#002D62]">Initial Password</label>
                    <button
                      type="button"
                      onClick={() =>
                        setNewUserForm({
                          ...newUserForm,
                          password: generateTempPassword()
                        })
                      }
                      className="text-[10px] text-[#C5A059] font-bold hover:underline cursor-pointer"
                    >
                      Auto-Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Blank = default (user123)"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#002D62]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold px-4 cursor-pointer"
                >
                  {isSubmitting ? "Creating..." : "Create Admin / Faculty"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* MODAL 2: EDIT USER PROFILE                                        */}
      {/* ================================================================= */}
      <Dialog open={Boolean(editUser)} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent className="sm:max-w-lg bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-[#002D62] text-white text-[10px] font-mono">Profile Modification</Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-[#002D62] font-serif">
              Edit Account: {editUser?.full_name}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Update live profile details, section assignment, year level/designation, or security clearance.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-3.5 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">University Email *</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">ID Number</label>
                <input
                  type="text"
                  value={editForm.studentOrFacultyId}
                  onChange={(e) => setEditForm({ ...editForm, studentOrFacultyId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-[#002D62]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">Security Role</label>
                <select
                  value={editForm.role}
                  disabled={editUser?.id === currentAdmin?.id}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-[#002D62] disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="student">Student</option>
                  <option value="instructor">Faculty Instructor</option>
                  <option value="superadmin">SuperAdmin</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">Program / Department</label>
                <input
                  type="text"
                  value={editForm.program}
                  onChange={(e) => setEditForm({ ...editForm, program: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#002D62] block mb-1">Section</label>
                <input
                  type="text"
                  value={editForm.section}
                  onChange={(e) => setEditForm({ ...editForm, section: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#002D62] block mb-1">Year Level / Faculty Designation</label>
              <input
                type="text"
                value={editForm.yearLevel}
                onChange={(e) => setEditForm({ ...editForm, yearLevel: e.target.value })}
                placeholder="e.g. 4th Year or Faculty Instructor"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#002D62]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditUser(null)}
                className="text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold px-4 cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* MODAL 3: REASSIGN SECURITY ROLE                                   */}
      {/* ================================================================= */}
      <Dialog open={Boolean(roleModalUser)} onOpenChange={(open) => !open && setRoleModalUser(null)}>
        <DialogContent className="sm:max-w-md bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-[#002D62] text-white text-[10px] font-mono">IAM Role Assignment</Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-[#002D62] font-serif">
              Reassign Security Role Tier
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Modify permissions and access tier for{" "}
              <strong className="text-[#002D62]">{roleModalUser?.full_name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div>
              <label className="text-xs font-bold text-[#002D62] block mb-1">Select Target Clearance:</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-[#002D62]"
              >
                <option value="student">Student (Standard Learner Portal)</option>
                <option value="instructor">Faculty Instructor (Lessons, Assessments &amp; Grading)</option>
                <option value="superadmin">SuperAdmin (Level 0 Root Governance)</option>
              </select>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] font-bold text-[#002D62]">Clearance Implications:</div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {targetRole === "superadmin"
                  ? "Grants root governance: full access to database RLS, system maintenance, audit trail, and Admin/Faculty provisioning."
                  : targetRole === "instructor"
                  ? "Grants faculty portal access: author lessons, configure assessments, grade submissions, and manage student grades."
                  : "Standard student role: view lessons, complete assessments, and run hands-on simulations."}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRoleModalUser(null)}
                className="text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={handleConfirmRoleChange}
                className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold px-4 cursor-pointer"
              >
                {isSubmitting ? "Updating..." : "Confirm Role Reassignment"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* MODAL 4: PASSWORD MANAGEMENT (DIRECT RESET + RECOVERY EMAIL)      */}
      {/* ================================================================= */}
      <Dialog open={Boolean(passwordModalUser)} onOpenChange={(open) => !open && setPasswordModalUser(null)}>
        <DialogContent className="sm:max-w-md bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-mono">
                Credential Recovery
              </Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-[#002D62] font-serif">
              Reset User Password
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Manage credentials for <strong className="text-[#002D62]">{passwordModalUser?.full_name}</strong> ({passwordModalUser?.email || "No email"}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Option 1: Instant Direct Reset */}
            <form onSubmit={handleDirectPasswordReset} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#002D62] flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#C5A059]" />
                  Instant Direct Reset
                </div>
                <button
                  type="button"
                  onClick={() => setDirectPasswordInput("user123")}
                  className="text-[10px] font-mono text-[#002D62] hover:underline cursor-pointer"
                >
                  Use user123
                </button>
              </div>
              <input
                type="text"
                minLength={6}
                required
                value={directPasswordInput}
                onChange={(e) => setDirectPasswordInput(e.target.value)}
                placeholder="Enter new password (min 6 chars)"
                className="w-full p-2 rounded-lg border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:border-[#002D62]"
              />
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="w-full bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-[#C5A059]" />
                {isSubmitting ? "Applying..." : `Set Password to "${directPasswordInput || "user123"}" Now`}
              </Button>
            </form>

            {/* Option 2: Send Recovery Email */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <div className="text-xs font-bold text-[#002D62] flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#C5A059]" />
                Email Recovery Link
              </div>
              <p className="text-[11px] text-slate-500">
                Sends a standard Supabase password reset email directly to the user&apos;s inbox.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting || !passwordModalUser?.email}
                onClick={handleSendRecoveryEmail}
                className="w-full text-xs border-[#002D62] text-[#002D62] hover:bg-[#002D62] hover:text-white cursor-pointer"
              >
                Send Recovery Email to {passwordModalUser?.email || "—"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* MODAL 5: DELETE CONFIRMATION (SINGLE OR BULK)                     */}
      {/* ================================================================= */}
      <Dialog open={deleteTargets.length > 0} onOpenChange={(open) => !open && setDeleteTargets([])}>
        <DialogContent className="sm:max-w-md bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-mono">
                Irreversible Action
              </Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-rose-700 font-serif">
              {deleteTargets.length === 1
                ? "Permanently Delete Account?"
                : `Permanently Delete ${deleteTargets.length} Accounts?`}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              This removes the selected account(s) from both Authentication and the institutional directory.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-40 overflow-y-auto rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-1.5 text-xs">
            {deleteTargets.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-2 text-rose-950">
                <span className="font-bold truncate">{u.full_name || "Unnamed User"}</span>
                <span className="font-mono text-[10.5px] text-rose-700 truncate">{u.email || u.id.slice(0, 8)}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteTargets([])}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmitting}
              onClick={handleConfirmDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-4 cursor-pointer"
            >
              {isSubmitting
                ? "Deleting..."
                : deleteTargets.length === 1
                ? "Permanently Delete"
                : `Delete ${deleteTargets.length} Accounts`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* MODAL 6: USER DETAILS INSPECTOR                                   */}
      {/* ================================================================= */}
      <Dialog open={Boolean(inspectUser)} onOpenChange={(open) => !open && setInspectUser(null)}>
        <DialogContent className="sm:max-w-lg bg-white text-[#1E293B] border-[#E2E8F0] rounded-2xl p-6">
          {inspectUser && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-[#002D62] text-white flex items-center justify-center font-bold text-base font-mono shrink-0">
                    {getInitials(inspectUser.full_name)}
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="text-lg font-bold text-[#002D62] font-serif truncate">
                      {inspectUser.full_name || "Unnamed Account"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500 font-mono truncate">
                      {inspectUser.email || "No email recorded"}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-3 py-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {renderRoleBadge(inspectUser.role)}
                  {inspectUser.email_confirmed === true && (
                    <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-mono">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Email Verified
                    </Badge>
                  )}
                  {inspectUser.email_confirmed === false && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={confirmingEmailId === inspectUser.id}
                      onClick={() => handleConfirmEmail(inspectUser)}
                      className="h-6 px-2.5 text-[10px] bg-amber-500 hover:bg-amber-600 text-white font-mono cursor-pointer"
                    >
                      {confirmingEmailId === inspectUser.id ? "Confirming..." : "Confirm Email Now"}
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Lab Submissions</div>
                    <div className="text-xl font-bold text-[#002D62] font-serif mt-0.5">
                      {inspectUser.lab_count || 0}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Assessments Taken</div>
                    <div className="text-xl font-bold text-[#002D62] font-serif mt-0.5">
                      {inspectUser.assessment_count || 0}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 font-mono text-[11px]">
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-500">User UUID</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`uuid-${inspectUser.id}`, inspectUser.id)}
                      className="text-[#002D62] hover:underline flex items-center gap-1 cursor-pointer truncate max-w-[240px]"
                    >
                      <span className="truncate">{inspectUser.id}</span>
                      {copiedKey === `uuid-${inspectUser.id}` ? (
                        <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                      ) : (
                        <Copy className="h-3 w-3 shrink-0" />
                      )}
                    </button>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-500">ID Number</span>
                    <span className="font-semibold text-slate-800">{inspectUser.student_or_faculty_id || "N/A"}</span>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Program / Dept</span>
                    <span className="text-slate-800 text-right">{inspectUser.program || "—"}</span>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Section &amp; Level</span>
                    <span className="text-slate-800">
                      {inspectUser.section || "—"} • {inspectUser.year_level || "—"}
                    </span>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Enlisted
                    </span>
                    <span className="text-slate-700">{formatDateTime(inspectUser.created_at)}</span>
                  </div>
                  {authSynced && (
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Last Sign-In</span>
                      <span className="text-slate-700">{formatDateTime(inspectUser.last_sign_in_at)}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const target = inspectUser;
                      setInspectUser(null);
                      openPasswordModal(target);
                    }}
                    className="text-xs cursor-pointer"
                  >
                    <Key className="h-3.5 w-3.5 mr-1 text-amber-600" /> Password
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const target = inspectUser;
                      setInspectUser(null);
                      openEditModal(target);
                    }}
                    className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1" /> Edit Profile
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
