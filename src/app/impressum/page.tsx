import type { Metadata } from "next";
import { ARMY_DISCLAIMER, CompanyAddress, LegalPage, Section } from "@/components/legal";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Impressum – Grenadier Trainer",
};

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum">
      <Section title="Anbieterin">
        <CompanyAddress />
        <p>
          Rechtsform: {COMPANY.legalForm}
          <br />
          UID: {COMPANY.uid}
        </p>
      </Section>

      <Section title="Vertretungsberechtigt">
        <p>{COMPANY.representatives.join(", ")}</p>
      </Section>

      <Section title="Kontakt">
        <p>
          E-Mail: <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          <br />
          Telefon: <a href={`tel:${COMPANY.phone.replace(/\s/g, "")}`}>{COMPANY.phone}</a>
        </p>
      </Section>

      <Section title="Kein offizielles Angebot">
        <p>
          {ARMY_DISCLAIMER} Angaben zu Disziplinen, Limiten und Noten des Sporttests basieren auf öffentlich
          zugänglichen Informationen und können von den aktuell gültigen Vorgaben abweichen. Massgebend sind immer die
          offiziellen Informationen der Armee.
        </p>
      </Section>

      <Section title="Gesundheit und Haftung">
        <p>
          Die Trainingspläne und Tipps ersetzen keine ärztliche oder fachliche Beratung. Trainiere im Rahmen deiner
          Möglichkeiten und hole bei gesundheitlichen Beschwerden zuerst ärztlichen Rat ein. Die Nutzung erfolgt auf
          eigene Verantwortung.
        </p>
        <p>
          Wir prüfen die Inhalte sorgfältig, übernehmen aber keine Gewähr für Richtigkeit, Vollständigkeit und
          Aktualität. Für Inhalte externer Links sind ausschliesslich deren Betreiber verantwortlich.
        </p>
      </Section>
    </LegalPage>
  );
}
