// Bausteine für die loading.tsx-Skelette. Sie bilden die Form der echten Seite nach,
// damit beim Umschalten nichts springt.

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

/** Wrapper mit Screenreader-Hinweis und Ladebalken oben (erscheint nach 120 ms, verschwindet mit dem Inhalt). */
export function SkeletonPage({ children }: { children: React.ReactNode }) {
  return (
    <div aria-busy="true" aria-label="Lädt">
      <LoadingBar />
      {children}
    </div>
  );
}

/** Dünner Balken oben am Bildschirm, solange ein Lade-Skelett sichtbar ist (.nav-progress in globals.css). */
export function LoadingBar() {
  return <div className="nav-progress" data-loading="true" aria-hidden="true" />;
}

/** Seitentitel wie <header className="mb-6"><h1 …/></header>, optional mit Untertitel darüber. */
export function HeaderBone({ subtitle = false }: { subtitle?: boolean }) {
  return (
    <div className="mb-6 space-y-2">
      {subtitle && <Bone className="h-4 w-24 rounded-full" />}
      <Bone className="h-8 w-44 rounded-full" />
    </div>
  );
}

/** Abschnittstitel wie <SectionTitle>. */
export function SectionBone() {
  return <Bone className="mb-3 mt-8 h-3 w-24 rounded-full" />;
}

/** Karte mit Bild/Avatar links und zwei Textzeilen. */
export function RowBone({ media = "h-16 w-16 rounded-2xl" }: { media?: string }) {
  return (
    <div className="skeleton flex items-center gap-4 rounded-3xl p-3">
      <div className={`shrink-0 bg-card-2 ${media}`} />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/3 rounded-full bg-card-2" />
        <div className="h-3 w-1/3 rounded-full bg-card-2" />
      </div>
    </div>
  );
}

export function RowsBone({ count, media }: { count: number; media?: string }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }, (_, i) => (
        <RowBone key={i} media={media} />
      ))}
    </div>
  );
}
