// The text the generators write (generate.mts and sound.mts): the line width and documentation comments, so that every
// generated declaration file is wrapped and commented alike.

/** Lines of generated text are wrapped to this many columns, the width of the hand-written declarations. */
export const LINE_WIDTH = 120;

/** Wraps text to the line width, after the prefix on each line; a line that starts with "- " keeps its own line. */
export function wrap(text: string, prefix: string): string[] {
  const out: string[] = [];
  const width = LINE_WIDTH - prefix.length;
  for (const paragraph of text.split("\n")) {
    const hanging = paragraph.startsWith("- ") ? "  " : "";
    let line = "";
    for (const word of paragraph.split(/\s+/).filter((part) => part !== "")) {
      if (line !== "" && line.length + 1 + word.length > width) {
        out.push(prefix + line);
        line = hanging + word;
      } else {
        line = line === "" ? word : `${line} ${word}`;
      }
    }
    out.push(prefix + line);
  }
  return out.map((line) => line.trimEnd());
}

/** A documentation comment at the indent: on one line when it fits, wrapped otherwise; none for no description. */
export function jsdoc(description: unknown, indent: string): string[] {
  if (typeof description !== "string") return [];
  const lines = wrap(description, `${indent} * `);
  const single = `${indent}/** ${description} */`;
  if (!description.includes("\n") && single.length <= LINE_WIDTH) return [single];
  return [`${indent}/**`, ...lines, `${indent} */`];
}
