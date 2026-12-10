import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hodnqzwltvprungcpwax.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const ALLOWED_FACULTY_ROLES = new Set(["instructor", "faculty", "admin", "superadmin"]);

async function authorizeFacultyCaller(request) {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return {
      errorResponse: Response.json(
        { success: false, error: "Server service key is not configured." },
        { status: 503 }
      )
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      errorResponse: Response.json(
        { success: false, error: "Unauthorized: Missing session token." },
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
    .select("id, role")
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

  return { adminClient };
}

export async function POST(request) {
  const { adminClient, errorResponse } = await authorizeFacultyCaller(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const id = body?.id || null;
    const basePayload = {
      section_id: body?.section_id,
      lesson_ref: String(body?.lesson_ref ?? ""),
      sort_order: Number(body?.sort_order) || 1,
      title: String(body?.title ?? "").trim(),
      description: String(body?.description ?? "").trim(),
      notes: String(body?.notes ?? "").trim(),
      reading_content: String(body?.reading_content ?? "").trim(),
      video_url: String(body?.video_url ?? "").trim(),
      is_locked: Boolean(body?.is_locked)
    };
    const isHiddenFlag = Boolean(body?.is_hidden);

    if (!basePayload.title || !basePayload.section_id) {
      return Response.json(
        { success: false, error: "Chapter and Topic title are required." },
        { status: 400 }
      );
    }

    if (id) {
      let { data, error } = await adminClient
        .from("course_lessons")
        .update({ ...basePayload, is_hidden: isHiddenFlag })
        .eq("id", id)
        .select("id");

      if (error && String(error.message || "").toLowerCase().includes("is_hidden")) {
        const fallback = await adminClient
          .from("course_lessons")
          .update(basePayload)
          .eq("id", id)
          .select("id");
        data = fallback.data;
        error = fallback.error;
      }

      if (error) {
        return Response.json({ success: false, error: error.message }, { status: 400 });
      }
      return Response.json({ success: true, id: data?.[0]?.id || id });
    } else {
      let { data, error } = await adminClient
        .from("course_lessons")
        .insert([{ ...basePayload, is_hidden: isHiddenFlag }])
        .select("id");

      if (error && String(error.message || "").toLowerCase().includes("is_hidden")) {
        const fallback = await adminClient
          .from("course_lessons")
          .insert([basePayload])
          .select("id");
        data = fallback.data;
        error = fallback.error;
      }

      if (error) {
        return Response.json({ success: false, error: error.message }, { status: 400 });
      }
      return Response.json({ success: true, id: data?.[0]?.id || null });
    }
  } catch (err) {
    return Response.json(
      { success: false, error: err?.message || "Failed to save lesson." },
      { status: 500 }
    );
  }
}
