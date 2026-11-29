import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ExerciseId } from "@/lib/exercises";

export interface Profile {
  id: string;
  display_name: string | null;
  exam_date: string | null;
  avatar_url: string | null;
  friend_code: string | null;
}

export interface UserExercise {
  exercise: ExerciseId;
  goal: number | null;
  record: number | null;
}

export interface TestResult {
  id: number;
  exercise: ExerciseId;
  value: number;
  grade: number;
  created_at: string;
}

export interface Friendship {
  id: number;
  status: "pending" | "accepted";
  incoming: boolean;
  friend: Profile;
}

const PROFILE_COLUMNS = "id, display_name, exam_date, avatar_url, friend_code";

// ---------------------------------------------------------------------------
// Optionale RPCs aus Migration 005 (fassen zwei Abfragen zu einer zusammen).
// Solange 005 nicht ausgeführt ist, fällt jede Funktion auf die bisherigen Abfragen zurück.
// Unbekannter Zustand: RPC und bisherige erste Abfrage laufen parallel (kein Zeitverlust);
// danach wird nur noch der passende Weg genutzt. "Fehlt" wird nach 5 Minuten neu geprüft.
// ---------------------------------------------------------------------------

type Rpc = "my_friendships" | "exercise_comments_with_authors";
const RPC_RECHECK_MS = 5 * 60_000;
const rpcState = new Map<Rpc, { available: boolean; at: number }>();

function rpcAvailable(name: Rpc): boolean | null {
  const s = rpcState.get(name);
  if (!s) return null;
  if (!s.available && Date.now() - s.at > RPC_RECHECK_MS) return null;
  return s.available;
}

function noteRpc(name: Rpc, error: { code?: string } | null) {
  if (!error) rpcState.set(name, { available: true, at: Date.now() });
  // PGRST202 = Funktion nicht im Schema-Cache, 42883 = Funktion existiert nicht
  else if (error.code === "PGRST202" || error.code === "42883") {
    rpcState.set(name, { available: false, at: Date.now() });
  }
}

/** Startet eine (lazy) Supabase-Abfrage sofort; ein unbenutztes Ergebnis erzeugt keinen Unhandled Rejection. */
function start<T>(query: PromiseLike<T>): Promise<T> {
  const p = Promise.resolve(query);
  p.catch(() => {});
  return p;
}

function toExerciseMap(rows: { exercise: string; goal: unknown; record: unknown }[] | null) {
  const map = new Map<ExerciseId, UserExercise>();
  for (const row of rows ?? []) {
    map.set(row.exercise as ExerciseId, {
      exercise: row.exercise as ExerciseId,
      goal: row.goal == null ? null : Number(row.goal),
      record: row.record == null ? null : Number(row.record),
    });
  }
  return map;
}

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string | null;
}

/** Eingeloggter Benutzer aus dem lokal verifizierten JWT (kein Netzwerk-Request). */
export const getAuthUser = cache(async (): Promise<AuthUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  return {
    id: claims.sub,
    email: claims.email ?? null,
    displayName: (claims.user_metadata?.display_name as string | undefined) ?? null,
  };
});

export const getUserData = cache(async () => {
  const user = await getAuthUser();
  const supabase = await createClient();

  const [profileRes, exercisesRes] = await Promise.all([
    supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle(),
    supabase.from("user_exercises").select("exercise, goal, record").eq("user_id", user.id),
  ]);

  const profile: Profile = profileRes.data ?? {
    id: user.id,
    display_name: user.displayName,
    exam_date: null,
    avatar_url: null,
    friend_code: null,
  };

  return { user, profile, exercises: toExerciseMap(exercisesRes.data) };
});

