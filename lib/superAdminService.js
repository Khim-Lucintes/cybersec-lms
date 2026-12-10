import { createClient } from "@supabase/supabase-js";
import { supabase, getAuthRedirectUrl } from "./supabaseClient";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

async function getCallerSessionToken() {
  try {
    const {
      data: { session }
    } = await supabase.auth.getSession();
    return session?.access_token || "";
  } catch {
    return "";
  }
}

async function callSuperAdminUsersApi(method, body = null) {
  const token = await getCallerSessionToken();
  if (!token) {
    return { fallback: true, code: "NO_SESSION_TOKEN" };
  }

  try {
    const res = await fetch("/api/superadmin/users", {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: body ? JSON.stringify(body) : undefined
    });

    const payload = await res.json().catch(() => ({}));

    if (res.ok && payload?.success) {
      return { ok: true, payload };
    }

    if (payload?.code === "MISSING_SERVICE_ROLE_KEY") {
      return { fallback: true, code: "MISSING_SERVICE_ROLE_KEY" };
    }

    return {
      ok: false,
      error: payload?.error || `Request failed (${res.status}).`
    };
  } catch {
    return { fallback: true, code: "NETWORK_FALLBACK" };
  }
}

/**
 * Fetch all raw profiles (students, instructors, superadmins)
 */
export async function getAllProfiles() {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching profiles:", err);
    return [];
  }
}

/**
 * Fetch live enriched user directory:
 * 1. Uses GET /api/superadmin/users (Auth email_confirmed, last_sign_in_at, lab & quiz counts) when configured.
 * 2. Gracefully falls back to profiles + superadmin_get_auth_statuses RPC + lab/assessment counts.
 */
export async function getEnrichedUsers() {
  const apiRes = await callSuperAdminUsersApi("GET");
  if (apiRes.ok && Array.isArray(apiRes.payload?.users)) {
    return {
      users: apiRes.payload.users,
      authSynced: Boolean(apiRes.payload.authSynced)
    };
  }

  // Fallback path: profiles + optional auth status RPC + activity counts
  const [profilesRes, authStatusRes, labsRes, attemptsRes] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.rpc("superadmin_get_auth_statuses").then(
      (res) => res,
      () => ({ data: null, error: true })
    ),
    supabase.from("lab_submissions").select("student_id").then(
      (res) => res,
      () => ({ data: [] })
    ),
    supabase.from("lesson_assessment_attempts").select("user_id").then(
      (res) => res,
      () => ({ data: [] })
    )
  ]);

  const rawProfiles = profilesRes?.data || [];
  const authRows = Array.isArray(authStatusRes?.data) ? authStatusRes.data : [];
  const authSynced = authRows.length > 0 && !authStatusRes?.error;

  const authMap = new Map();
  for (const row of authRows) {
    authMap.set(row.user_id, row);
  }

  const labCounts = new Map();
  for (const row of labsRes?.data || []) {
    if (row.student_id) {
      labCounts.set(row.student_id, (labCounts.get(row.student_id) || 0) + 1);
    }
  }

  const attemptCounts = new Map();
  for (const row of attemptsRes?.data || []) {
    if (row.user_id) {
      attemptCounts.set(row.user_id, (attemptCounts.get(row.user_id) || 0) + 1);
    }
  }

  const users = rawProfiles.map((profile) => {
    const authInfo = authMap.get(profile.id);
    return {
      ...profile,
      email: profile.email || authInfo?.email || "",
      auth_exists: authSynced ? Boolean(authInfo) : null,
      email_confirmed_at: authInfo?.email_confirmed_at || null,
      email_confirmed: authSynced ? Boolean(authInfo?.email_confirmed_at) : null,
      last_sign_in_at: authInfo?.last_sign_in_at || null,
      lab_count: labCounts.get(profile.id) || 0,
      assessment_count: attemptCounts.get(profile.id) || 0
    };
  });

  return { users, authSynced };
}

/**
 * Subscribe to real-time changes on public.profiles so User Management stays live automatically.
 */
