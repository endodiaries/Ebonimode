import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth";
import { emailWelcomeIfFirst } from "@/lib/email/notify";
import { createClient } from "@/lib/supabase/server";

/**
 * Lands here after Google sign-in, email confirmation and password-reset links.
 * Swaps the one-time code for a session cookie, then continues to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // First confirmed sign-in (email link or Google): a one-time welcome email. Never blocks sign-in.
      const meta = data.user?.user_metadata as { full_name?: string; name?: string } | undefined;
      await emailWelcomeIfFirst(supabase, meta?.full_name ?? meta?.name ?? "").catch((e) => console.error("welcome email failed", e));
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/account/sign-in?error=link`);
}
