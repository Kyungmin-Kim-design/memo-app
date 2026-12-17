import { Suspense } from "react";
import { MemoDetail } from "@/components/memo-detail";

export default function MemoPage({ params }: PageProps<"/memo/[id]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ id }) => (
        <MemoDetail id={id} />
      ))}
    </Suspense>
  );
}
