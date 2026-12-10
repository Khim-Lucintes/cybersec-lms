import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const ALLOWED_FACULTY_ROLES = new Set(["instructor", "faculty", "admin", "superadmin"]);

function missingKeyResponse() {
  return Response.json(
    {
      success: false,
      code: "MISSING_SERVICE_ROLE_KEY",
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server."
    },
    { status: 503 }
  );
}

async function authorizeFacultyCaller(request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return { errorResponse: missingKeyResponse() };
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      errorResponse: Response.json(
        { success: false, code: "NO_TOKEN", error: "Unauthorized: Missing session token." },
        { status: 401 }
      )
    };
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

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
    .maybeSingle();

  const resolvedRole = String(
    callerProfile?.role || callerUser?.user_metadata?.role || ""
  ).toLowerCase();

  if (!ALLOWED_FACULTY_ROLES.has(resolvedRole)) {
    return {
      errorResponse: Response.json(
        { success: false, error: "Forbidden: Faculty or Admin clearance required." },
        { status: 403 }
      )
    };
  }

  return { adminClient, callerUser, callerProfile };
}

async function ensureCourseEnrollmentRecord(adminClient, studentId) {
  try {
    const { data: courseData } = await adminClient
      .from("courses")
      .select("id")
      .limit(1)
      .maybeSingle();

    if (!courseData?.id) return { enrolled: false };

    const { data: existing } = await adminClient
      .from("grading_records")
      .select("id")
      .eq("student_id", studentId)
      .eq("course_id", courseData.id)
      .limit(1);

    if (existing && existing.length > 0) {
      return { enrolled: true, recordId: existing[0].id };
    }

    const { data: inserted } = await adminClient
      .from("grading_records")
      .insert({
        student_id: studentId,
        course_id: courseData.id,
        prelim_exam: 0,
        midterm_exam: 0,
        semi_final_exam: 0,
        final_exam: 0,
        classwork_mean: 0,
        updated_at: new Date().toISOString()
      })
      .select("id")
      .maybeSingle();

    return { enrolled: true, recordId: inserted?.id || null };
  } catch {
    return { enrolled: false };
  }
}

async function safeAuditLog(adminClient, callerUser, callerProfile, action) {
  try {
    await adminClient.from("audit_logs").insert({
      actor_id: callerUser.id,
      actor_name: callerProfile?.full_name || callerUser.email || "Faculty Instructor",
      action,
      ip_address: "127.0.0.1",
      severity: "Standard"
    });
  } catch {
    // Non-blocking audit log
  }
}

/**
 * GET /api/faculty/students?q=...
 * Search existing student/user accounts in Supabase for enrollment.
 */
