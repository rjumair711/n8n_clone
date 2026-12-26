// Sticky notes: notes on the canvas that never run. Stored as nodes of type
// STICKY_NOTE so they are saved, versioned, exported and copied with the
// workflow; the engine, the AI builder and the node counts leave them out.

export const STICKY_NOTE_TYPE = "STICKY_NOTE";

/** Node types that are only on the canvas and are never executed. */
export const CANVAS_ONLY_TYPES = new Set<string>([STICKY_NOTE_TYPE]);

export type StickyNoteData = {
  text?: string;
  color?: string;
  width?: number;
  height?: number;
};

export const STICKY_DEFAULT_SIZE = { width: 240, height: 160 };
export const STICKY_MIN_SIZE = { width: 140, height: 80 };
export const STICKY_MAX_SIZE = { width: 1600, height: 1200 };

export const STICKY_COLORS = [
  { value: "yellow", label: "Yellow", className: "bg-note-yellow border-note-foreground/20 text-note-foreground", swatch: "bg-note-yellow" },
  { value: "blue", label: "Blue", className: "bg-note-blue border-note-foreground/20 text-note-foreground", swatch: "bg-note-blue" },
  { value: "green", label: "Green", className: "bg-note-green border-note-foreground/20 text-note-foreground", swatch: "bg-note-green" },
  { value: "pink", label: "Pink", className: "bg-note-pink border-note-foreground/20 text-note-foreground", swatch: "bg-note-pink" },
  { value: "gray", label: "Gray", className: "bg-muted border-border text-foreground", swatch: "bg-muted" },
] as const;

export const stickyColor = (value: string | undefined) =>
  STICKY_COLORS.find((color) => color.value === value) ?? STICKY_COLORS[0];

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.max(Math.round(n), min), max) : fallback;
};

/** The note's size from its data, within sensible bounds. */
export const stickySize = (data: StickyNoteData | undefined) => ({
  width: clamp(data?.width, STICKY_MIN_SIZE.width, STICKY_MAX_SIZE.width, STICKY_DEFAULT_SIZE.width),
  height: clamp(data?.height, STICKY_MIN_SIZE.height, STICKY_MAX_SIZE.height, STICKY_DEFAULT_SIZE.height),
});

/** The data of a new note. */
export const newStickyNote = (): StickyNoteData => ({
  text: "",
  color: STICKY_COLORS[0].value,
  ...STICKY_DEFAULT_SIZE,
});
