import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export async function POST(request) {
  try {
    if (!SUPABASE_SERVICE_ROLE_KEY) {
      return Response.json(
        {
          success: false,
          code: "MISSING_SERVICE_ROLE_KEY",
          error:
            "SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it to .env.local (and Vercel Environment Variables) for automatic email confirmation."
        },
        { status: 503 }
      );
    }

    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!token) {
      return Response.json(
        { success: false, error: "Unauthorized: Missing SuperAdmin access token." },
        { status: 401 }
      );
    }

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Verify caller token directly with adminClient
    const {
      data: { user: callerUser },
      error: callerError
    } = await adminClient.auth.getUser(token);

    if (callerError || !callerUser) {
      return Response.json(
        { success: false, error: "Unauthorized: Invalid or expired session." },
        { status: 401 }
      );
    }

    const { data: callerProfile } = await adminClient
      .from("profiles")
      .select("role, full_name")
      .eq("id", callerUser.id)
      .single();

    const isSuperAdmin =
      String(callerProfile?.role || "").toLowerCase() === "superadmin" ||
      String(callerUser?.user_metadata?.role || "").toLowerCase() === "superadmin";

    if (!isSuperAdmin) {
      return Response.json(
        { success: false, error: "Forbidden: Only SuperAdmin accounts can provision Admin/Faculty." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const fullName = String(body?.fullName || "").trim();
    const password = String(body?.password || "").trim() || "user123";
    const facultyId =
      String(body?.studentOrFacultyId || "").trim() ||
      `FAC-${Date.now().toString().slice(-4)}`;
    const program =
      String(body?.program || "").trim() || "College of Criminal Justice Education";
    const section = String(body?.section || "").trim() || "All Sections";
    const yearLevel = String(body?.yearLevel || "").trim() || "Faculty";

    if (!email || !fullName) {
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

    // 1. Create confirmed Auth user (auto-confirms email immediately — ready to sign in!)
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        student_id: facultyId,
        role: "instructor"
      }
    });

    if (createError || !created?.user?.id) {
      return Response.json(
        {
          success: false,
          error: createError?.message || "Failed to create confirmed Admin/Faculty auth account."
        },
        { status: 400 }
      );
    }

    const newUserId = created.user.id;

    // 2. Upsert Admin/Faculty profile
    const { data: profileData, error: profileError } = await adminClient
      .from("profiles")
      .upsert({
        id: newUserId,
        full_name: fullName,
        email,
        student_or_faculty_id: facultyId,
        role: "instructor",
        section,
        program,
        year_level: yearLevel,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (profileError) {
      return Response.json(
        { success: false, error: profileError.message || "Auth user created, but profile save failed." },
        { status: 500 }
      );
    }

    // 3. Log audit trail
    try {
      await adminClient.from("audit_logs").insert({
        actor_id: callerUser.id,
        actor_name: callerProfile?.full_name || "System Administrator",
        action: `Provisioned auto-confirmed Admin/Faculty account: ${fullName} (${email})`,
        ip_address: "127.0.0.1",
        severity: "High"
      });
    } catch {
      // Non-blocking audit log fallback
    }

    return Response.json({
      success: true,
      emailConfirmed: true,
      profile: profileData
    });
  } catch (err) {
    console.error("Error in create-faculty route:", err);
    return Response.json(
      { success: false, error: err?.message || "Unexpected server error creating Admin/Faculty." },
      { status: 500 }
    );
  }
}
