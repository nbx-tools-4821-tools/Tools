// Gets a finished video ready for the Revision Desk artifact.
// Usage: node prep.mjs "<video>" [--max-mb 14]
// Prints one JSON line: {review, fileName, size, duration, w, h, fps, thumb, thumbFile}
//   review   path of the file to upload (the original if it is small enough,
//            otherwise a lighter review copy saved next to it in .revision-desk/)
//   thumb    a small JPEG as a data URL for the library card
//   thumbFile a bigger JPEG kept in .revision-desk/ (upload it as the brief's cover)
// Exit 4 (TOO LONG) if the video cannot fit in --max-mb even at a small size.
// Needs ffmpeg and ffprobe.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

const a = process.argv.slice(2);
const src = a[0] && resolve(a[0]);
const mi = a.indexOf("--max-mb");
const MAX = (mi > -1 ? +a[mi + 1] : 14) * 1024 * 1024;
if (!src) { console.error("Usage: node prep.mjs <video> [--max-mb 14]"); process.exit(1); }
const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });

const probe = f => {
  const j = JSON.parse(run("ffprobe", ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", f]));
  const v = (j.streams || []).find(s => s.codec_type === "video") || {};
  const [n, d] = String(v.avg_frame_rate || v.r_frame_rate || "30/1").split("/").map(Number);
  return { duration: +(j.format && j.format.duration) || +v.duration || 0, w: v.width || 0, h: v.height || 0, fps: Math.round(d ? n / d : 30) || 30, codec: v.codec_name, hasAudio: (j.streams || []).some(s => s.codec_type === "audio") };
};

const info = probe(src);
const out = join(dirname(src), ".revision-desk");
mkdirSync(out, { recursive: true });
const stem = basename(src).replace(/\.[^.]+$/, "");
let review = src;
const playable = /\.(mp4|m4v)$/i.test(src) && info.codec === "h264";
if (statSync(src).size > MAX || !playable) {
  review = join(out, `${stem}.mp4`);
  const dur = Math.max(1, info.duration);
  // Fit the copy under MAX: long videos get a smaller picture and lower bitrate instead of failing.
  const budget = (MAX * 8 * 0.92) / dur;
  const abps = info.hasAudio ? (budget > 800e3 ? 128e3 : budget > 300e3 ? 64e3 : 32e3) : 0;
  const vbps = Math.min(8e6, budget - abps);
  if (vbps < 60e3) { console.error(`TOO LONG: a ${Math.round(dur)} s video does not fit in ${Math.round(MAX / 1048576)} MB. Use a bigger --max-mb.`); process.exit(4); }
  const tgt = vbps > 2.5e6 ? 1080 : vbps > 1.2e6 ? 720 : vbps > 600e3 ? 540 : vbps > 280e3 ? 360 : 240;
  const short = Math.min(info.w, info.h) || tgt;
  const s = Math.min(short, tgt);
  const scale = info.w < info.h ? `scale=${s}:-2` : `scale=-2:${s}`;
  for (const k of [1, 0.85, 0.7, 0.55]) {
    const kbps = Math.max(40, Math.floor((vbps * k) / 1000));
    const args = ["-y", "-v", "error", "-i", src, "-vf", scale, "-c:v", "libx264", "-preset", "veryfast", "-b:v", `${kbps}k`, "-maxrate", `${Math.floor(kbps * 1.2)}k`, "-bufsize", `${kbps * 2}k`, "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
    if (info.hasAudio) args.push("-c:a", "aac", "-b:a", `${abps / 1000}k`); else args.push("-an");
    run("ffmpeg", [...args, review]);
    if (statSync(review).size <= MAX) break;
  }
  if (statSync(review).size > MAX) { console.error("TOO LONG: could not make a review copy small enough. Use a bigger --max-mb."); process.exit(4); }
}
// Thumbnail from the middle of the video (the first second of a motion-design film is often still empty).
// thumbFile (kept, 480 px) is the one to upload as the brief's cover; thumb (120 px) is a data URL for the desk card.
const at = String(+(info.duration * 0.45).toFixed(3));
const thumbFile = join(out, `${stem}-thumb.jpg`);
run("ffmpeg", ["-y", "-v", "error", "-ss", at, "-i", src, "-frames:v", "1", "-vf", "scale=-2:480", "-q:v", "4", thumbFile]);
const small = join(out, `${stem}-thumb-small.jpg`);
run("ffmpeg", ["-y", "-v", "error", "-i", thumbFile, "-vf", "scale=-2:120", "-q:v", "6", small]);
const thumb = "data:image/jpeg;base64," + readFileSync(small).toString("base64");
try { unlinkSync(small); } catch {}
console.log(JSON.stringify({ review, fileName: basename(src), size: statSync(review).size, duration: +info.duration.toFixed(3), w: info.w, h: info.h, fps: info.fps, thumb, thumbFile }));
