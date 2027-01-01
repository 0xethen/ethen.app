import { useLayoutEffect, useRef, useState } from "react";
import {
  IconArrowUpRight,
  IconCheck,
  IconExternalLink,
  IconLink,
  IconShare2,
} from "@tabler/icons-react";

import { play } from "./sound.ts";

export type MenuFor = { item: HTMLAnchorElement; name: string };

const WIDTH = 300;
const MARGIN = 16;

/** The menu beside an app: right-click it, or hold it down. */
export function AppMenu({
  target: { item, name },
  onClose,
}: {
  target: MenuFor;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const url = item.href;

  // Beside the app, on the side with room for it.
  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const r = (item.querySelector("[data-face]") ?? item).getBoundingClientRect();
    const right = r.right + MARGIN;
    const fits = right + WIDTH + MARGIN < innerWidth;
    const x = fits ? right : r.left - WIDTH - MARGIN;
    const top = Math.min(r.top, innerHeight - menu.offsetHeight - MARGIN);
    // On a phone there is no room on either side, so it goes under the app or over it.
    const narrow = !fits && x < MARGIN;
    const below = r.bottom + 12;
    const y = !narrow
      ? top
      : below + menu.offsetHeight < innerHeight
        ? below
        : r.top - menu.offsetHeight - 12;
    menu.style.left = `${Math.max(MARGIN, Math.min(narrow ? r.left : x, innerWidth - WIDTH - MARGIN))}px`;
    menu.style.top = `${Math.max(MARGIN, y)}px`;
    menu.style.transformOrigin = narrow ? "50% 0" : `${fits ? "0" : "100%"} 30%`;
  }, [item]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
      play("done");
    } catch {
      setCopied("no");
      play("error");
    }
    setTimeout(onClose, 900);
  };
  const share = async () => {
    // The share sheet needs the cursor.
    document.exitPointerLock?.();
    onClose();
    try {
      await navigator.share({ title: name, url });
    } catch {
      /* They closed it. */
    }
  };
  const openTab = () => {
    onClose();
    window.open(url, "_blank", "noopener");
  };
  const open = () => {
    onClose();
    item.click();
  };

  const items = [
    { id: "open", label: "Open", icon: <IconArrowUpRight />, run: open },
    ...("share" in navigator
      ? [{ id: "share", label: "Share...", icon: <IconShare2 />, run: share }]
      : []),
    {
      id: "copy",
      label: copied === "yes" ? "Copied" : copied === "no" ? "Couldn't copy it" : "Copy Link",
      icon: copied === "yes" ? <IconCheck /> : <IconLink />,
      run: copy,
    },
    { id: "tab", label: "Open in New Tab", icon: <IconExternalLink />, run: openTab },
  ];

  return (
    <div
      ref={ref}
      className="tv-menu"
      role="menu"
      aria-label={name}
      data-over
      data-initial="menu-open"
      style={{ width: WIDTH }}
    >
      {items.map(({ id, label, icon, run }) => (
        <div key={id} data-row={`menu-${id}`} role="none">
          <button
            type="button"
            role="menuitem"
            data-tv={`menu-${id}`}
            className="tv-item tv-menu-item"
            tabIndex={-1}
            onClick={() => run()}
          >
            {icon}
            {label}
          </button>
        </div>
      ))}
    </div>
  );
}
