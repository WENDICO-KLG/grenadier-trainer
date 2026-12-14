import Image from "next/image";

/**
 * Kurze Öffnungs-Animation – reines CSS, kein JavaScript.
 * Läuft nur beim echten Laden der App (nicht bei Seitenwechseln, das Root-Layout bleibt bestehen)
 * und blendet sich nach ~0.85 s selbst aus. Nur in der installierten App (display-mode: standalone),
 * nicht im Browser und nicht bei "Bewegung reduzieren".
 */
export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <div className="splash-glow" />
      {/* Kein preload: im Browser ist der Splash ausgeblendet, das Bild wird dann gar nicht geladen */}
      <Image src="/logo.png" alt="" width={112} height={112} className="splash-logo" />
      <p className="splash-title">Grenadier Trainer</p>
      <div className="splash-bar">
        <span />
      </div>
    </div>
  );
}
