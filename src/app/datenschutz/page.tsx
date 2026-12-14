import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Datenschutz – Grenadier Trainer",
};

const CONTACT_EMAIL = "info.wendico@gmail.com";
const UPDATED = "14. Dezember 2026";

// Öffentliche Seite (siehe PUBLIC_PATHS in src/proxy.ts) – wird u. a. im Google-Zustimmungsbildschirm verlinkt.
export default function DatenschutzPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-sm leading-relaxed">
      <Link href="/login" className="text-muted hover:text-white">
        ← Zurück
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Datenschutzerklärung</h1>
      <p className="mt-2 text-muted">Stand: {UPDATED}</p>

      <Section title="1. Verantwortlich">
        <p>
          Wendico KLG
          <br />
          E-Mail: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p>
          Diese Erklärung gilt für die Web-App «Grenadier Trainer» (grenadier-aushebung.netlify.app). Wir bearbeiten
          Personendaten nach dem Schweizer Datenschutzgesetz (DSG) und, soweit anwendbar, nach der
          EU-Datenschutz-Grundverordnung (DSGVO).
        </p>
      </Section>

      <Section title="2. Welche Daten wir bearbeiten">
        <ul>
          <li>
            <b>Konto:</b> E-Mail-Adresse und – bei Registrierung mit E-Mail – ein verschlüsselt gespeichertes Passwort.
            Bei Anmeldung mit Google erhalten wir von Google deinen Namen, deine E-Mail-Adresse und den Link zu deinem
            Google-Profilbild. Diese Angaben werden in deinem Anmeldekonto gespeichert; in deinem Profil in der App
            verwenden wir davon nur den Vornamen.
          </li>
          <li>
            <b>Profil:</b> Vorname, Datum deiner Eignungsprüfung, optional ein Profilbild, ein Freundescode und die
            Einstellung, ob andere dich finden können.
          </li>
          <li>
            <b>Training:</b> deine Ziele, Rekorde und Testresultate pro Übung.
          </li>
          <li>
            <b>Soziale Funktionen:</b> Freundschaftsanfragen und -verbindungen sowie Kommentare, die du schreibst.
          </li>
          <li>
            <b>Standort (GPS):</b> nur während eines Marsch-Tests und nur mit deiner Erlaubnis im Browser. Die Position
            wird auf deinem Gerät zur Berechnung von Distanz und Tempo verwendet; gespeichert wird nur das Resultat,
            nicht die Route.
          </li>
          <li>
            <b>Technische Daten:</b> beim Aufruf der App fallen bei unseren Anbietern Server-Logs an (z. B.
            IP-Adresse, Zeitpunkt, Browser). Im Browser speichern wir Anmelde-Cookies und eine Einstellung für den
            Hinweis «App installieren».
          </li>
        </ul>
      </Section>

      <Section title="3. Zweck">
        <p>
          Wir verwenden die Daten ausschliesslich, um dir die App bereitzustellen: Anmeldung, Speichern deines
          Trainingsfortschritts, Prognose für den Sporttest und die Funktionen mit Freunden. Es gibt keine Werbung, kein
          Tracking und keine Analyse-Tools, und wir verkaufen keine Daten.
        </p>
      </Section>

      <Section title="4. Wer deine Daten sieht">
        <p>
          Deine Trainingsdaten siehst nur du. Freunde, die du bestätigt hast, sehen deinen Vornamen, dein Profilbild,
          dein Prüfungsdatum und deine Resultate. Wenn du «auffindbar» eingeschaltet hast, sehen andere angemeldete
          Benutzer deinen Vornamen und dein Profilbild in der Mitgliederliste.
        </p>
      </Section>

      <Section title="5. Dienstleister">
        <p>Für den Betrieb setzen wir folgende Anbieter ein, die Daten in unserem Auftrag bearbeiten:</p>
        <ul>
          <li>
            <b>Supabase</b> (Supabase Inc., USA) – Datenbank, Anmeldung und Speicher für Profilbilder.
          </li>
          <li>
            <b>Netlify</b> (Netlify Inc., USA) – Hosting der Web-App.
          </li>
          <li>
            <b>Google</b> (Google LLC, USA / Google Ireland Ltd.) – nur wenn du «Weiter mit Google» wählst.
          </li>
          <li>
            <b>swisstopo</b> (Bundesamt für Landestopografie, Schweiz) – Kartenkacheln für die Marsch-Karte; dabei wird
            deine IP-Adresse an swisstopo übermittelt.
          </li>
        </ul>
        <p>
          Bei Anbietern in den USA kann eine Übermittlung in ein Land ohne gleichwertigen Datenschutz erfolgen. Wir
          stützen uns dabei auf die Standardvertragsklauseln bzw. das Swiss-U.S. und EU-U.S. Data Privacy Framework der
          jeweiligen Anbieter.
        </p>
      </Section>

      <Section title="6. Aufbewahrung und Löschung">
        <p>
          Wir speichern deine Daten, solange dein Konto besteht. Profilbild und einzelne Resultate kannst du in der App
          selbst löschen. Möchtest du dein ganzes Konto löschen, schreib uns an{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>; wir löschen dann alle zugehörigen Daten.
        </p>
      </Section>

      <Section title="7. Deine Rechte">
        <p>
          Du kannst jederzeit Auskunft über deine Daten verlangen sowie deren Berichtigung, Löschung oder Herausgabe.
          Melde dich dafür per E-Mail. Du hast zudem das Recht, dich bei der zuständigen Aufsichtsbehörde zu beschweren
          (in der Schweiz beim EDÖB).
        </p>
      </Section>

      <Section title="8. Änderungen">
        <p>Wir passen diese Erklärung an, wenn sich die App ändert. Es gilt die jeweils hier veröffentlichte Fassung.</p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 space-y-3 [&_a]:text-lime [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
