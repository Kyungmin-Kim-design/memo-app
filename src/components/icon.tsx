// public/icons 의 선 아이콘을 마스크로 써서 색을 글자색(currentColor)에 맞춘다.
export type IconName =
  | "plus"
  | "note"
  | "pin"
  | "chevron-right"
  | "chevron-left"
  | "share"
  | "more";

export function Icon({
  name,
  className = "",
}: {
  name: IconName;
  className?: string;
}) {
  const url = `url(/icons/${name}.svg)`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        maskImage: url,
        maskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskImage: url,
        WebkitMaskSize: "100% 100%",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
  );
}
