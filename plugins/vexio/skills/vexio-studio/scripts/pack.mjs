// Packs a finished video into one self-contained Revision Desk page (file mode).
// Works anywhere an HTML file can be opened: the Claude app, claude.ai, a browser.
// Usage:
//   node pack.mjs --project "<clip name>" [--n 2] [--prev "<v1 file>" ...] [--notes notes.json] [--out page.html] "<video>"
//     --n      version number of this video (default: number of --prev files + 1)
//     --prev   earlier versions of this clip, oldest first (only their names go in the page)
//     --notes  JSON array of the notes so far: [{"id","v","a","b","text","reply"}]
//              v = version number the note was on, a/b = seconds, reply = what you changed
//     --out    where to write the page (default: next to the video)
// Prints one JSON line: {page, size, n, fileName, large}
//   large = true when the page is over ~12 MB (a long video): it may be too big to open inside a chat,
//   so tell the user to download it and open it in their browser.
// Needs ffmpeg and ffprobe (through prep.mjs).
import { execFileSync } from "node:child_process";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const opt = { prev: [] };
let video = null;
for (let i = 0; i < a.length; i++) {
  const k = a[i];
  if (k === "--project") opt.project = a[++i];
  else if (k === "--n") opt.n = parseInt(a[++i], 10);
  else if (k === "--prev") opt.prev.push(a[++i]);
  else if (k === "--notes") opt.notes = a[++i];
  else if (k === "--out") opt.out = a[++i];
  else if (k === "--max-mb") opt.max = a[++i];
  else video = k;
}
if (!video) { console.error('Usage: node pack.mjs --project "<name>" [--n 2] [--prev v1.mp4] [--notes notes.json] [--out page.html] <video>'); process.exit(1); }
video = resolve(video);

// Small pages open best inside a chat; long videos get a bigger page rather than failing (no upper limit).
let prep = null, large = false;
for (const mb of opt.max ? [+opt.max] : [9, 24, 60, 150, 400, 1000]) {
  try { prep = JSON.parse(execFileSync(process.execPath, [join(here, "prep.mjs"), video, "--max-mb", String(mb)], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "pipe"] }).trim().split("\n").pop()); large = mb > 9; break; }
  catch (e) { if (e.status !== 4) { process.stderr.write(String(e.stderr || e.message)); process.exit(1); } }
}
if (!prep) { console.error("This video is too long to pack into one page. Use local mode or desk mode."); process.exit(4); }
const n = opt.n > 0 ? opt.n : opt.prev.length + 1;
const project = String(opt.project || basename(video).replace(/\.[^.]+$/, "")).slice(0, 80);
const versions = [];
opt.prev.forEach((f, i) => { if (i + 1 < n) versions.push({ n: i + 1, fileName: basename(f) }); });
for (let k = versions.length + 1; k < n; k++) versions.push({ n: k, fileName: `V${k}` });
versions.push({ n, fileName: prep.fileName, size: prep.size, duration: prep.duration, w: prep.w, h: prep.h, fps: prep.fps, createdAt: Date.now() });

let notes = [];
if (opt.notes) {
  const j = JSON.parse(readFileSync(resolve(opt.notes), "utf8"));
  notes = (Array.isArray(j) ? j : j.notes || []).map(x => ({ id: String(x.id || ""), v: +x.v || 1, a: +x.a || 0, b: x.b == null ? null : +x.b, text: String(x.text || ""), reply: x.reply ? String(x.reply) : undefined })).filter(x => x.id && x.text);
}

const data = { project, thumb: prep.thumb, versions, notes, video: { n, mime: "video/mp4", duration: prep.duration, b64: readFileSync(prep.review).toString("base64") } };
const json = JSON.stringify(data).replace(/</g, "\\u003c");
let html = readFileSync(join(here, "..", "desk", "index.html"), "utf8");
const tag = `<script type="application/json" id="rd-packed">${json}</script>`;
if (!html.includes("<body>")) { console.error("desk/index.html has no <body> tag"); process.exit(1); }
html = html.replace("<body>", () => "<body>\n" + tag);
html = html.replace(/<title>[^<]*<\/title>/, () => `<title>Revision Desk · ${project.replace(/[<>&"]/g, "")} V${n}</title>`);

const slug = project.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "video";
const out = resolve(opt.out || join(dirname(video), `Revision-Desk_${slug}_V${n}.html`));
writeFileSync(out, html);
console.log(JSON.stringify({ page: out, size: statSync(out).size, n, fileName: prep.fileName, large }));
