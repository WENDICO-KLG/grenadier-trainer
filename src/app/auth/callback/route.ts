import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
    console.error("[auth/callback] Code-Austausch fehlgeschlagen:", error.code ?? "", error.message);
  } else if (searchParams.get("error")) {
    console.error(
      "[auth/callback] Anbieter meldet Fehler:",
      searchParams.get("error"),
      searchParams.get("error_description") ?? "",
    );
  }
  // Kein Code (z. B. Google-Anmeldung abgebrochen) oder Austausch fehlgeschlagen
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
