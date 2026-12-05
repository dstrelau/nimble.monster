import type React from "react";
import { cn } from "@/lib/utils";

interface SelectableCardFrameProps {
  /** Accessible name of the select button, e.g. "Select Goblin". */
  label: string;
  selected: boolean;
  onSelect?: () => void;
  id?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps a card in the amber hover/selected glow and covers it with a select
 * button. Controls inside the card that must stay clickable (creator link,
 * footer actions) need `relative z-40` to sit above the overlay.
 */
export const SelectableCardFrame: React.FC<SelectableCardFrameProps> = ({
  label,
  selected,
  onSelect,
  id,
  className,
  children,
}) => (
  <div
    id={id}
    className={cn(
      "w-full cursor-pointer relative text-left transition-[filter] duration-150 hover:drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]",
      selected && "drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]",
      className
    )}
  >
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      className="absolute inset-0 z-30 rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      onClick={onSelect}
    />
    {children}
  </div>
);
