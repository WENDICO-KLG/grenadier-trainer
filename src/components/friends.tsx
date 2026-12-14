"use client";

import { Check, Copy, Search, Share2, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { acceptFriendRequest, inviteMember, removeFriendship, sendFriendRequest } from "@/app/actions";
import { Spinner } from "@/components/spinner";

const noop = () => () => {};

export function FriendCodeCard({ code }: { code: string | null }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noop, () => "share" in navigator, () => false);
  if (!code) {
    return (
      <p className="text-sm text-muted">
        Dein Freundescode fehlt noch – führe die Migration <code>002_avatars_friends.sql</code> aus.
      </p>
    );
  }
  const text = `Trainier mit mir für die Grenadier-Aushebung! Mein Code im Grenadier Trainer: ${code}`;

  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wider text-muted">Dein Freundescode</p>
        <p className="tabular mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-lime">{code}</p>
      </div>
      <button
        aria-label="Code kopieren"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card-2"
      >
        {copied ? <Check size={18} className="text-lime" /> : <Copy size={18} />}
      </button>
      {canShare && (
        <button
          aria-label="Code teilen"
          onClick={() => navigator.share({ text }).catch(() => {})}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime text-black"
        >
          <Share2 size={18} />
        </button>
      )}
    </div>
  );
}

export function AddFriendForm() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const res = await sendFriendRequest(code);
      if ("error" in res && res.error) setMsg({ ok: false, text: res.error });
      else {
        setMsg({ ok: true, text: res.message ?? "Gesendet" });
        setCode("");
      }
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
          placeholder="Code eingeben"
          autoCapitalize="characters"
          autoComplete="off"
          className="tabular h-12 min-w-0 flex-1 rounded-xl border border-line bg-card-2 px-4 font-mono text-lg tracking-[0.2em] outline-none placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-muted focus:border-lime"
        />
        <button
          disabled={code.length !== 6 || pending}
          className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-lime px-4 font-semibold text-black disabled:bg-card-2 disabled:text-muted"
        >
          {pending ? <Spinner size={18} /> : <UserPlus size={18} />} Hinzufügen
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-lime" : "text-red-400"}`}>{msg.text}</p>}
    </form>
  );
}

export function RequestActions({ id, incoming }: { id: number; incoming: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 gap-2">
      {incoming && (
        <button
          disabled={pending}
          onClick={() => start(async () => void (await acceptFriendRequest(id)))}
          className="flex h-10 items-center gap-1 rounded-xl bg-lime px-3 text-sm font-semibold text-black disabled:opacity-50"
        >
          {pending ? <Spinner size={16} /> : <Check size={16} />} Annehmen
        </button>
      )}
      <button
        disabled={pending}
        aria-label={incoming ? "Ablehnen" : "Anfrage zurückziehen"}
        onClick={() => start(async () => void (await removeFriendship(id)))}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-card-2 text-muted disabled:opacity-50"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function RemoveFriendButton({ id, name }: { id: number; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!confirm(`${name} als Freund entfernen?`)) return;
        start(async () => {
          await removeFriendship(id);
          router.push("/freunde");
        });
      }}
      className="h-12 w-full rounded-2xl bg-card text-sm font-medium text-red-400 disabled:opacity-50"
    >
      Freund entfernen
    </button>
  );
}

// ---------------------------------------------------------------------------
// Mitgliederliste
// ---------------------------------------------------------------------------

export type MemberStatus = "none" | "outgoing" | "incoming" | "friend";

export function MemberAction({
  userId,
  status,
  friendshipId,
}: {
  userId: string;
  status: MemberStatus;
  friendshipId?: number;
}) {
  // Nach einer Aktion sofort anzeigen, sonst den Status vom Server verwenden
  const [override, setLocal] = useState<MemberStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const current = override ?? status;

  if (current === "friend") {
    return (
      <span className="flex h-9 items-center gap-1 rounded-xl px-3 text-sm font-medium text-lime">
        <Check size={15} /> Freund
      </span>
    );
  }
  if (current === "outgoing") {
    return <span className="flex h-9 items-center rounded-xl bg-card-2 px-3 text-sm text-muted">Angefragt</span>;
  }

  const onClick = () =>
    start(async () => {
      setError(null);
      if (current === "incoming" && friendshipId) {
        const res = await acceptFriendRequest(friendshipId);
        if ("error" in res && res.error) return setError(res.error);
        setLocal("friend");
        return;
      }
      const res = await inviteMember(userId);
      if ("error" in res && res.error) return setError(res.error);
      setLocal(res.status === "accepted" ? "friend" : "outgoing");
    });

  return (
    <div className="flex flex-col items-end">
      <button
        disabled={pending}
        onClick={onClick}
        className="flex h-9 items-center gap-1.5 rounded-xl bg-lime px-3 text-sm font-semibold text-black active:scale-95 disabled:opacity-60"
      >
        {pending ? <Spinner size={15} /> : current === "incoming" ? <Check size={15} /> : <UserPlus size={15} />}
        {current === "incoming" ? "Annehmen" : "Einladen"}
      </button>
      {error && <span className="mt-1 text-xs text-red-400">{error}</span>}
    </div>
  );
}

export function MemberSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const update = (q: string) => {
    setValue(q);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      start(() => router.replace(q.trim() ? `/freunde?q=${encodeURIComponent(q.trim())}` : "/freunde", { scroll: false }));
    }, 300);
  };

  return (
    <div className="relative">
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => update(e.target.value)}
        placeholder="Mitglieder suchen…"
        autoComplete="off"
        className="h-12 w-full rounded-2xl border border-line bg-card pl-11 pr-4 text-base outline-none placeholder:text-muted focus:border-lime"
      />
      {pending && (
        <Spinner size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-lime" />
      )}
    </div>
  );
}
