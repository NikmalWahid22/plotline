import type { ComponentProps, Ref } from "react";

// Pegangan seret (dua kolom titik). touch-none: menyentuh pegangan tidak menggulir
// halaman, sedangkan menggulir dari bagian kartu lain tetap normal.
export function DragHandle({
  label,
  handleRef,
  ...props
}: { label: string; handleRef: Ref<HTMLButtonElement> } & ComponentProps<"button">) {
  return (
    <button
      ref={handleRef}
      type="button"
      aria-label={label}
      title={label}
      className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-ink active:cursor-grabbing"
      {...props}
    >
      <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
        <circle cx="3" cy="3" r="1.6" />
        <circle cx="9" cy="3" r="1.6" />
        <circle cx="3" cy="9" r="1.6" />
        <circle cx="9" cy="9" r="1.6" />
        <circle cx="3" cy="15" r="1.6" />
        <circle cx="9" cy="15" r="1.6" />
      </svg>
    </button>
  );
}