export async function GET(request) {
  try {
    const auth = await authorizeFacultyCaller(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { adminClient } = auth;

    const { searchParams } = new URL(request.url);
    const q = String(searchParams.get("q") || "").trim().toLowerCase();

    const [profilesRes, gradesRes] = await Promise.all([
      adminClient
        .from("profiles")
        .select("id, full_name, email, student_or_faculty_id, role, section, program, year_level, created_at")
        .order("created_at", { ascending: false }),
      adminClient.from("grading_records").select("student_id")
    ]);

    if (profilesRes.error) {
      return Response.json(
        { success: false, error: profilesRes.error.message || "Failed to search accounts." },
        { status: 500 }
      );
    }

    const enrolledSet = new Set((gradesRes?.data || []).map((g) => String(g.student_id)));

    const accounts = (profilesRes.data || [])
      .filter((p) => {
        const r = String(p.role || "student").toLowerCase();
        // Exclude privileged staff accounts from student enrollment list
        if (r === "superadmin" || r === "instructor" || r === "faculty" || r === "admin") {
          return false;
        }
        if (!q) return true;
        return (
          String(p.full_name || "").toLowerCase().includes(q) ||
          String(p.email || "").toLowerCase().includes(q) ||
          String(p.student_or_faculty_id || "").toLowerCase().includes(q) ||
          String(p.section || "").toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        ...p,
        isEnrolledInCourse: enrolledSet.has(String(p.id))
      }));

    return Response.json({ success: true, accounts });
  } catch (err) {
    console.error("GET /api/faculty/students error:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected error searching accounts." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/faculty/students
 * mode: "create" -> Creates a new auto-confirmed student Auth account + profile + CDI 409 enrollment
 * mode: "enroll" -> Enrolls / assigns an existing account (by userId or email) into CDI 409 & target section
 */
export async function POST(request) {
  try {
    const auth = await authorizeFacultyCaller(request);
    if (auth.errorResponse) return auth.errorResponse;
    const { adminClient, callerUser, callerProfile } = auth;

    const body = await request.json();
    const mode = String(body?.mode || "create").toLowerCase();

    if (mode === "create") {
      const fullName = String(body?.fullName || "").trim();
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "").trim() || "user123";
      const studentId =
        String(body?.studentId || "").trim() ||
        `2210000${Math.floor(1000 + Math.random() * 9000)}`;
      const section = String(body?.section || "").trim() || "Section Alpha";
      const program =
        String(body?.program || "").trim() || "Bachelor of Science in Criminology";
      const yearLevel = String(body?.yearLevel || "").trim() || "4th Year";

      if (!fullName || !email) {
        return Response.json(
          { success: false, error: "Full Name and Institutional Email are required." },
          { status: 400 }
        );
      }
      if (password.length < 6) {
        return Response.json(
          { success: false, error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      // Check if an account with this email already exists in profiles
      const { data: existingProf } = await adminClient
        .from("profiles")
        .select("id, full_name, email, role")
        .ilike("email", email)
        .limit(1)
        .maybeSingle();

      if (existingProf?.id) {
        return Response.json(
          {
            success: false,
            code: "ALREADY_EXISTS",
            existingAccount: existingProf,
            error: `An account with email ${email} already exists. Switch to "Enroll Existing Account" to enroll them.`
          },
          { status: 409 }
        );
      }

      // Create auto-confirmed student Auth account
      const { data: createdAuth, error: authErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          student_id: studentId,
          role: "student"
        }
      });

      if (authErr || !createdAuth?.user?.id) {
        const msg = String(authErr?.message || "Failed to create student account.");
        const alreadyExists =
          msg.toLowerCase().includes("already") || msg.toLowerCase().includes("registered");
        return Response.json(
          {
            success: false,
            code: alreadyExists ? "ALREADY_EXISTS" : "AUTH_CREATE_FAILED",
            error: alreadyExists
              ? `An Auth account for ${email} already exists. Use "Enroll Existing Account" to enroll them.`
              : msg
          },
          { status: alreadyExists ? 409 : 400 }
        );
      }

      const newUserId = createdAuth.user.id;

      // Save profile
      const { data: profileData, error: profileErr } = await adminClient
        .from("profiles")
        .upsert({
          id: newUserId,
          full_name: fullName,
          email,
          student_or_faculty_id: studentId,
          role: "student",
          section,
          program,
          year_level: yearLevel,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (profileErr) {
        return Response.json(
          { success: false, error: profileErr.message || "Auth user created, but saving profile failed." },
          { status: 500 }
        );
      }

      // Enroll in CDI 409 grading_records
      await ensureCourseEnrollmentRecord(adminClient, newUserId);

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Created & enrolled new student account: ${fullName} (${email}, ${section})`
      );

      return Response.json({
        success: true,
        emailConfirmed: true,
        passwordUsed: password,
        profile: profileData
      });
    }

    if (mode === "enroll") {
      const targetUserId = String(body?.userId || "").trim();
      const targetEmail = String(body?.email || "").trim().toLowerCase();
      const section = String(body?.section || "").trim() || "Section Alpha";
      const program = String(body?.program || "").trim();
      const yearLevel = String(body?.yearLevel || "").trim();
      const studentId = String(body?.studentId || "").trim();
      const fullName = String(body?.fullName || "").trim();

      if (!targetUserId && !targetEmail) {
        return Response.json(
          { success: false, error: "Select an existing student or enter their institutional email." },
          { status: 400 }
        );
      }

      // 1. Locate existing profile by userId or email
      let existingProfile = null;
      if (targetUserId) {
        const { data } = await adminClient
          .from("profiles")
          .select("*")
          .eq("id", targetUserId)
          .maybeSingle();
        existingProfile = data || null;
      }
      if (!existingProfile && targetEmail) {
        const { data } = await adminClient
          .from("profiles")
          .select("*")
          .ilike("email", targetEmail)
          .limit(1)
          .maybeSingle();
        existingProfile = data || null;
      }

      // 2. If not in profiles yet, search auth.users by email (handles orphaned Auth accounts!)
      let resolvedAuthUser = null;
      if (!existingProfile && targetEmail) {
        const { data: listData } = await adminClient.auth.admin.listUsers({
          page: 1,
          perPage: 1000
        });
        resolvedAuthUser =
          (listData?.users || []).find(
            (u) => String(u.email || "").toLowerCase() === targetEmail
          ) || null;
      }

      const resolvedId = existingProfile?.id || resolvedAuthUser?.id;
      if (!resolvedId) {
        return Response.json(
          {
            success: false,
            error: `No existing account found for "${targetEmail || targetUserId}". Switch to "Create New Student" to create a brand-new account.`
          },
          { status: 404 }
        );
      }

      // Guard against accidentally converting staff into students
      const existingRole = String(existingProfile?.role || "").toLowerCase();
      if (
        existingRole === "superadmin" ||
        existingRole === "instructor" ||
        existingRole === "faculty" ||
        existingRole === "admin"
      ) {
        return Response.json(
          {
            success: false,
            error: `That account belongs to a ${existingRole} and cannot be enrolled as a student.`
          },
          { status: 400 }
        );
      }

      const finalEmail = existingProfile?.email || resolvedAuthUser?.email || targetEmail;
      const finalName =
        fullName ||
        existingProfile?.full_name ||
        resolvedAuthUser?.user_metadata?.full_name ||
        (finalEmail ? finalEmail.split("@")[0] : "Enrolled Student");
      const finalStudentId =
        studentId ||
        existingProfile?.student_or_faculty_id ||
        resolvedAuthUser?.user_metadata?.student_id ||
        `2210000${Math.floor(1000 + Math.random() * 9000)}`;

      // Upsert enrolled student profile
      const { data: savedProfile, error: saveErr } = await adminClient
        .from("profiles")
        .upsert({
          id: resolvedId,
          full_name: finalName,
          email: finalEmail,
          student_or_faculty_id: finalStudentId,
          role: "student",
          section,
          program: program || existingProfile?.program || "Bachelor of Science in Criminology",
          year_level: yearLevel || existingProfile?.year_level || "4th Year",
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (saveErr) {
        return Response.json(
          { success: false, error: saveErr.message || "Failed to enroll existing student profile." },
          { status: 500 }
        );
      }

      // Confirm their email in Auth if unconfirmed (non-blocking for legacy rows)
      await adminClient.auth.admin
        .updateUserById(resolvedId, {
          email_confirm: true,
          user_metadata: {
            full_name: finalName,
            student_id: finalStudentId,
            role: "student"
          }
        })
        .catch(() => {});

      // Ensure CDI 409 grading_records enrollment exists
      await ensureCourseEnrollmentRecord(adminClient, resolvedId);

      await safeAuditLog(
        adminClient,
        callerUser,
        callerProfile,
        `Enrolled existing student account into ${section}: ${finalName} (${finalEmail})`
      );

      return Response.json({
        success: true,
        profile: savedProfile
      });
    }

    return Response.json({ success: false, error: `Invalid mode: ${mode}` }, { status: 400 });
  } catch (err) {
    console.error("POST /api/faculty/students error:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected server error." },
      { status: 500 }
    );
  }
}
