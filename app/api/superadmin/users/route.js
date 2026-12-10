import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const ALLOWED_ROLES = new Set(["student", "instructor", "superadmin"]);

function getMissingServiceRoleResponse() {
  return Response.json(
    {
      success: false,
      code: "MISSING_SERVICE_ROLE_KEY",
      error:
        "SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it to .env.local (and deployment env vars) for full server-side Auth management."
    },
    { status: 503 }
  );
}

async function authorizeSuperAdmin(request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return { errorResponse: getMissingServiceRoleResponse() };
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      errorResponse: Response.json(
        { success: false, error: "Unauthorized: Missing SuperAdmin access token." },
        { status: 401 }
      )
    };
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  // Verify caller token directly with adminClient (works with both sb_secret_ and legacy service_role keys)
  const {
    data: { user: callerUser },
    error: callerError
  } = await adminClient.auth.getUser(token);

  if (callerError || !callerUser) {
    return {
      errorResponse: Response.json(
        { success: false, error: "Unauthorized: Invalid or expired session." },
        { status: 401 }
      )
    };
  }

  const { data: callerProfile } = await adminClient
    .from("profiles")
    .select("id, role, full_name, email")
    .eq("id", callerUser.id)
    .single();

    const isSuperAdmin =
      String(callerProfile?.role || "").toLowerCase() === "superadmin" ||
      String(callerUser?.user_metadata?.role || "").toLowerCase() === "superadmin";

    if (!isSuperAdmin) {
      return {
        errorResponse: Response.json(
          { success: false, error: "Forbidden: SuperAdmin clearance required." },
          { status: 403 }
        )
      };
    }

  return { adminClient, callerUser, callerProfile };
}

async function safeAuditLog(adminClient, callerUser, callerProfile, action, severity = "Standard") {
  try {
    await adminClient.from("audit_logs").insert({
      actor_id: callerUser.id,
      actor_name: callerProfile?.full_name || callerUser.email || "System Administrator",
      action,
      ip_address: "127.0.0.1",
      severity
    });
  } catch {
    // Non-blocking audit log
  }
}

/**
 * GET /api/superadmin/users
 * Returns all profiles enriched with Supabase Auth status (email_confirmed_at, last_sign_in_at)
 * plus live lab_submissions & lesson_assessment_attempts counts.
 */
