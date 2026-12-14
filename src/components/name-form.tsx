"use client";

import { useState, useTransition } from "react";
import { updateProfile } from "@/app/actions";
import { SavedCheck, Spinner } from "@/components/spinner";

export function NameForm({ initial }: { initial: string | null }) {
  const [name, setName] = useState(initial ?? "");
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const dirty = name.trim() !== (initial ?? "");

  const save = () =>
    start(async () => {
      await updateProfile({ display_name: name.trim() || null });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    });

  return (
    <div className="mt-2 flex gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Dein Vorname"
        className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-card-2 px-3 text-base outline-none focus:border-lime"
      />
      {(dirty || pending || saved) && (
        <button
          disabled={pending || saved}
          onClick={save}
          className="animate-enter flex h-12 min-w-16 items-center justify-center rounded-xl bg-lime px-5 font-semibold text-black transition active:scale-[0.97]"
        >
          {saved ? <SavedCheck /> : pending ? <Spinner /> : "OK"}
        </button>
      )}
    </div>
  );
}
