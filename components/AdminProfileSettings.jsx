"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Settings,
  User,
  Mail,
  Shield,
  ShieldCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Save,
  RotateCcw,
  LogOut,
  Building2,
  Clock,
  Sliders,
  Loader2
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase, getAuthRedirectUrl } from "@/lib/supabaseClient";
import { logAuditAction } from "@/lib/superAdminService";

const DEFAULT_PREFS = {
  emailNotifications: true,
  liveSubmissionToasts: true,
  autoRefreshGradebook: true,
  compactSidebar: false
};

function getInitials(name) {
  const parts = String(name || "FI").trim().split(/\s+/).filter(Boolean);
  return parts
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatTimestamp(iso) {
  if (!iso) return "Not recorded";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not recorded";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function evaluatePasswordStrength(pwd) {
  if (!pwd) return { label: "", score: 0, color: "bg-slate-200", textColor: "text-slate-500" };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) {
    return { label: "Weak", score: 25, color: "bg-rose-500", textColor: "text-rose-600" };
  }
  if (score === 2) {
    return { label: "Fair", score: 50, color: "bg-amber-500", textColor: "text-amber-600" };
  }
  if (score === 3) {
    return { label: "Good", score: 75, color: "bg-blue-600", textColor: "text-blue-700" };
  }
  return { label: "Strong", score: 100, color: "bg-emerald-600", textColor: "text-emerald-700" };
}

function loadStoredPreferences(userId, metadataPrefs) {
  let local = null;
  if (typeof window !== "undefined" && userId) {
    try {
      const raw = localStorage.getItem(`admin_prefs_${userId}`);
      if (raw) local = JSON.parse(raw);
    } catch {
      local = null;
    }
  }
  return {
    ...DEFAULT_PREFS,
    ...(metadataPrefs && typeof metadataPrefs === "object" ? metadataPrefs : {}),
    ...(local && typeof local === "object" ? local : {})
  };
}

