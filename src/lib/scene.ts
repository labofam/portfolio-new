/**
 * Scene illustrations (docs/picture-book.md §6). One file per stop in
 * src/assets/scene/, named by station id, in any image format: dropping in
 * `offshore.webp` replaces `offshore.svg` with no code change. A stop with no
 * file renders no illustration at all (never a placeholder box).
 *
 * The glob options must be written inline: Vite ignores them in a variable.
 * Plain URLs only, so the page uses a plain <img> (Astro's <Image> would
 * re-encode an SVG and break its animation).
 */
const files = import.meta.glob<string>("/src/assets/scene/*.{svg,SVG,webp,WEBP,png,PNG,avif,AVIF,jpg,JPG,jpeg,JPEG,gif,GIF}", {
  eager: true,
  query: "?url",
  import: "default",
});

// Preference when a stop has several files: animated-friendly SVG last so a
// raster drop-in always wins over the placeholder it replaces.
const RANK = ["avif", "webp", "png", "jpg", "jpeg", "gif", "svg"];

const byId = new Map<string, { url: string; rank: number }>();
for (const [path, url] of Object.entries(files)) {
  const file = path.split("/").pop()!;
  const dot = file.lastIndexOf(".");
  const id = file.slice(0, dot).toLowerCase();
  const rank = RANK.indexOf(file.slice(dot + 1).toLowerCase());
  const have = byId.get(id);
  if (!have || rank < have.rank) byId.set(id, { url, rank });
}

/** The illustration URL for a station id, or undefined when there is none. */
export const sceneUrl = (id: string): string | undefined => byId.get(id)?.url;