export async function GET(request) {
  try {
    const auth = await authorizeSuperAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { adminClient } = auth;

    const [profilesRes, authUsersRes, labsRes, attemptsRes] = await Promise.all([
      adminClient.from("profiles").select("*").order("created_at", { ascending: false }),
      adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      adminClient.from("lab_submissions").select("student_id"),
      adminClient.from("lesson_assessment_attempts").select("user_id")
    ]);

    if (profilesRes.error) {
      return Response.json(
        { success: false, error: profilesRes.error.message || "Failed to load user profiles." },
        { status: 500 }
      );
    }

    const authById = new Map();
    const authUsers = !authUsersRes?.error ? authUsersRes?.data?.users || [] : [];
    const authSynced = !authUsersRes?.error && authUsers.length > 0;
    for (const u of authUsers) {
      authById.set(u.id, u);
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

    const enriched = (profilesRes.data || []).map((profile) => {
      const authUser = authById.get(profile.id);
      return {
        ...profile,
        email: profile.email || authUser?.email || "",
        auth_exists: authSynced ? Boolean(authUser) : null,
        email_confirmed_at: authUser?.email_confirmed_at || null,
        email_confirmed: authSynced ? Boolean(authUser?.email_confirmed_at) : null,
        last_sign_in_at: authUser?.last_sign_in_at || null,
        lab_count: labCounts.get(profile.id) || 0,
        assessment_count: attemptCounts.get(profile.id) || 0
      };
    });

    return Response.json({
      success: true,
      authSynced,
      users: enriched
    });
  } catch (err) {
    console.error("GET /api/superadmin/users error:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected error loading users." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/superadmin/users
 * Actions: update_profile | update_role | bulk_role | reset_password | confirm_email
 */
export async function PATCH(request) {
  try {
    const auth = await authorizeSuperAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { adminClient, callerUser, callerProfile } = auth;

    const body = await request.json();
    const action = String(body?.action || "").trim();

    if (action === "update_profile") {
      const userId = String(body?.userId || "").trim();
      if (!userId) {
        return Response.json({ success: false, error: "Missing target userId." }, { status: 400 });
      }

      const fullName = String(body?.full_name || body?.fullName || "").trim();
      const email = String(body?.email || "").trim().toLowerCase();
      const idNum = String(body?.student_or_faculty_id ?? body?.studentOrFacultyId ?? "").trim();
      const requestedRole = String(body?.role || "student").toLowerCase();
      const role = ALLOWED_ROLES.has(requestedRole) ? requestedRole : "student";
      const program = String(body?.program || "").trim();
      const section = String(body?.section || "").trim();
      const yearLevel = String(body?.year_level ?? body?.yearLevel ?? "").trim();

      if (!fullName) {
        return Response.json({ success: false, error: "Full name is required." }, { status: 400 });
      }

      // Guard against self-demotion
      if (userId === callerUser.id && role !== "superadmin") {
        return Response.json(
          { success: false, error: "You cannot demote your own active SuperAdmin account." },
          { status: 400 }
        );
      }

      // Sync Auth email & metadata if the auth user exists
      const authUpdate = {
        user_metadata: {
          full_name: fullName,
          student_id: idNum,
          role
        }
      };
      if (email) {
        authUpdate.email = email;
        authUpdate.email_confirm = true;
      }

      const { error: authErr } = await adminClient.auth.admin.updateUserById(userId, authUpdate);
      if (authErr) {
        const msg = String(authErr.message || "").toLowerCase();
        const isLegacyOrMissing =
          msg.includes("not found") || msg.includes("database error loading user");
        if (!isLegacyOrMissing) {
          return Response.json(
            { success: false, error: authErr.message || "Failed to sync Auth account." },
            { status: 400 }
          );
        }
      }

      const { data: updated, error: profErr } = await adminClient
        .from("profiles")
        .update({
          full_name: fullName,
          email,
          student_or_faculty_id: idNum || "N/A",
          role,
          program: program || "Bachelor of Science in Criminology",
          section: section || "Section Alpha",
          year_level: yearLevel || (role === "instructor" ? "Faculty" : "4th Year"),
          updated_at: new Date().toISOString()
        })
        .eq("id", userId)
        .select()
        .single();

      if (profErr) {
        return Response.json(
          { success: false, error: profErr.message || "Failed to update profile." },
          { status: 500 }
        );
      }

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Updated user profile: ${updated.full_name} (${updated.role})`,
        "Standard"
      );

      return Response.json({ success: true, profile: updated });
    }

    if (action === "update_role") {
      const userId = String(body?.userId || "").trim();
      const newRole = String(body?.role || "").toLowerCase();

      if (!userId || !ALLOWED_ROLES.has(newRole)) {
        return Response.json({ success: false, error: "Invalid userId or role." }, { status: 400 });
      }
      if (userId === callerUser.id && newRole !== "superadmin") {
        return Response.json(
          { success: false, error: "You cannot demote your own active SuperAdmin account." },
          { status: 400 }
        );
      }

      await adminClient.auth.admin
        .updateUserById(userId, { user_metadata: { role: newRole } })
        .catch(() => {});

      const { data: updated, error } = await adminClient
        .from("profiles")
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        return Response.json(
          { success: false, error: error.message || "Failed to update user role." },
          { status: 500 }
        );
      }

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Changed role of ${updated.full_name} to ${newRole}`,
        "High"
      );

      return Response.json({ success: true, profile: updated });
    }

    if (action === "bulk_role") {
      const rawIds = Array.isArray(body?.userIds) ? body.userIds : [];
      const newRole = String(body?.role || "").toLowerCase();
      const targetIds = rawIds.filter((id) => id && id !== callerUser.id);

      if (targetIds.length === 0 || !ALLOWED_ROLES.has(newRole)) {
        return Response.json(
          { success: false, error: "Select at least one other user and a valid role." },
          { status: 400 }
        );
      }

      await Promise.all(
        targetIds.map((id) =>
          adminClient.auth.admin
            .updateUserById(id, { user_metadata: { role: newRole } })
            .catch(() => {})
        )
      );

      const { data: updatedRows, error } = await adminClient
        .from("profiles")
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .in("id", targetIds)
        .select();

      if (error) {
        return Response.json(
          { success: false, error: error.message || "Bulk role update failed." },
          { status: 500 }
        );
      }

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Bulk updated ${updatedRows?.length || targetIds.length} user account(s) to role: ${newRole}`,
        "High"
      );

      return Response.json({
        success: true,
        updatedCount: updatedRows?.length || targetIds.length,
        profiles: updatedRows || []
      });
    }

    if (action === "reset_password") {
      const userId = String(body?.userId || "").trim();
      const newPassword = String(body?.password || "").trim() || "user123";

      if (!userId) {
        return Response.json({ success: false, error: "Missing target userId." }, { status: 400 });
      }
      if (newPassword.length < 6) {
        return Response.json(
          { success: false, error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      const { data: updatedAuth, error } = await adminClient.auth.admin.updateUserById(userId, {
        password: newPassword,
        email_confirm: true
      });

      if (error) {
        return Response.json(
          { success: false, error: error.message || "Failed to reset password." },
          { status: 400 }
        );
      }

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Directly reset password for ${updatedAuth?.user?.email || userId}`,
        "High"
      );

      return Response.json({ success: true, emailConfirmed: true });
    }

    if (action === "confirm_email") {
      const userId = String(body?.userId || "").trim();
      if (!userId) {
        return Response.json({ success: false, error: "Missing target userId." }, { status: 400 });
      }

      const { data: updatedAuth, error } = await adminClient.auth.admin.updateUserById(userId, {
        email_confirm: true
      });

      if (error) {
        return Response.json(
          { success: false, error: error.message || "Failed to confirm user email." },
          { status: 400 }
        );
      }

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Manually confirmed institutional email for ${updatedAuth?.user?.email || userId}`,
        "Standard"
      );

      return Response.json({
        success: true,
        email_confirmed_at: updatedAuth?.user?.email_confirmed_at || new Date().toISOString()
      });
    }

    return Response.json({ success: false, error: `Unsupported action: ${action}` }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/superadmin/users error:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected server error updating user." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/superadmin/users
 * Permanently deletes one or more users from BOTH auth.users and public.profiles.
 */
export async function DELETE(request) {
  try {
    const auth = await authorizeSuperAdmin(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { adminClient, callerUser, callerProfile } = auth;

    const body = await request.json().catch(() => ({}));
    const rawIds = Array.isArray(body?.userIds)
      ? body.userIds
      : body?.userId
      ? [body.userId]
      : [];

    const filteredIds = rawIds.filter((id) => id && id !== callerUser.id);
    if (filteredIds.length === 0) {
      return Response.json(
        {
          success: false,
          error:
            rawIds.includes(callerUser.id)
              ? "You cannot delete your own active SuperAdmin account."
              : "No valid user IDs provided for deletion."
        },
        { status: 400 }
      );
    }

    // Grab names for audit trail before deleting
    const { data: targetProfiles } = await adminClient
      .from("profiles")
      .select("id, full_name, email")
      .in("id", filteredIds);

    const errors = [];
    for (const id of filteredIds) {
      // Unlink optional foreign keys that do not have ON DELETE SET NULL
      await adminClient.from("lab_submissions").update({ graded_by: null }).eq("graded_by", id);
      await adminClient.from("audit_logs").update({ actor_id: null }).eq("actor_id", id);

      // Delete from auth.users first (ignore missing/corrupted legacy seeded auth records)
      const { error: authDelErr } = await adminClient.auth.admin.deleteUser(id);
      if (authDelErr) {
        const msg = String(authDelErr.message || "").toLowerCase();
        const ignorable = msg.includes("not found") || msg.includes("database error loading user");
        if (!ignorable) {
          errors.push(`${id}: ${authDelErr.message}`);
        }
      }
      // Ensure profile row is deleted even if no auth user existed
      const { error: profDelErr } = await adminClient.from("profiles").delete().eq("id", id);
      if (profDelErr) {
        errors.push(`${id}: ${profDelErr.message}`);
      }
    }

    if (errors.length > 0 && errors.length >= filteredIds.length) {
      return Response.json(
        { success: false, error: errors.join("; ") },
        { status: 500 }
      );
    }

    const labelList = (targetProfiles || [])
      .map((p) => `${p.full_name || "User"} (${p.email || p.id.slice(0, 8)})`)
      .join(", ");

    await safeAuditLog(
      adminClient,
      callerUser,
      callerProfile,
      `Permanently deleted ${filteredIds.length} account(s): ${labelList || filteredIds.join(", ")}`,
      "High"
    );

    return Response.json({
      success: true,
      deletedIds: filteredIds,
      deletedCount: filteredIds.length
    });
  } catch (err) {
    console.error("DELETE /api/superadmin/users error:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected error deleting user(s)." },
      { status: 500 }
    );
  }
}
