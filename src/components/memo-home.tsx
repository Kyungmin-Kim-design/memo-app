"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Icon } from "./icon";
import {
  formatMemoDate,
  getMemosError,
  getMemosServerSnapshot,
  getMemosSnapshot,
  isMemosLoaded,
  subscribeMemos,
  type Category,
  type LabelColor,
} from "@/lib/memo-store";
import { LABEL_STYLE } from "@/lib/label-style";

type Memo = {
  id: string;
  title: string;
  preview: string;
  date: string;
  label: LabelColor;
  category: Category;
  pinned: boolean;
};

const CATEGORIES: Category[] = ["업무", "개인", "아이디어"];

const noopSubscribe = () => () => {};

function formatToday() {
  const d = new Date();
  const day = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${day}요일`;
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex h-9 shrink-0 items-center rounded-full px-space-16 text-label-md whitespace-nowrap ${
        selected
          ? "bg-primary text-text-on-primary"
          : "bg-surface-card text-text-secondary"
      }`}
    >
      {label}
    </button>
  );
}

function MemoItem({ memo }: { memo: Memo }) {
  return (
    <Link
      href={`/memo/${memo.id}`}
      className="flex h-[72px] w-full items-center gap-space-16 px-space-20 py-space-12 text-left"
    >
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-sm ${LABEL_STYLE[memo.label]}`}
      >
        <Icon name="note" className="size-[22px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-space-4">
        <span className="text-title-md text-text-primary">{memo.title}</span>
        <span className="truncate text-body-sm text-text-secondary">
          {memo.preview}
        </span>
      </span>
      <span className="shrink-0 text-caption-sm text-text-muted">
        {memo.date}
      </span>
    </Link>
  );
}

function Card({
  title,
  pin = false,
  onAction,
  memos,
}: {
  title: string;
  pin?: boolean;
  onAction?: () => void;
  memos: Memo[];
}) {
  return (
    <section className="flex flex-col overflow-hidden rounded-xl bg-surface-card py-space-8">
      <header className="flex h-10 items-center gap-space-4 pb-space-4 pl-space-20 pr-space-16 pt-space-12">
        {pin && <Icon name="pin" className="size-4 text-primary" />}
        <h2 className="flex-1 text-label-md text-text-primary">{title}</h2>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="flex items-center gap-space-4 text-caption-md text-text-muted"
          >
            전체 보기
            <Icon name="chevron-right" className="size-4" />
          </button>
        )}
      </header>
      {memos.map((memo) => (
        <MemoItem key={memo.id} memo={memo} />
      ))}
    </section>
  );
}

export function MemoHome() {
  const [selected, setSelected] = useState<"전체" | Category>("전체");

  const saved = useSyncExternalStore(
    subscribeMemos,
    getMemosSnapshot,
    getMemosServerSnapshot,
  );
  // 오늘 날짜는 브라우저에서만 알 수 있어서, 서버 렌더에서는 비워 둔다.
  const today = useSyncExternalStore(noopSubscribe, formatToday, () => "");
  const loaded = useSyncExternalStore(subscribeMemos, isMemosLoaded, () => false);
  const error = useSyncExternalStore(subscribeMemos, getMemosError, () => null);
  const memos: Memo[] = saved.map((m) => ({
    id: m.id,
    title: m.title,
    preview: m.preview,
    date: formatMemoDate(m.createdAt),
    label: m.label,
    category: m.category,
    pinned: m.pinned,
  }));

  const visible = memos.filter(
    (m) => selected === "전체" || m.category === selected,
  );
  const pinned = visible.filter((m) => m.pinned);
  const recent = visible.filter((m) => !m.pinned);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-surface-page px-space-16 pt-space-64">
      <main className="flex flex-1 flex-col gap-space-16">
        <div className="flex flex-col gap-space-8 px-space-8">
          <p className="min-h-[22px] text-caption-md text-text-muted">{today}</p>
          <h1 className="text-heading-xl text-text-primary">
            You&apos;ve left
            <br />
            <span className="text-primary">
              {memos.length} {memos.length === 1 ? "memo" : "memos"}
            </span>{" "}
            so far
          </h1>
        </div>

        <div className="flex gap-space-8 overflow-x-auto px-space-4">
          {["전체", ...CATEGORIES].map((name) => (
            <Chip
              key={name}
              label={name}
              selected={selected === name}
              onClick={() => setSelected(name as "전체" | Category)}
            />
          ))}
        </div>

        {error && (
          <p className="px-space-8 text-body-sm text-text-secondary">
            메모를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
          </p>
        )}
        {loaded && !error && memos.length === 0 && (
          <p className="py-space-64 text-center text-body-md text-text-muted">
            아직 메모가 없어요
          </p>
        )}
        {pinned.length > 0 && <Card title="고정한 메모" pin memos={pinned} />}
        {recent.length > 0 && (
          <Card
            title="최근 메모"
            onAction={() => setSelected("전체")}
            memos={recent}
          />
        )}
      </main>

      <div className="sticky bottom-0 bg-surface-page pb-space-34 pt-space-16">
        <Link
          href="/write"
          className="flex h-14 w-full items-center justify-center gap-space-8 rounded-md bg-primary px-space-24 text-button-md text-text-on-primary"
        >
          <Icon name="plus" className="size-5" />
          새 메모 쓰기
        </Link>
      </div>
    </div>
  );
}