export function subscribeToProfiles(onChange) {
  if (!supabase || typeof supabase.channel !== "function") {
    return () => {};
  }

  const channel = supabase
    .channel(`superadmin-profiles-live-${Date.now()}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "profiles" },
      (payload) => {
        if (typeof onChange === "function") {
          onChange(payload);
        }
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {
      // Ignore cleanup errors
    }
  };
}

/**
 * Update a user's security role (uses Admin API first, falls back to direct RLS update)
 */
export async function updateUserRole(userId, newRole, actor = null) {
  try {
    const apiRes = await callSuperAdminUsersApi("PATCH", {
      action: "update_role",
      userId,
      role: newRole
    });

    if (apiRes.ok) {
      return { success: true, profile: apiRes.payload.profile };
    }
    if (!apiRes.fallback) {
      return { success: false, error: apiRes.error };
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq("id", userId)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error(
        "Update was blocked by Supabase Row-Level Security. Run supabase/superadmin_user_management_rpc.sql or add SUPABASE_SERVICE_ROLE_KEY."
      );
    }

    const updated = data[0];
    await logAuditAction(
      actor?.id || null,
      actor?.name || "System Administrator",
      `Changed role of user ${updated.full_name} to ${newRole}`,
      "High"
    );

    return { success: true, profile: updated };
  } catch (err) {
    console.warn("Role update notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to update role." };
  }
}

/**
 * Bulk update roles for multiple users (excludes active SuperAdmin)
 */
export async function bulkUpdateUserRoles(userIds, newRole, actor = null) {
  try {
    const apiRes = await callSuperAdminUsersApi("PATCH", {
      action: "bulk_role",
      userIds,
      role: newRole
    });

    if (apiRes.ok) {
      return {
        success: true,
        updatedCount: apiRes.payload.updatedCount,
        profiles: apiRes.payload.profiles || []
      };
    }
    if (!apiRes.fallback) {
      return { success: false, error: apiRes.error };
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .in("id", userIds)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error(
        "Bulk role update was blocked by Supabase RLS. Run supabase/superadmin_user_management_rpc.sql or configure SUPABASE_SERVICE_ROLE_KEY."
      );
    }

    await logAuditAction(
      actor?.id || null,
      actor?.name || "System Administrator",
      `Bulk updated ${data.length} user(s) to role ${newRole}`,
      "High"
    );

    return { success: true, updatedCount: data.length, profiles: data };
  } catch (err) {
    console.warn("Bulk role update notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to bulk update roles." };
  }
}

/**
 * Update full profile details (syncs Auth email/metadata when server Admin API is configured)
 */
export async function updateUserProfile(userId, profileData, actor = null) {
  try {
    const apiRes = await callSuperAdminUsersApi("PATCH", {
      action: "update_profile",
      userId,
      ...profileData
    });

    if (apiRes.ok) {
      return { success: true, profile: apiRes.payload.profile };
    }
    if (!apiRes.fallback) {
      return { success: false, error: apiRes.error };
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({
        ...profileData,
        updated_at: new Date().toISOString()
      })
      .eq("id", userId)
      .select();

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error(
        "Profile update was blocked by Supabase RLS. Run supabase/superadmin_user_management_rpc.sql or configure SUPABASE_SERVICE_ROLE_KEY."
      );
    }

    const updated = data[0];
    await logAuditAction(
      actor?.id || userId,
      actor?.name || "System Administrator",
      `Updated user profile: ${updated.full_name} (${updated.role})`,
      "Standard"
    );

    return { success: true, profile: updated };
  } catch (err) {
    console.warn("Profile update notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to update profile." };
  }
}

/**
 * Provision / create a new Admin / Faculty instructor account with automatic email confirmation.
 * 1. Calls server route POST /api/superadmin/create-faculty (auth.admin.createUser with email_confirm: true).
 * 2. If SUPABASE_SERVICE_ROLE_KEY is not configured yet, falls back to isolated signUp + superadmin_confirm_user_email RPC.
 */
export async function createUserProfile(userData, actor = null) {
  try {
    const { email, password, fullName, studentOrFacultyId, section, program, yearLevel } = userData;
    const enforcedRole = "instructor";
    const finalPassword = password || "user123";

    // Path A: Official server-side Admin API (auto-confirms email immediately)
    try {
      const token = await getCallerSessionToken();

      if (token) {
        const res = await fetch("/api/superadmin/create-faculty", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            email,
            password: finalPassword,
            fullName,
            studentOrFacultyId,
            section,
            program,
            yearLevel
          })
        });

        const payload = await res.json().catch(() => ({}));

        if (res.ok && payload?.success) {
          return {
            success: true,
            emailConfirmed: Boolean(payload.emailConfirmed),
            passwordUsed: finalPassword,
            profile: payload.profile
          };
        }

        if (payload?.code !== "MISSING_SERVICE_ROLE_KEY") {
          return {
            success: false,
            error: payload?.error || "Failed to create Admin/Faculty account."
          };
        }
      }
    } catch {
      // Fall through cleanly to Path B fallback
    }

    // Path B: Isolated signUp + optional superadmin_confirm_user_email SQL RPC
    const isolatedAuthClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });

    const { data: authData, error: authError } = await isolatedAuthClient.auth.signUp({
      email,
      password: finalPassword,
      options: {
        data: {
          full_name: fullName,
          student_id: studentOrFacultyId,
          role: enforcedRole
        }
      }
    });

    if (authError) throw authError;

    const newUserId = authData?.user?.id;
    if (!newUserId) {
      throw new Error("Admin/Faculty account creation failed in Auth engine.");
    }

    // Attempt auto-confirmation via SuperAdmin-only SQL RPC if installed
    let emailConfirmed = Boolean(authData?.user?.email_confirmed_at);
    if (!emailConfirmed) {
      try {
        const { data: confirmed, error: rpcError } = await supabase.rpc(
          "superadmin_confirm_user_email",
          { target_user_id: newUserId }
        );
        if (!rpcError && confirmed) {
          emailConfirmed = true;
        }
      } catch {
        // RPC not installed yet
      }
    }

    // Upsert profile with full Admin / Faculty details
    const profilePayload = {
      id: newUserId,
      full_name: fullName,
      email: email,
      student_or_faculty_id: studentOrFacultyId || `FAC-${Date.now().toString().slice(-4)}`,
      role: enforcedRole,
      section: section || "All Sections",
      program: program || "College of Criminal Justice Education",
      year_level: yearLevel || "Faculty",
      updated_at: new Date().toISOString()
    };

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .upsert(profilePayload)
      .select()
      .single();

    if (profileError) throw profileError;

    await logAuditAction(
      actor?.id || newUserId,
      actor?.name || "System Administrator",
      `Provisioned new Admin/Faculty account: ${fullName} (${enforcedRole}) with email ${email}`,
      "High"
    );

    return { success: true, emailConfirmed, passwordUsed: finalPassword, profile: profileData };
  } catch (err) {
    console.warn("Create Admin/Faculty notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to create Admin/Faculty account." };
  }
}

/**
 * Confirm any user's email immediately (Admin API -> SQL RPC fallback)
 */
export async function confirmUserEmail(userId, userEmail = "", actor = null) {
  try {
    const apiRes = await callSuperAdminUsersApi("PATCH", {
      action: "confirm_email",
      userId
    });

    if (apiRes.ok) {
      return { success: true, email_confirmed_at: apiRes.payload.email_confirmed_at };
    }
    if (!apiRes.fallback) {
      return { success: false, error: apiRes.error };
    }

    const { data, error } = await supabase.rpc("superadmin_confirm_user_email", {
      target_user_id: userId
    });

    if (error) {
      throw new Error(
        error.message?.includes("Could not find the function")
          ? "Add SUPABASE_SERVICE_ROLE_KEY to .env.local or run supabase/superadmin_user_management_rpc.sql to confirm emails directly."
          : error.message
      );
    }

    if (!data) {
      throw new Error("Auth user record not found for email confirmation.");
    }

    await logAuditAction(
      actor?.id || null,
      actor?.name || "System Administrator",
      `Manually confirmed institutional email for ${userEmail || userId}`,
      "Standard"
    );

    return { success: true, email_confirmed_at: new Date().toISOString() };
  } catch (err) {
    console.warn("Confirm email notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to confirm email." };
  }
}

/**
 * Directly set/reset a user's password immediately via Server Admin API (default: user123)
 */
export async function resetUserPasswordDirect(userId, newPassword = "user123") {
  const apiRes = await callSuperAdminUsersApi("PATCH", {
    action: "reset_password",
    userId,
    password: newPassword
  });

  if (apiRes.ok) {
    return { success: true, passwordUsed: newPassword };
  }
  if (apiRes.fallback) {
    return {
      success: false,
      code: "REQUIRES_SERVICE_ROLE_KEY",
      error:
        "Direct password reset requires SUPABASE_SERVICE_ROLE_KEY in .env.local. Use 'Send Recovery Email' below or add the service role key."
    };
  }
  return { success: false, error: apiRes.error || "Failed to reset password." };
}

/**
 * Permanently delete a single user account (Auth + Profiles)
 */
export async function deleteUserProfile(userId, userName, actor = null) {
  try {
    // 1. Server Admin API (deletes BOTH auth.users and public.profiles)
    const apiRes = await callSuperAdminUsersApi("DELETE", { userId });
    if (apiRes.ok) {
      return { success: true, deletedAuth: true };
    }
    if (!apiRes.fallback) {
      return { success: false, error: apiRes.error };
    }

    // 2. SuperAdmin SQL RPC (deletes BOTH auth.users and public.profiles)
    const { data: rpcDeleted, error: rpcError } = await supabase
      .rpc("superadmin_delete_user", { target_user_id: userId })
      .then(
        (res) => res,
        (err) => ({ data: null, error: err })
      );

    if (!rpcError && rpcDeleted) {
      await logAuditAction(
        actor?.id || null,
        actor?.name || "System Administrator",
        `Permanently deleted user account & auth record: ${userName || userId}`,
        "High"
      );
      return { success: true, deletedAuth: true };
    }

    const rpcErrMsg = String(rpcError?.message || "");
    const rpcMissing =
      !rpcError ||
      rpcErrMsg.toLowerCase().includes("could not find the function") ||
      rpcErrMsg.toLowerCase().includes("does not exist");

    if (rpcError && !rpcMissing) {
      throw new Error(rpcErrMsg);
    }

    // 3. Direct profiles delete fallback — verify rows were actually deleted!
    const { data: deletedRows, error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", userId)
      .select("id");

    if (error) throw error;
    if (!deletedRows || deletedRows.length === 0) {
      throw new Error(
        "Delete was blocked by Supabase RLS. Make sure you ran the updated SQL in supabase/superadmin_user_management_rpc.sql and are signed in with a SuperAdmin Supabase Auth account."
      );
    }

    await logAuditAction(
      actor?.id || null,
      actor?.name || "System Administrator",
      `Deleted user profile: ${userName || userId}`,
      "High"
    );

    return { success: true, deletedAuth: false };
  } catch (err) {
    console.warn("Delete user notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to delete user profile." };
  }
}

/**
 * Bulk permanently delete multiple users (excludes active SuperAdmin)
 */
export async function bulkDeleteUsers(usersToDelete, actor = null) {
  const ids = usersToDelete.map((u) => u.id).filter(Boolean);
  if (ids.length === 0) {
    return { success: false, error: "No users selected." };
  }

  // 1. Server Admin API
  const apiRes = await callSuperAdminUsersApi("DELETE", { userIds: ids });
  if (apiRes.ok) {
    return {
      success: true,
      deletedIds: apiRes.payload.deletedIds || ids,
      deletedCount: apiRes.payload.deletedCount || ids.length,
      deletedAuth: true
    };
  }
  if (!apiRes.fallback) {
    return { success: false, error: apiRes.error };
  }

  // 2. Fallback: execute individual deleteUserProfile calls
  const deletedIds = [];
  const errors = [];
  for (const user of usersToDelete) {
    const res = await deleteUserProfile(user.id, user.full_name, actor);
    if (res.success) {
      deletedIds.push(user.id);
    } else {
      errors.push(`${user.full_name || user.email}: ${res.error}`);
    }
  }

  if (deletedIds.length === 0) {
    return {
      success: false,
      error: errors[0] || "Could not delete selected users."
    };
  }

  return {
    success: true,
    deletedIds,
    deletedCount: deletedIds.length,
    partialError: errors.length > 0 ? errors.join(" | ") : null
  };
}

/**
 * Send password reset email
 */
export async function sendPasswordReset(email, actor = null) {
  try {
    const redirectUrl = getAuthRedirectUrl("/reset-password");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl
    });

    if (error) throw error;

    await logAuditAction(
      actor?.id || null,
      actor?.name || "System Administrator",
      `Dispatched password recovery email to ${email}`,
      "Standard"
    );

    return { success: true };
  } catch (err) {
    console.warn("Password reset notice:", err?.message || err);
    return { success: false, error: err?.message || "Failed to send reset link." };
  }
}

/**
 * Fetch the latest audit logs
 */
export async function getAuditLogs() {
  try {
    const { data, error } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error("Error fetching audit logs:", err);
    return [];
  }
}

/**
 * Log a new audit action safely without blocking core user operations
 */
export async function logAuditAction(actorId, actorName, action, severity = "Standard") {
  try {
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: actorId,
      actor_name: actorName,
      action: action,
      ip_address: "127.0.0.1",
      severity: severity
    });

    if (error) {
      console.warn("Audit logging notice (Supabase audit_logs RLS):", error.message || error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("Audit log notice:", err?.message || err);
    return false;
  }
}

/**
 * Get aggregate system stats dynamically
 */
export async function getSystemStats() {
  try {
    const { count: totalUsers } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true });

    const { count: facultyCount } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .in("role", ["instructor", "faculty"]);

    const { count: studentCount } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "student");

    const { count: labSessions } = await supabase
      .from("lab_submissions")
      .select("*", { count: "exact", head: true });

    return {
      totalUsers: totalUsers || 0,
      facultyCount: facultyCount || 0,
      studentCount: studentCount || 0,
      labSessions: labSessions || 0
    };
  } catch (err) {
    console.error("Error fetching system stats:", err);
    return {
      totalUsers: 0,
      facultyCount: 0,
      studentCount: 0,
      labSessions: 0
    };
  }
}
