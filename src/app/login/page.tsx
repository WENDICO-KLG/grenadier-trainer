import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "./login-form";

const ERRORS: Record<string, string> = {
  google: "Die Anmeldung mit Google konnte nicht gestartet werden. Bitte versuche es nochmals.",
  auth: "Die Anmeldung wurde abgebrochen oder ist fehlgeschlagen. Bitte versuche es nochmals.",
};

// Server-Komponente: Logo und Texte ohne Hydration, nur das Formular läuft im Client
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { error } = await searchParams;
  const initialError = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-10">
        <Image
          src="/logo.png"
          alt="Grenadier Trainer Logo"
          width={72}
          height={72}
          preload
          className="mb-6 rounded-[1.25rem] ring-1 ring-line"
        />
        <h1 className="text-3xl font-semibold tracking-tight">Grenadier Trainer</h1>
        <p className="mt-2 text-muted">
          Bereite dich gezielt auf den Sporttest der Eignungsprüfung vor.
        </p>
      </div>

      <LoginForm initialError={initialError} />

      <p className="mt-8 text-center text-xs text-muted">
        <Link href="/datenschutz" className="underline underline-offset-2 hover:text-white">
          Datenschutz
        </Link>
      </p>
    </main>
  );
}
