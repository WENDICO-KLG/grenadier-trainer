// Wird bei jedem Seitenwechsel neu eingehängt: Skelett und danach der echte Inhalt blenden
// weich ein (.page-enter in globals.css), statt hart zu springen.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
