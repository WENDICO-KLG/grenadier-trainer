"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";
import { authenticate, signInWithGoogle } from "./actions";

/** Umschalter Anmelden/Registrieren + Formular – der einzige interaktive Teil der Login-Seite. */
export function LoginForm({ initialError }: { initialError?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, action, pending] = useActionState(authenticate, undefined);
  const error = state ? state.error : initialError;

  return (
    <>
      {/* Google funktioniert für Anmeldung und Registrierung gleich – daher über dem Umschalter */}
      <form action={signInWithGoogle}>
        <GoogleButton />
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        oder mit E-Mail
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-card p-1">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-11 rounded-xl text-sm font-medium transition ${
              mode === m ? "bg-card-2 text-white" : "text-muted"
            }`}
          >
            {m === "signin" ? "Anmelden" : "Registrieren"}
          </button>
        ))}
      </div>

      <form action={action} className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        {mode === "signup" && (
          <Field name="name" type="text" placeholder="Vorname" autoComplete="given-name" />
        )}
        <Field name="email" type="email" placeholder="E-Mail" autoComplete="email" required />
        <Field
          name="password"
          type="password"
          placeholder={mode === "signup" ? "Passwort (min. 8 Zeichen)" : "Passwort"}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
        />

        {error && <p className="px-1 text-sm text-red-400">{error}</p>}
        {state?.info && <p className="px-1 text-sm text-lime">{state.info}</p>}

        <button
          disabled={pending}
          className="mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-lime font-semibold text-black transition active:scale-[0.98] disabled:opacity-60"
        >
          {pending && <Spinner />}
          {pending ? "Einen Moment…" : mode === "signin" ? "Anmelden" : "Konto erstellen"}
        </button>
      </form>
    </>
  );
}

/** Eigene Komponente, damit useFormStatus den Status des Google-Formulars kennt. */
function GoogleButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-line bg-card font-medium transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? <Spinner size={20} /> : <GoogleLogo />}
      {pending ? "Weiterleitung zu Google…" : "Weiter mit Google"}
    </button>
  );
}

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

function Field(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="h-14 w-full rounded-2xl border border-line bg-card px-4 text-base outline-none placeholder:text-muted focus:border-lime"
    />
  );
}
