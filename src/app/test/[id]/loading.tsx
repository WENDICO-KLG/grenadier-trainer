import { LoadingBar } from "@/components/skeleton";

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Lädt"
      className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1rem)]"
    >
      <LoadingBar />
      <div className="mb-4 flex items-center gap-3">
        <div className="h-11 w-11 rounded-full skeleton" />
        <div className="h-4 w-32 rounded-full skeleton" />
      </div>
      <div className="mx-auto aspect-square w-full max-w-[min(15rem,32dvh)] rounded-3xl skeleton" />
      <div className="mt-6 space-y-3">
        <div className="h-4 w-full rounded-full skeleton" />
        <div className="h-4 w-5/6 rounded-full skeleton" />
      </div>
      <div className="mt-auto mb-8 h-16 rounded-2xl skeleton" />
    </main>
  );
}
