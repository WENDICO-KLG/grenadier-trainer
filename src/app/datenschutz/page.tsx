import type { Metadata } from "next";
import { CompanyAddress, LegalPage, Section } from "@/components/legal";
import { APP_DOMAIN, COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Datenschutz – Grenadier Trainer",
};

const CONTACT_EMAIL = COMPANY.email;
const UPDATED = "14. Dezember 2026";

// Öffentliche Seite – wird u. a. im Google-Zustimmungsbildschirm verlinkt.
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutzerklärung" updated={UPDATED}>

      <Section title="1. Verantwortlich">
        <CompanyAddress />
        <p>
          E-Mail: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p>
          Diese Erklärung gilt für die Web-App «Grenadier Trainer» ({APP_DOMAIN}). Wir bearbeiten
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
            <b>Resend</b> (Resend Inc., USA; Versand über Server in Irland) – Versand der Bestätigungs-E-Mails bei
            der Registrierung mit E-Mail. Dabei wird deine E-Mail-Adresse übermittelt; Öffnungen und Klicks werden nicht
            erfasst.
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
    </LegalPage>
  );
}
