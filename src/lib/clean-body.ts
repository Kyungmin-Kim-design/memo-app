// 저장된 본문 HTML을 보여 주기 전에 정리한다. (브라우저에서만 호출)
// - 허용한 태그만 남기고 속성은 모두 지운다.
// - 맨 위에 흩어진 글자는 한 줄(div)로 묶고, 빈 줄은 없앤다.
const ALLOWED = new Set(["B", "STRONG", "I", "EM", "U", "H2", "H3", "UL", "LI", "DIV", "P", "BR"]);
const INLINE = new Set(["B", "STRONG", "I", "EM", "U", "BR"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"]);

function copyClean(from: Node, to: Node) {
  from.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      to.appendChild(document.createTextNode(child.textContent ?? ""));
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element;
      if (DROP.has(el.tagName)) return;
      if (ALLOWED.has(el.tagName)) {
        const copy = document.createElement(el.tagName.toLowerCase());
        copyClean(el, copy);
        to.appendChild(copy);
      } else {
        copyClean(el, to); // 모르는 태그는 벗기고 안의 글만 남긴다
      }
    }
  });
}

export function cleanBody(html: string): { html: string; chars: number } {
  const source = new DOMParser().parseFromString(html, "text/html").body;
  const cleaned = document.createElement("div");
  copyClean(source, cleaned);

  const out = document.createElement("div");
  let group: HTMLDivElement | null = null;
  cleaned.childNodes.forEach((node) => {
    const isInline =
      node.nodeType === Node.TEXT_NODE ||
      (node.nodeType === Node.ELEMENT_NODE && INLINE.has((node as Element).tagName));
    if (isInline) {
      group ??= out.appendChild(document.createElement("div"));
      group.appendChild(node.cloneNode(true));
    } else {
      group = null;
      out.appendChild(node.cloneNode(true));
    }
  });
  Array.from(out.children).forEach((el) => {
    if (!(el.textContent ?? "").trim() && !el.querySelector("li")) el.remove();
  });

  return {
    html: out.innerHTML,
    chars: (out.textContent ?? "").replace(/\s/g, "").length,
  };
}
