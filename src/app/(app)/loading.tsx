import { Bone, RowsBone, SectionBone, SkeletonPage } from "@/components/skeleton";

// Startseite (und Fallback für Seiten ohne eigenes Skelett). Erscheint sofort beim Seitenwechsel,
// weil es vorab geladen wird, bis die Daten da sind.
export default function Loading() {
  return (
    <SkeletonPage>
      <div className="mb-6 flex items-center justify-between">
        <div className="space-y-2">
          <Bone className="h-4 w-24 rounded-full" />
          <Bone className="h-8 w-48 rounded-full" />
        </div>
        <Bone className="h-12 w-12 rounded-full" />
      </div>
      <Bone className="h-36 rounded-3xl" />
      <SectionBone />
      <RowsBone count={5} />
    </SkeletonPage>
  );
}
