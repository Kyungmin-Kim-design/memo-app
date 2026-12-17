"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Icon } from "./icon";
import { cleanBody } from "@/lib/clean-body";
import { LABEL_STYLE } from "@/lib/label-style";
import {
  formatMemoDate,
  formatMemoTime,
  getMemosServerSnapshot,
  getMemosSnapshot,
  isMemosLoaded,
  subscribeMemos,
  type Category,
  type LabelColor,
} from "@/lib/memo-store";

type View = {
  title: string;
  body: string;
  label: LabelColor;
  category: Category;
  meta: string; // 배지 옆 날짜
  editedAt: string | null; // 맨 아래 "오늘 오전 9:12 수정"
};

const noopSubscribe = () => () => {};

function IconButton({
  icon,
  label,
}: {
  icon: "pin" | "share" | "more";
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-sm text-text-primary"
    >
      <Icon name={icon} className="size-6" />
    </button>
  );
}

export function MemoDetail({ id }: { id: string }) {
  // 메모는 화면이 붙은 뒤 DB에서 불러오므로, 그 뒤에 찾는다.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const saved = useSyncExternalStore(
    subscribeMemos,
    getMemosSnapshot,
    getMemosServerSnapshot,
  );
  const loaded = useSyncExternalStore(subscribeMemos, isMemosLoaded, () => false);

  const view = useMemo<View | null>(() => {
    if (!hydrated) return null;
    const mine = saved.find((m) => m.id === id);
    if (mine) {
      const d = new Date(mine.createdAt);
      return {
        title: mine.title,
        body: mine.body,
        label: mine.label,
        category: mine.category,
        meta: `${d.getMonth() + 1}월 ${d.getDate()}일 ${formatMemoTime(mine.createdAt)}`,
        editedAt: `${formatMemoDate(mine.createdAt)} ${formatMemoTime(mine.createdAt)} 수정`,
      };
    }
    return null;
  }, [hydrated, saved, id]);

  const cleaned = useMemo(
    () => (view ? cleanBody(view.body) : null),
    [view],
  );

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
        {view && (
          <div className="flex items-start">
            <IconButton icon="pin" label="고정" />
            <IconButton icon="share" label="공유" />
            <IconButton icon="more" label="더보기" />
          </div>
        )}
      </header>

      <main className="flex flex-1 flex-col">
        {view && cleaned ? (
          <article className="flex flex-1 flex-col gap-space-12 rounded-xl bg-surface-card px-space-20 py-space-24">
            <div className="flex items-center gap-space-8">
              <span
                className={`flex h-[26px] items-center rounded-full px-space-8 text-caption-sm whitespace-nowrap ${LABEL_STYLE[view.label]}`}
              >
                {view.category}
              </span>
              <span className="text-caption-sm text-text-muted">{view.meta}</span>
            </div>
            <h1 className="text-heading-lg text-text-primary">{view.title}</h1>
            <div className="h-px bg-border-default" />
            <div
              className="flex flex-col gap-space-12 text-body-md text-text-secondary [&_b]:text-text-primary [&_h2]:text-title-lg [&_h2]:text-text-primary [&_h3]:text-title-md [&_h3]:text-text-primary [&_li]:pl-space-4 [&_strong]:text-text-primary [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-space-4 [&_ul]:pl-space-20"
              dangerouslySetInnerHTML={{ __html: cleaned.html }}
            />
            <p className="mt-auto pt-space-12 text-caption-sm text-text-muted">
              {cleaned.chars}자{view.editedAt ? ` · ${view.editedAt}` : ""}
            </p>
          </article>
        ) : hydrated && loaded ? (
          <p className="py-space-64 text-center text-body-md text-text-muted">
            메모를 찾을 수 없어요
          </p>
        ) : null}
      </main>

      {view && (
        <div className="sticky bottom-0 bg-surface-page pb-space-34 pt-space-16">
          <button
            type="button"
            className="flex h-14 w-full items-center justify-center rounded-md bg-primary px-space-24 text-button-md text-text-on-primary"
          >
            수정하기
          </button>
        </div>
      )}
    </div>
  );
}