export default function AdminProfileSettings({
  facultyProfile,
  onProfileUpdated,
  sidebarCollapsed,
  onToggleSidebarCollapsed,
  onLogout
}) {
  const [authUser, setAuthUser] = useState(null);
  const [liveRecord, setLiveRecord] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Profile Form State
  const [form, setForm] = useState({
    fullName: facultyProfile?.name || "",
    email: facultyProfile?.email || "",
    facultyId: facultyProfile?.facultyId || "",
    title: facultyProfile?.title || "Faculty Instructor",
    program: facultyProfile?.institution || "College of Criminal Justice Education",
    section: "All Sections"
  });
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Preferences State
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  // Feedback Notice & Clipboard
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error' | 'info', text: string }
  const [copiedField, setCopiedField] = useState(null);

  const showNotice = (type, text) => {
    setNotice({ type, text });
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(String(text || ""));
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      showNotice("error", "Could not copy to clipboard.");
    }
  };

  // Load real live session + Supabase profiles row
  const fetchLiveProfile = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      const user = session?.user || null;
      setAuthUser(user);

      let dbRow = null;
      if (user?.id) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        dbRow = data || null;
      }

      setLiveRecord(dbRow);

      const resolvedForm = {
        fullName:
          dbRow?.full_name ||
          user?.user_metadata?.full_name ||
          facultyProfile?.name ||
          "",
        email: dbRow?.email || user?.email || facultyProfile?.email || "",
        facultyId:
          dbRow?.student_or_faculty_id ||
          user?.user_metadata?.student_id ||
          facultyProfile?.facultyId ||
          "",
        title: dbRow?.year_level || facultyProfile?.title || "Faculty Instructor",
        program:
          dbRow?.program ||
          facultyProfile?.institution ||
          "College of Criminal Justice Education",
        section: dbRow?.section || "All Sections"
      };

      setForm(resolvedForm);
      setSavedSnapshot(resolvedForm);

      const resolvedPrefs = loadStoredPreferences(
        user?.id || dbRow?.id,
        user?.user_metadata?.admin_prefs
      );
      setPrefs({
        ...resolvedPrefs,
        compactSidebar:
          typeof sidebarCollapsed === "boolean"
            ? sidebarCollapsed
            : resolvedPrefs.compactSidebar
      });

      if (typeof onProfileUpdated === "function" && dbRow) {
        onProfileUpdated({
          name: resolvedForm.fullName,
          title: resolvedForm.title,
          institution: resolvedForm.program,
          email: resolvedForm.email,
          facultyId: resolvedForm.facultyId
        });
      }
    } catch (err) {
      console.warn("Admin profile settings load notice:", err?.message || err);
    } finally {
      setIsLoadingProfile(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await fetchLiveProfile(true);
    }
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDirty = useMemo(() => {
    if (!savedSnapshot) return false;
    return (
      form.fullName !== savedSnapshot.fullName ||
      form.facultyId !== savedSnapshot.facultyId ||
      form.title !== savedSnapshot.title ||
      form.program !== savedSnapshot.program ||
      form.section !== savedSnapshot.section
    );
  }, [form, savedSnapshot]);

  const pwdStrength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setNotice(null);

    const targetId = authUser?.id || liveRecord?.id;
    if (!targetId) {
      showNotice("error", "No active authenticated Supabase session found. Please sign in again.");
      return;
    }

    const cleanName = form.fullName.trim();
    if (!cleanName) {
      showNotice("error", "Full Name cannot be empty.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const payload = {
        full_name: cleanName,
        student_or_faculty_id: form.facultyId.trim() || "FAC-001",
        year_level: form.title.trim() || "Faculty Instructor",
        program: form.program.trim() || "College of Criminal Justice Education",
        section: form.section.trim() || "All Sections",
        updated_at: new Date().toISOString()
      };

      const { data: updatedRows, error: profError } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", targetId)
        .select();

      if (profError) throw profError;
      if (!updatedRows || updatedRows.length === 0) {
        throw new Error(
          "Profile update was blocked by Supabase RLS. Ensure your account owns this profile or run supabase/superadmin_user_management_rpc.sql."
        );
      }

      const updatedRow = updatedRows[0];
      setLiveRecord(updatedRow);

      // Sync Supabase Auth user_metadata cleanly (non-blocking if auth email differs)
      await supabase.auth
        .updateUser({
          data: {
            full_name: cleanName,
            student_id: payload.student_or_faculty_id
          }
        })
        .catch(() => {});

      const nextSnapshot = {
        ...form,
        fullName: cleanName,
        facultyId: payload.student_or_faculty_id,
        title: payload.year_level,
        program: payload.program,
        section: payload.section
      };
      setForm(nextSnapshot);
      setSavedSnapshot(nextSnapshot);

      // Sync local cache & parent dashboard sidebar/header immediately
      if (typeof window !== "undefined") {
        try {
          const prevLocal = JSON.parse(localStorage.getItem("student_profile") || "{}");
          localStorage.setItem(
            "student_profile",
            JSON.stringify({
              ...prevLocal,
              name: cleanName,
              studentId: payload.student_or_faculty_id,
              email: nextSnapshot.email,
              program: payload.program,
              section: payload.section,
              yearLevel: payload.year_level
            })
          );
        } catch {
          // Ignore localStorage quota issues
        }
      }

      if (typeof onProfileUpdated === "function") {
        onProfileUpdated({
          name: cleanName,
          title: payload.year_level,
          institution: payload.program,
          email: nextSnapshot.email,
          facultyId: payload.student_or_faculty_id
        });
      }

      await logAuditAction(
        targetId,
        cleanName,
        `Updated faculty profile settings (${payload.year_level}, ${payload.section})`,
        "Standard"
      );

      showNotice("success", "Profile saved and synchronized across your Faculty Dashboard.");
    } catch (err) {
      console.warn("Admin profile save notice:", err?.message || err);
      showNotice("error", err?.message || "Failed to save profile changes.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setNotice(null);

    if (!authUser?.id) {
      showNotice("error", "Active Supabase Auth session required to update your password.");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showNotice("error", "New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice("error", "New password and confirmation do not match.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      // Optional current password verification when user provides it
      if (currentPassword.trim() && authUser.email) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email: authUser.email,
          password: currentPassword.trim()
        });
        if (verifyErr) {
          showNotice("error", "Current password is incorrect. Please check and try again.");
          setIsUpdatingPassword(false);
          return;
        }
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      await logAuditAction(
        authUser.id,
        form.fullName || authUser.email || "Faculty Instructor",
        "Updated account password from Profile Settings",
        "High"
      );

      showNotice("success", "Your password has been updated successfully.");
    } catch (err) {
      console.warn("Admin password update notice:", err?.message || err);
      showNotice("error", err?.message || "Failed to update password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendResetEmail = async () => {
    const email = authUser?.email || form.email;
    if (!email) {
      showNotice("error", "No institutional email address is linked to this account.");
      return;
    }

    setIsSendingReset(true);
    setNotice(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl("/reset-password")
      });
      if (error) throw error;
      showNotice("success", `Password reset link sent to ${email}.`);
    } catch (err) {
      console.warn("Password reset email notice:", err?.message || err);
      showNotice("error", err?.message || "Could not dispatch password reset email.");
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleTogglePref = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);

    if (key === "compactSidebar" && typeof onToggleSidebarCollapsed === "function") {
      onToggleSidebarCollapsed(nextPrefs.compactSidebar);
    }

    const userId = authUser?.id || liveRecord?.id || "default";
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`admin_prefs_${userId}`, JSON.stringify(nextPrefs));
      } catch {
        // Ignore storage errors
      }
    }

    if (authUser?.id) {
      setIsSavingPrefs(true);
      await supabase.auth
        .updateUser({
          data: {
            admin_prefs: nextPrefs
          }
        })
        .catch(() => {});
      setIsSavingPrefs(false);
    }
  };

  const accountRoleLabel = useMemo(() => {
    const r = String(liveRecord?.role || "instructor").toLowerCase();
    if (r === "superadmin") return "SuperAdmin";
    if (r === "instructor" || r === "faculty" || r === "admin") return "Faculty Instructor";
    return r;
  }, [liveRecord?.role]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAEAEA] pb-3">
        <div>
          <h2 className="text-lg font-bold text-[#002D62] font-serif flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#C5A059]" />
            Profile &amp; Application Settings
          </h2>
          <p className="text-xs text-[#666] mt-0.5">
            Live account settings synchronized with Supabase Auth and your FSUU Faculty profile.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing || isLoadingProfile}
            onClick={() => fetchLiveProfile(false)}
            className="h-8 px-3 text-xs border-[#E5E5E5] text-[#002D62] font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 text-[#C5A059] ${isRefreshing ? "animate-spin" : ""}`} />
            Sync Profile
          </Button>
        </div>
      </div>

      {/* Live Feedback Banner */}
      {notice && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-medium shadow-2xs ${
            notice.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : notice.type === "info"
              ? "bg-blue-50 border-blue-200 text-blue-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "error" ? (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer text-[11px] font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Identity Summary Banner */}
      <Card className="p-5 bg-gradient-to-r from-[#002D62] via-[#00234E] to-[#001F44] text-white border-none rounded-2xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-14 w-14 rounded-2xl bg-[#C5A059] text-[#001F44] flex items-center justify-center font-bold text-lg font-mono shadow-md shrink-0">
              {getInitials(form.fullName)}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold font-serif truncate">
                  {isLoadingProfile ? "Loading profile..." : form.fullName || "Faculty Instructor"}
                </h3>
                <Badge className="bg-white/15 text-[#DFCA95] border border-[#C5A059]/40 text-[10px] font-mono">
                  <Shield className="h-3 w-3 mr-1" /> {accountRoleLabel}
                </Badge>
                {authUser?.email_confirmed_at && (
                  <Badge className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-mono">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                  </Badge>
                )}
              </div>
              <div className="text-xs text-slate-200 flex items-center gap-3 flex-wrap font-mono">
                <span>{form.email || "No email on record"}</span>
                <span>•</span>
                <span>ID: {form.facultyId || "—"}</span>
                <span>•</span>
                <span>{form.section || "All Sections"}</span>
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right text-[10.5px] font-mono text-slate-300 space-y-1 shrink-0">
            <div className="flex sm:justify-end items-center gap-1.5 text-emerald-300 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live Cloud Session
            </div>
            <div>Last updated: {formatTimestamp(liveRecord?.updated_at)}</div>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT (2 cols): Personal & Institutional Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 bg-white border-[#E5E5E5] shadow-sm rounded-2xl">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0F0F0]">
                <div>
                  <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-2">
                    <User className="h-4 w-4 text-[#C5A059]" />
                    Personal &amp; Faculty Information
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Updates your live faculty identity across dashboards, grading logs, and official PDF exports.
                  </p>
                </div>
                {isDirty && (
                  <Badge className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-mono">
                    Unsaved Changes
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#1E293B]">Full Legal Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    placeholder="e.g. Prof. Orlando Ritchie R. Natonton"
                    className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62] bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#1E293B] flex items-center justify-between">
                    <span>Institutional Email</span>
                    {form.email && (
                      <button
                        type="button"
                        onClick={() => handleCopy("email", form.email)}
                        className="text-[10px] text-[#002D62] hover:underline font-mono inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === "email" ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </label>
                  <input
                    type="email"
                    disabled
                    value={form.email}
                    className="w-full p-2.5 text-xs font-mono border border-[#E5E5E5] rounded-xl bg-[#F8F9FA] text-slate-500 cursor-not-allowed"
                  />
                  <p className="text-[10px] text-slate-400">
                    Managed via SuperAdmin IAM to protect login credentials.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#1E293B]">Faculty / Employee ID</label>
                  <input
                    type="text"
                    value={form.facultyId}
                    onChange={(e) => setForm((prev) => ({ ...prev, facultyId: e.target.value }))}
                    placeholder="e.g. FAC-2026-001"
                    className="w-full p-2.5 text-xs font-mono border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62] bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#1E293B]">Title / Designation</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Dean / Lead Instructor"
                    className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62] bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#1E293B]">Assigned Sections</label>
                  <input
                    type="text"
                    value={form.section}
                    onChange={(e) => setForm((prev) => ({ ...prev, section: e.target.value }))}
                    placeholder="e.g. All Sections or Section Alpha"
                    className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62] bg-white"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#1E293B] flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[#C5A059]" />
                    Department / College
                  </label>
                  <input
                    type="text"
                    value={form.program}
                    onChange={(e) => setForm((prev) => ({ ...prev, program: e.target.value }))}
                    placeholder="e.g. College of Criminal Justice Education"
                    className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62] bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#EAEAEA] flex items-center justify-between gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!isDirty || isSavingProfile}
                  onClick={() => savedSnapshot && setForm(savedSnapshot)}
                  className="text-xs border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset Changes
                </Button>

                <Button
                  type="submit"
                  disabled={isSavingProfile || !isDirty}
                  className="bg-[#002D62] hover:bg-[#001F44] text-white text-xs font-semibold px-6 py-2 h-auto rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5 mr-1.5 text-[#C5A059]" /> Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>

          {/* Session & Account Metadata Card */}
          <Card className="p-5 bg-white border-[#E5E5E5] shadow-sm rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                Active Session Metadata
              </h3>
              {typeof onLogout === "function" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onLogout}
                  className="h-7 px-3 text-[11px] border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <LogOut className="h-3 w-3 mr-1" /> Sign Out
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] text-slate-400 uppercase">Account UUID</div>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <span className="text-[#002D62] font-bold truncate">
                    {authUser?.id ? `${authUser.id.slice(0, 12)}...` : "Local Session"}
                  </span>
                  {authUser?.id && (
                    <button
                      type="button"
                      onClick={() => handleCopy("uuid", authUser.id)}
                      className="text-slate-400 hover:text-[#002D62] cursor-pointer"
                      title="Copy full UUID"
                    >
                      {copiedField === "uuid" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Last Sign-In
                </div>
                <div className="mt-1 text-slate-700 font-semibold truncate">
                  {formatTimestamp(authUser?.last_sign_in_at)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] text-slate-400 uppercase">Account Created</div>
                <div className="mt-1 text-slate-700 font-semibold truncate">
                  {formatTimestamp(liveRecord?.created_at || authUser?.created_at)}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT (1 col): Account Security & Platform Preferences */}
        <div className="space-y-6">
          {/* Account Security */}
          <Card className="p-6 bg-white border-[#E5E5E5] shadow-sm rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#C5A059]" />
              Account Security
            </h3>

            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#1E293B]">
                  Current Password <span className="text-slate-400 font-normal">(for verification)</span>
                </label>
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#1E293B]">New Password *</label>
                <div className="relative">
                  <input
                    type={showNewPwd ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full p-2.5 pr-9 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#002D62] cursor-pointer"
                    aria-label={showNewPwd ? "Hide password" : "Show password"}
                  >
                    {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {newPassword && (
                  <div className="space-y-1 pt-0.5">
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full transition-all ${pwdStrength.color}`}
                        style={{ width: `${pwdStrength.score}%` }}
                      />
                    </div>
                    <div className={`text-[10px] font-mono font-semibold ${pwdStrength.textColor}`}>
                      Strength: {pwdStrength.label}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[#1E293B]">Confirm New Password *</label>
                <input
                  type={showNewPwd ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-2.5 text-xs border border-[#E5E5E5] rounded-xl focus:outline-none focus:border-[#002D62]"
                />
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-[10px] text-rose-600 font-medium">Passwords do not match.</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isUpdatingPassword || !newPassword || newPassword !== confirmPassword}
                className="w-full text-xs font-semibold bg-[#002D62] hover:bg-[#001F44] text-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isUpdatingPassword ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Updating...
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 mr-1.5 text-[#C5A059]" /> Update Password
                  </>
                )}
              </Button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                disabled={isSendingReset || !form.email}
                onClick={handleSendResetEmail}
                className="w-full text-xs font-semibold border-[#002D62]/30 text-[#002D62] hover:bg-[#002D62] hover:text-white rounded-xl cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5 mr-1.5" />
                {isSendingReset ? "Sending Link..." : "Email Password Reset Link"}
              </Button>
            </div>
          </Card>

          {/* Platform Preferences (Persisted to Supabase Auth Metadata + localStorage) */}
          <Card className="p-6 bg-white border-[#E5E5E5] shadow-sm rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#002D62] font-serif flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#C5A059]" />
                Platform Preferences
              </h3>
              {isSavingPrefs && (
                <span className="text-[10px] font-mono text-emerald-700">Saving...</span>
              )}
            </div>

            <div className="space-y-3 text-xs text-[#333]">
              {[
                {
                  key: "emailNotifications",
                  label: "Email Notifications",
                  desc: "Alerts for new student submissions"
                },
                {
                  key: "liveSubmissionToasts",
                  label: "Live Submission Banners",
                  desc: "Instant popup when a student submits"
                },
                {
                  key: "autoRefreshGradebook",
                  label: "Auto-Sync Gradebook",
                  desc: "Refresh live scores when opening tabs"
                },
                {
                  key: "compactSidebar",
                  label: "Compact Sidebar Layout",
                  desc: "Collapse left navigation bar"
                }
              ].map((item) => {
                const checked = Boolean(prefs[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold text-[#1E293B]">{item.label}</div>
                      <div className="text-[10px] text-slate-400">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleTogglePref(item.key)}
                      className="h-4 w-4 rounded border-slate-300 accent-[#002D62] cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
