import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "../env";
import { homeForRole } from "../navigation";

const AREAS: Array<{ prefix: string; role: string }> = [
  { prefix: "/dashboard", role: "patient" },
  { prefix: "/reception", role: "reception" },
  { prefix: "/doctor", role: "doctor" },
];

/**
 * Refreshes the Supabase session cookie and enforces role-based routing:
 * signed-out users go to /login; a patient cannot open /reception and so on.
 * API routes do their own checks and are not redirected here.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const path = request.nextUrl.pathname;

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (path.startsWith("/api")) return supabaseResponse;

  const area = AREAS.find((a) => path === a.prefix || path.startsWith(`${a.prefix}/`));
  if (!area && path !== "/login") return supabaseResponse;

  const redirectTo = (target: string) => {
    const response = NextResponse.redirect(new URL(target, request.url));
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  };

  if (!user) {
    return area ? redirectTo(`/login?next=${encodeURIComponent(path)}`) : supabaseResponse;
  }

  let role = (user.app_metadata?.role as string | undefined) ?? null;
  if (!role) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    role = (data?.role as string | undefined) ?? "patient";
  }

  if (path === "/login") return redirectTo(homeForRole(role));
  if (area && area.role !== role) return redirectTo(homeForRole(role));
  return supabaseResponse;
}
