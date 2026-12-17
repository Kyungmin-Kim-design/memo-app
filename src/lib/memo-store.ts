// 메모는 Supabase(memos 테이블)에 저장하고, 임시 저장만 이 브라우저의 localStorage에 둔다.
import { supabase } from "./supabase";

export type LabelColor = "blue" | "green" | "orange" | "pink";
export type Category = "업무" | "개인" | "아이디어";

export type SavedMemo = {
  id: string;
  title: string;
  preview: string; // 본문 글자만 (목록 미리보기용)
  body: string; // 서식이 들어간 HTML
  label: LabelColor;
  category: Category;
  pinned: boolean;
  createdAt: number;
};

export type NewMemo = Omit<SavedMemo, "pinned"> & { pinned?: boolean };

export type Draft = {
  title: string;
  body: string;
  label: LabelColor;
  category: Category;
};

type MemoRow = {
  id: string;
  title: string;
  preview: string;
  body: string;
  label: LabelColor;
  category: Category;
  pinned: boolean;
  created_at: string;
};

const LEGACY_MEMOS_KEY = "memo:items"; // 예전 localStorage 저장 위치
const DRAFT_KEY = "memo:draft";
const EMPTY: SavedMemo[] = [];

function fromRow(row: MemoRow): SavedMemo {
  return {
    id: row.id,
    title: row.title,
    preview: row.preview,
    body: row.body,
    label: row.label,
    category: row.category,
    pinned: row.pinned,
    createdAt: Date.parse(row.created_at),
  };
}

const listeners = new Set<() => void>();
let cache: SavedMemo[] = EMPTY;
let loaded = false;
let loading: Promise<void> | null = null;
let loadError: string | null = null;

function emit() {
  listeners.forEach((l) => l());
}

// 목록을 DB에서 다시 가져와 구독자에게 알린다.
export function loadMemos(): Promise<void> {
  if (loading) return loading;
  loading = (async () => {
    const { data, error } = await supabase
      .from("memos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      loadError = error.message;
    } else {
      loadError = null;
      cache = (data as MemoRow[]).map(fromRow);
    }
    loaded = true;
    emit();
  })().finally(() => {
    loading = null;
  });
  return loading;
}

// 예전 localStorage에 있던 메모를 DB로 한 번 올리고 지운다. 여러 번 실행해도 안전하다.
async function migrateLegacyMemos() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(LEGACY_MEMOS_KEY);
  } catch {
    return;
  }
  if (!raw) return;
  try {
    const parsed: unknown = JSON.parse(raw);
    const old = Array.isArray(parsed) ? (parsed as SavedMemo[]) : [];
    if (old.length > 0) {
      const { error } = await supabase.from("memos").upsert(
        old.map((m) => ({
          id: m.id,
          title: m.title,
          preview: m.preview,
          body: m.body,
          label: m.label,
          category: m.category,
          created_at: new Date(m.createdAt).toISOString(),
        })),
        { onConflict: "id", ignoreDuplicates: true },
      );
      if (error) return; // 실패하면 지우지 않고 다음에 다시 시도한다.
    }
    localStorage.removeItem(LEGACY_MEMOS_KEY);
  } catch {
    // 깨진 값은 건드리지 않는다.
  }
}

let started = false;
function start() {
  if (started) return;
  started = true;
  migrateLegacyMemos().finally(() => {
    void loadMemos();
  });
}

export function subscribeMemos(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

// useSyncExternalStore용: 저장값이 바뀌기 전에는 같은 배열을 돌려준다.
export function getMemosSnapshot(): SavedMemo[] {
  return cache;
}

export function getMemosServerSnapshot(): SavedMemo[] {
  return EMPTY;
}

export function isMemosLoaded(): boolean {
  return loaded;
}

export function getMemosError(): string | null {
  return loadError;
}

export async function addMemo(memo: NewMemo) {
  const { error } = await supabase.from("memos").insert({
    id: memo.id,
    title: memo.title,
    preview: memo.preview,
    body: memo.body,
    label: memo.label,
    category: memo.category,
    pinned: memo.pinned ?? false,
    created_at: new Date(memo.createdAt).toISOString(),
  });
  if (error) throw new Error(error.message);
  await loadMemos();
}

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export function formatMemoTime(createdAt: number): string {
  const d = new Date(createdAt);
  const h = d.getHours();
  const period = h < 12 ? "오전" : "오후";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${hour12}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatMemoDate(createdAt: number): string {
  const d = new Date(createdAt);
  const today = new Date();
  const startOf = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(today) - startOf(d)) / 86_400_000);
  if (diffDays <= 0) return "오늘";
  if (diffDays === 1) return "어제";
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