export async function getResults(
  userId: string,
  exercise?: ExerciseId,
  limit = 50,
): Promise<TestResult[]> {
  const supabase = await createClient();
  let query = supabase
    .from("test_results")
    .select("id, exercise, value, grade, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (exercise) query = query.eq("exercise", exercise);
  const { data } = await query;
  return (data ?? []).map((r) => ({
    ...r,
    exercise: r.exercise as ExerciseId,
    value: Number(r.value),
    grade: Number(r.grade),
  }));
}

const emptyProfile = (id: string): Profile => ({
  id,
  display_name: null,
  exam_date: null,
  avatar_url: null,
  friend_code: null,
});

interface FriendshipRpcRow {
  id: number;
  status: string;
  incoming: boolean;
  friend_id: string;
  profile_id: string | null;
  display_name: string | null;
  exam_date: string | null;
  avatar_url: string | null;
  friend_code: string | null;
}

export const getFriendships = cache(async (): Promise<Friendship[]> => {
  const user = await getAuthUser();
  const supabase = await createClient();

  const available = rpcAvailable("my_friendships");
  const rpc = available !== false ? start(supabase.rpc("my_friendships")) : null;
  const plain = () =>
    supabase.from("friendships").select("id, requester, addressee, status").order("created_at", { ascending: false });
  const plainQuery = available !== true ? start(plain()) : null;

  if (rpc) {
    const { data, error } = await rpc;
    noteRpc("my_friendships", error);
    if (!error) {
      return ((data ?? []) as FriendshipRpcRow[]).map((r) => ({
        id: r.id,
        status: r.status as Friendship["status"],
        incoming: r.incoming,
        friend:
          r.profile_id == null
            ? emptyProfile(r.friend_id)
            : {
                id: r.profile_id,
                display_name: r.display_name,
                exam_date: r.exam_date,
                avatar_url: r.avatar_url,
                friend_code: r.friend_code,
              },
      }));
    }
  }

  // Bisheriger Weg (ohne Migration 005): Freundschaften, dann Profile der anderen Personen
  const { data: rows } = await (plainQuery ?? plain());
  if (!rows?.length) return [];

  const otherIds = rows.map((r) => (r.requester === user.id ? r.addressee : r.requester));
  const { data: profiles } = await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", otherIds);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p as Profile]));

  return rows.map((r) => {
    const otherId = r.requester === user.id ? r.addressee : r.requester;
    return {
      id: r.id,
      status: r.status as Friendship["status"],
      incoming: r.addressee === user.id,
      friend: byId.get(otherId) ?? emptyProfile(otherId),
    };
  });
});

type ExerciseRow = { user_id: string; exercise: string; goal: unknown; record: unknown };

function groupExercises(userIds: string[], rows: ExerciseRow[]) {
  const result = new Map<string, Map<ExerciseId, UserExercise>>();
  for (const id of userIds) {
    result.set(id, toExerciseMap(rows.filter((r) => r.user_id === id)));
  }
  return result;
}

/** Rekorde mehrerer Benutzer (eigene + Freunde, per RLS geschützt) */
export async function getExercisesFor(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, Map<ExerciseId, UserExercise>>();
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_exercises")
    .select("user_id, exercise, goal, record")
    .in("user_id", userIds);
  return groupExercises(userIds, data ?? []);
}

/**
 * Wie getExercisesFor(), aber ohne die IDs vorher zu kennen: lädt alle per RLS sichtbaren Rekorde
 * (eigene + bestätigte Freunde – genau die Menge, die getExercisesFor([ich, ...Freunde]) liefert),
 * damit die Abfrage parallel zu getFriendships() laufen kann. Das Ergebnis ist eine Funktion,
 * die die Rekorde für die gewünschten IDs gruppiert (gleiches Format wie getExercisesFor).
 */
export async function getVisibleExercises() {
  const supabase = await createClient();
  const { data } = await supabase.from("user_exercises").select("user_id, exercise, goal, record");
  const rows = data ?? [];
  return (userIds: string[]) => groupExercises(userIds, rows);
}

// ---------------------------------------------------------------------------
// Kommentare pro Übung
// ---------------------------------------------------------------------------

export interface CommentAuthor {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

export interface ExerciseComment {
  id: number;
  userId: string;
  body: string;
  createdAt: string;
  timeAgo: string;
  author: CommentAuthor | null;
  replies: ExerciseComment[];
}

const rtf = new Intl.RelativeTimeFormat("de-CH", { numeric: "auto" });

function timeAgo(iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return "gerade eben";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" });
}

type CommentRow = { id: number; user_id: string; parent_id: number | null; body: string; created_at: string };

interface CommentRpcRow extends CommentRow {
  author_id: string | null;
  author_display_name: string | null;
  author_avatar_url: string | null;
}

function buildCommentTree(rows: CommentRow[], byId: Map<string, CommentAuthor>): ExerciseComment[] {
  const now = Date.now();
  const toComment = (r: CommentRow): ExerciseComment => ({
    id: r.id,
    userId: r.user_id,
    body: r.body,
    createdAt: r.created_at,
    timeAgo: timeAgo(r.created_at, now),
    author: byId.get(r.user_id) ?? null,
    replies: [],
  });

  const roots = rows.filter((r) => r.parent_id == null).map(toComment);
  const rootById = new Map(roots.map((c) => [c.id, c]));
  for (const r of [...rows].reverse()) {
    if (r.parent_id != null) rootById.get(r.parent_id)?.replies.push(toComment(r));
  }
  return roots;
}

/** Kommentare einer Übung als Baum: neueste Hauptkommentare zuerst, Antworten chronologisch. */
export async function getComments(
  exercise: ExerciseId,
): Promise<{ comments: ExerciseComment[]; available: boolean }> {
  const supabase = await createClient();

  const available = rpcAvailable("exercise_comments_with_authors");
  const rpc = available !== false ? start(supabase.rpc("exercise_comments_with_authors", { ex: exercise })) : null;
  const plain = () =>
    supabase
      .from("exercise_comments")
      .select("id, user_id, parent_id, body, created_at")
      .eq("exercise", exercise)
      .order("created_at", { ascending: false })
      .limit(300);
  const plainQuery = available !== true ? start(plain()) : null;

  if (rpc) {
    const { data, error } = await rpc;
    noteRpc("exercise_comments_with_authors", error);
    if (!error) {
      const rows = (data ?? []) as CommentRpcRow[];
      const byId = new Map<string, CommentAuthor>();
      for (const r of rows) {
        if (r.author_id != null && !byId.has(r.author_id)) {
          byId.set(r.author_id, {
            id: r.author_id,
            display_name: r.author_display_name,
            avatar_url: r.author_avatar_url,
          });
        }
      }
      const plainRows: CommentRow[] = rows.map((r) => ({
        id: r.id,
        user_id: r.user_id,
        parent_id: r.parent_id,
        body: r.body,
        created_at: r.created_at,
      }));
      return { comments: buildCommentTree(plainRows, byId), available: true };
    }
  }

  // Bisheriger Weg (ohne Migration 005): Kommentare, dann comment_authors()
  const { data: rows, error } = await (plainQuery ?? plain());
  if (error) return { comments: [], available: false };
  if (!rows?.length) return { comments: [], available: true };

  const ids = [...new Set(rows.map((r) => r.user_id as string))];
  const { data: authors } = await supabase.rpc("comment_authors", { ids });
  const byId = new Map(((authors ?? []) as CommentAuthor[]).map((a) => [a.id, a]));

  return { comments: buildCommentTree(rows as CommentRow[], byId), available: true };
}

// ---------------------------------------------------------------------------
// Mitgliederliste
// ---------------------------------------------------------------------------

export async function listMembers(
  search?: string,
): Promise<{ members: CommentAuthor[]; available: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_members", { search: search ?? null, max_rows: 50 });
  if (error) return { members: [], available: false };
  return { members: (data ?? []) as CommentAuthor[], available: true };
}

/** Sichtbarkeit in der Mitgliederliste (Spalte kommt aus Migration 003). */
export async function getDiscoverable(userId: string): Promise<boolean | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("discoverable").eq("id", userId).maybeSingle();
  if (error) return null;
  return data?.discoverable ?? true;
}
