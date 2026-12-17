import type { LabelColor } from "./memo-store";

// 색 라벨별 배경(soft)과 글자색. 아이콘은 글자색을 따른다.
export const LABEL_STYLE: Record<LabelColor, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};
