"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";

/** Submit-Button im Abmelden-Formular – zeigt sofort, dass etwas passiert. */
export function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-card text-sm font-medium text-red-400 transition active:scale-[0.98] disabled:opacity-70"
    >
      {pending ? <Spinner size={16} /> : <LogOut size={16} />} {pending ? "Abmelden…" : "Abmelden"}
    </button>
  );
}
