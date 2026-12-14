import { Check, LoaderCircle } from "lucide-react";

/** Drehendes Lade-Symbol für Buttons, während eine Aktion läuft. */
export function Spinner({ size = 18, className = "" }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} strokeWidth={2.4} className={`animate-spin ${className}`} aria-label="Lädt" />;
}

/** Häkchen, das nach erfolgreichem Speichern kurz einploppt. */
export function SavedCheck({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`animate-check ${className}`}>
      <Check size={size} strokeWidth={3} aria-label="Gespeichert" />
    </span>
  );
}
