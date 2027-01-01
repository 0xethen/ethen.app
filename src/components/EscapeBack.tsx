import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

/** Esc goes back, and so does `, like on the TV. The TV does this by itself, because there it also closes menus. */
export function EscapeBack() {
  const router = useRouter();
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key !== "Escape" && e.code !== "Backquote") ||
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing
      )
        return;
      if (/^\/portfolio(\/|$)/.test(router.state.location.pathname)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // In a field or a dialog, these keys already mean something.
      if (
        (e.target as Element).closest?.("input, textarea, select, [contenteditable], [role=dialog]")
      )
        return;
      if (router.history.canGoBack()) router.history.back();
      else void router.navigate({ to: "/portfolio" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);
  return null;
}
