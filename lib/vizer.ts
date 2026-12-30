// Vizer Studio editing metadata.
// When NEXT_PUBLIC_VIZER_EDIT=1 (local editing only, never production), rendered elements
// carry data-vizer-* attributes that map them back to the exact content file and field
// path they came from. The Vizer editor reads these from the preview iframe; the cost in
// production is zero because the attributes are simply not emitted.

export const vizerEditEnabled = process.env.NEXT_PUBLIC_VIZER_EDIT === "1";

type VizerProps = Record<`data-vizer-${string}`, string>;

function attrs(values: Record<string, string | number | undefined>): VizerProps {
  if (!vizerEditEnabled) return {} as VizerProps;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") out[`data-vizer-${key}`] = String(value);
  }
  return out as VizerProps;
}

/** The content file an element subtree was rendered from, e.g. "pages/about". */
export function vizerFile(contentPath: string): VizerProps {
  return attrs({ file: contentPath });
}

/** Dot-path to the editable field within the content file, e.g. "hero.title" or "sections.0.cards.2.body". */
export function vizerField(path: string): VizerProps {
  return attrs({ field: path });
}

/** A page section: its index in the sections array and its template type. */
export function vizerSection(index: number, template: string): VizerProps {
  return attrs({ section: index, template });
}
