"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import {
  addMemo,
  clearDraft,
  loadDraft,
  saveDraft,
  type Category,
  type LabelColor,
} from "@/lib/memo-store";

const CATEGORIES: Category[] = ["업무", "개인", "아이디어"];

const LABEL_DOT: Record<LabelColor, string> = {
  blue: "bg-label-blue",
  green: "bg-label-green",
  orange: "bg-label-orange",
  pink: "bg-label-pink",
};
const LABELS: LabelColor[] = ["blue", "green", "orange", "pink"];
const LABEL_NAME: Record<LabelColor, string> = {
  blue: "파랑",
  green: "초록",
  orange: "주황",
  pink: "분홍",
};

type Format = "bold" | "h2" | "h3" | "list";
const TOOLS: { key: Format; label: string }[] = [
  { key: "bold", label: "B" },
  { key: "h2", label: "제목" },
  { key: "h3", label: "소제목" },
  { key: "list", label: "목록" },
];

export function MemoWrite() {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef(false); // 저장하기를 누른 뒤에는 임시 저장을 멈춘다
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("업무");
  const [label, setLabel] = useState<LabelColor>("blue");
  const [body, setBody] = useState("");
  const [hasText, setHasText] = useState(false);
  const [active, setActive] = useState<Record<Format, boolean>>({
    bold: false,
    h2: false,
    h3: false,
    list: false,
  });
  const [autoSaved, setAutoSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const dirtyRef = useRef(false);

  // 이어 쓰던 임시 저장이 있으면 불러온다.
  useEffect(() => {
    const draft = loadDraft();
    if (!draft) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setTitle(draft.title);
    setCategory(draft.category);
    setLabel(draft.label);
    setBody(draft.body);
    setHasText(draft.body.replace(/<[^>]*>/g, "").trim().length > 0);
    setAutoSaved(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (editorRef.current) editorRef.current.innerHTML = draft.body;
  }, []);

  // 바뀐 내용을 잠시 뒤 임시 저장한다.
  useEffect(() => {
    if (!dirtyRef.current) return;
    const t = window.setTimeout(() => {
      if (savedRef.current) return;
      saveDraft({ title, body, label, category });
      setAutoSaved(true);
    }, 500);
    return () => window.clearTimeout(t);
  }, [title, body, label, category]);

  // 커서가 있는 글자의 서식을 툴바에 보여 준다.
  useEffect(() => {
    function update() {
      const sel = window.getSelection();
      const el = editorRef.current;
      if (!sel || !el || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      setActive({
        bold: document.queryCommandState("bold"),
        h2: block === "h2",
        h3: block === "h3",
        list: document.queryCommandState("insertUnorderedList"),
      });
    }
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  function syncBody() {
    const el = editorRef.current;
    if (!el) return;
    if (el.textContent?.trim() === "" && !el.querySelector("li")) {
      el.innerHTML = ""; // 남은 <br>을 치워 안내 문구가 다시 보이게
    }
    dirtyRef.current = true;
    setBody(el.innerHTML);
    setHasText((el.textContent ?? "").trim().length > 0);
  }

  function applyFormat(key: Format) {
    editorRef.current?.focus();
    if (key === "bold") document.execCommand("bold");
    if (key === "list") document.execCommand("insertUnorderedList");
    if (key === "h2" || key === "h3") {
      const tag = key.toUpperCase();
      const current = String(document.queryCommandValue("formatBlock")).toLowerCase();
      document.execCommand("formatBlock", false, current === key ? "DIV" : tag);
    }
    syncBody();
  }

  const canSave = title.trim().length > 0 || hasText;

  async function handleSave() {
    const el = editorRef.current;
    if (!el || !canSave || saving) return;
    const text = (el.innerText ?? "").replace(/\s+/g, " ").trim();
    const memoTitle =
      title.trim() || (text.length > 20 ? `${text.slice(0, 20)}…` : text);
    setSaving(true);
    setSaveError(false);
    savedRef.current = true; // 저장하는 동안 임시 저장을 멈춘다
    try {
      await addMemo({
        id: crypto.randomUUID(),
        title: memoTitle || "제목 없음",
        preview: text.slice(0, 80),
        body: el.innerHTML,
        label,
        category,
        createdAt: Date.now(),
      });
    } catch {
      savedRef.current = false; // 실패하면 임시 저장을 다시 켠다
      setSaving(false);
      setSaveError(true);
      return;
    }
    clearDraft();
    router.push("/");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-space-16 bg-surface-page px-space-16 pt-space-48">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="뒤로 가기"
          className="flex size-10 items-center justify-center rounded-sm text-text-primary"
        >
          <Icon name="chevron-left" className="size-6" />
        </Link>
        <p
          className={`text-caption-sm text-text-muted ${autoSaved ? "" : "invisible"}`}
        >
          자동 저장됨
        </p>
      </header>

      <main className="flex flex-1 flex-col gap-space-12">
        <label className="flex flex-col gap-space-4 rounded-lg border-2 border-transparent bg-surface-card px-space-20 py-space-16 focus-within:border-primary">
          <span className="text-caption-sm text-text-muted">제목</span>
          <input
            value={title}
            onChange={(e) => {
              dirtyRef.current = true;
              setTitle(e.target.value);
            }}
            placeholder="제목을 입력하세요"
            className="w-full bg-transparent text-title-md text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>

        <div className="flex flex-col gap-space-12 px-space-8 py-space-4">
          <div className="flex items-center gap-space-8">
            <p className="text-caption-sm text-text-muted">분류</p>
            {CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => {
                  dirtyRef.current = true;
                  setCategory(name);
                }}
                className={`flex h-9 items-center rounded-full px-space-16 text-label-md whitespace-nowrap ${
                  category === name
                    ? "bg-primary text-text-on-primary"
                    : "bg-surface-card text-text-secondary"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-space-8">
            <p className="text-caption-sm text-text-muted">색</p>
            {LABELS.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={LABEL_NAME[name]}
                aria-pressed={label === name}
                onClick={() => {
                  dirtyRef.current = true;
                  setLabel(name);
                }}
                className={`flex size-8 items-center justify-center rounded-full border-2 ${
                  label === name ? "border-primary" : "border-transparent"
                }`}
              >
                <span className={`size-[22px] rounded-full ${LABEL_DOT[name]}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-lg border-2 border-transparent bg-surface-card focus-within:border-primary">
          <div className="flex h-[52px] items-center gap-space-4 px-space-12">
            {TOOLS.map((tool) => (
              <button
                key={tool.key}
                type="button"
                aria-pressed={active[tool.key]}
                // 눌러도 글 속 선택 영역이 풀리지 않게 한다.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyFormat(tool.key)}
                className={`flex h-9 items-center justify-center rounded-sm px-space-12 text-label-md whitespace-nowrap ${
                  active[tool.key]
                    ? "bg-label-blue-soft text-primary"
                    : "text-text-secondary"
                }`}
              >
                {tool.label}
              </button>
            ))}
          </div>
          <div className="h-px bg-border-default" />
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="본문"
            data-placeholder="내용을 입력하세요"
            onInput={syncBody}
            className="min-h-[240px] px-space-20 py-space-16 text-body-md text-text-secondary outline-none empty:before:text-text-muted empty:before:content-[attr(data-placeholder)] [&_b]:text-text-primary [&_h2]:text-title-lg [&_h2]:text-text-primary [&_h3]:text-title-md [&_h3]:text-text-primary [&_li]:pl-space-4 [&_ul]:list-disc [&_ul]:pl-space-20"
          />
        </div>
      </main>

      <div className="sticky bottom-0 flex flex-col gap-space-8 bg-surface-page pb-space-34 pt-space-16">
        {saveError && (
          <p role="alert" className="text-center text-caption-sm text-text-secondary">
            저장하지 못했어요. 다시 눌러 주세요.
          </p>
        )}
        <button
          type="button"
          disabled={!canSave || saving}
          onClick={handleSave}
          className="flex h-14 w-full items-center justify-center rounded-md bg-primary px-space-24 text-button-md text-text-on-primary disabled:opacity-40"
        >
          {saving ? "저장하는 중…" : "저장하기"}
        </button>
      </div>
    </div>
  );
}
