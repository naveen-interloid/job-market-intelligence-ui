import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type TooltipState = {
  text: string;
  left: number;
  top: number;
  below: boolean;
};

const OFFSET = 8;
const EDGE_PADDING = 152;

/**
 * Renders a single rounded tooltip for any element with a `data-tooltip`
 * attribute. Using a fixed-position portal keeps the tooltip out of table
 * scroll containers, so it never gets clipped by overflow.
 */
function HoverTooltipLayer() {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const findTrigger = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      const element = target.closest("[data-tooltip]");
      return element instanceof HTMLElement ? element : null;
    };

    const show = (element: HTMLElement, pointerX: number) => {
      const text = element.dataset.tooltip?.trim();
      const rect = element.getBoundingClientRect();
      if (!text || (rect.width === 0 && rect.height === 0)) return;

      const below = rect.top < 88;

      setTooltip({
        text,
        left: Math.min(
          Math.max(pointerX, EDGE_PADDING),
          window.innerWidth - EDGE_PADDING,
        ),
        top: below ? rect.bottom + OFFSET : rect.top - OFFSET,
        below,
      });
    };

    const handlePointerOver = (event: PointerEvent) => {
      const trigger = findTrigger(event.target);
      if (trigger) show(trigger, event.clientX);
      else setTooltip(null);
    };

    const handlePointerOut = (event: PointerEvent) => {
      const trigger = findTrigger(event.target);
      if (!trigger) return;

      const next = event.relatedTarget;
      if (next instanceof Node && trigger.contains(next)) return;
      setTooltip(null);
    };

    const hide = () => setTooltip(null);

    document.addEventListener("pointerover", handlePointerOver);
    document.addEventListener("pointerout", handlePointerOut);
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);

    return () => {
      document.removeEventListener("pointerover", handlePointerOver);
      document.removeEventListener("pointerout", handlePointerOut);
      document.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  if (!tooltip) return null;

  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[200] max-w-[min(90vw,18rem)] rounded-xl border border-border bg-card/95 px-3 py-2 text-xs text-card-foreground shadow-lg ring-1 ring-black/5 backdrop-blur-sm"
      style={{
        left: tooltip.left,
        top: tooltip.top,
        transform: `translateX(-50%)${tooltip.below ? "" : " translateY(-100%)"}`,
      }}
    >
      <p className="line-clamp-6 whitespace-normal break-words">
        {tooltip.text}
      </p>
    </div>,
    document.body,
  );
}

export default HoverTooltipLayer;
