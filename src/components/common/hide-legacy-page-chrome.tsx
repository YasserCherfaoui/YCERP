import { useLayoutEffect, useRef, type ReactNode } from "react";

function isNearTop(root: HTMLElement, el: HTMLElement) {
  const rootBox = root.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  return box.top - rootBox.top < 220;
}

function hide(el: HTMLElement | null, hidden: HTMLElement[]) {
  if (!el || hidden.includes(el)) return;
  el.dataset.legacyChromeHidden = "true";
  el.style.display = "none";
  hidden.push(el);
}

export function HideLegacyPageChrome({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    const hidden: HTMLElement[] = [];
    const buttons = Array.from(root.querySelectorAll("button"));
    const backButton = buttons.find((button) => {
      const text = button.textContent ?? "";
      if (text.includes("Back to") || text.trim() === "Back") return true;
      return Boolean(button.querySelector(".lucide-arrow-left, [class*='arrow-left']"));
    });

    if (backButton && isNearTop(root, backButton)) {
      const chrome =
        backButton.closest("header") ??
        backButton.parentElement?.parentElement ??
        backButton.parentElement;
      if (chrome instanceof HTMLElement && root.contains(chrome) && chrome !== root) {
        hide(chrome, hidden);
      } else {
        hide(backButton, hidden);
      }
    }

    const heading = root.querySelector("h1");
    if (heading instanceof HTMLElement && isNearTop(root, heading)) {
      const alreadyHidden = hidden.some((el) => el.contains(heading));
      if (!alreadyHidden) {
        const block =
          heading.closest("header") ??
          heading.parentElement?.parentElement ??
          heading.parentElement;
        if (block instanceof HTMLElement && root.contains(block) && block !== root) {
          hide(block, hidden);
        } else {
          hide(heading, hidden);
        }
      }
    }

    return () => {
      hidden.forEach((el) => {
        el.style.display = "";
        delete el.dataset.legacyChromeHidden;
      });
    };
  }, []);

  return (
    <div ref={ref} className="min-w-0">
      {children}
    </div>
  );
}
