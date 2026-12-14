import Link from "next/link";
import { COMPANY } from "@/lib/company";

/** Rahmen für Impressum und Datenschutz (öffentliche Seiten, siehe PUBLIC_PATHS in src/proxy.ts). */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-sm leading-relaxed">
      <Link href="/login" className="text-muted hover:text-white">
        ← Zurück
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      {updated && <p className="mt-2 text-muted">Stand: {updated}</p>}
      {children}
      <LegalLinks className="mt-12" />
    </main>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 space-y-3 [&_a]:text-lime [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Anschrift der Anbieterin als Block. */
export function CompanyAddress() {
  return (
    <p>
      {COMPANY.name}
      <br />
      {COMPANY.street}
      <br />
      {COMPANY.city}
      <br />
      {COMPANY.country}
    </p>
  );
}

/** Hinweis, dass die App kein Angebot der Armee ist (Login, Profil, Impressum). */
export const ARMY_DISCLAIMER =
  "Der Grenadier Trainer ist ein privates Angebot und steht in keiner Verbindung zur Schweizer Armee oder zum VBS.";

/** Kleine Fusszeile mit Links zu Impressum und Datenschutz. */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <p className={`flex justify-center gap-4 text-xs text-muted ${className}`}>
      <Link href="/impressum" className="underline underline-offset-2 hover:text-white">
        Impressum
      </Link>
      <Link href="/datenschutz" className="underline underline-offset-2 hover:text-white">
        Datenschutz
      </Link>
    </p>
  );
}
