// Revision Desk, local mode: opens the desk in the browser on this computer with
// the video(s) Claude just made already loaded, then waits for the user's answer.
//
// Usage:
//   node desk.mjs --project "<clip name>" [--replies replies.json] [--no-open] <v1.mp4> [<v2.mp4> ...]
//   List every version of this clip, oldest first. The last file is the one to review.
//   replies.json (optional) is {"<note id>": "one line on what you changed", ...}
//
// Prints one block when the user answers, then exits:
//   REVISION DESK: REVISIONS   followed by the revision list
//   REVISION DESK: LOOKS GOOD  the user approved this version
// Exit codes: 0 answered, 2 no answer in time, 3 no browser here (cloud), 1 error.
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { createReadStream, readFileSync, statSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DESK = join(HERE, "..", "desk");
const WAIT_MS = 6 * 60 * 60 * 1000;

const args = process.argv.slice(2);
let project = "", repliesFile = "", noOpen = false;
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--project") project = args[++i] || "";
  else if (args[i] === "--replies") repliesFile = args[++i] || "";
  else if (args[i] === "--no-open") noOpen = true;
  else files.push(resolve(args[i]));
}
if (!files.length) { console.log("Usage: node desk.mjs --project <name> [--replies file.json] <video> [...]"); process.exit(1); }
const vids = [];
for (const f of files) {
  let fps = 30;
  try { const r = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", f], { encoding: "utf8" }).trim().split("/").map(Number); if (r[0] && r[1]) fps = Math.round(r[0] / r[1]) || 30; } catch {}
  try { vids.push({ path: f, name: basename(f), size: statSync(f).size, fps }); }
  catch { console.log(`REVISION DESK: ERROR video not found: ${f}`); process.exit(1); }
}
if (!project) project = basename(files[0]).replace(/\.[^.]+$/, "").replace(/[_-]v\d+$/i, "");
let replies = {};
if (repliesFile) { try { replies = JSON.parse(readFileSync(repliesFile, "utf8")) || {}; } catch { console.error("Could not read the replies file, continuing without it."); } }

if (process.env.CLAUDE_CODE_REMOTE === "true" || (process.platform === "linux" && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY)) {
  console.log("REVISION DESK: CLOUD (no browser on this machine, use the Revision Desk artifact instead)");
  process.exit(3);
}

const TYPES = { ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".jpg": "image/jpeg" };

function openBrowser(url) {
  const [cmd, a] = process.platform === "darwin" ? ["open", [url]]
    : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try { spawn(cmd, a, { stdio: "ignore", detached: true }).on("error", () => {}).unref(); } catch {}
}

function sendFile(req, res, file, size) {
  const type = TYPES[extname(file).toLowerCase()] || "application/octet-stream";
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    let start, end;
    if (m[1]) { start = +m[1]; end = m[2] ? Math.min(+m[2], size - 1) : size - 1; }
    else { start = Math.max(0, size - +m[2]); end = size - 1; }
    if (start >= size || end < start) { res.writeHead(416, { "content-range": `bytes */${size}` }).end(); return; }
    res.writeHead(206, { "content-type": type, "content-length": end - start + 1, "content-range": `bytes ${start}-${end}/${size}`, "accept-ranges": "bytes", "cache-control": "no-store" });
    createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { "content-type": type, "content-length": size, "accept-ranges": "bytes", "cache-control": "no-store" });
    createReadStream(file).pipe(res);
  }
}

let answered = false;
function listen(port) {
  return new Promise((ok, no) => {
    const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
    const server = http.createServer((req, res) => {
      if (!hosts.has(String(req.headers.host))) { res.writeHead(403).end(); return; }
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (req.method === "GET" && (path === "/" || path === "/index.html")) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        res.end(readFileSync(join(DESK, "index.html"))); return;
      }
      if (req.method === "GET" && (path === "/media/sample.mp4" || path === "/media/sample-thumb.jpg")) {
        const f = join(DESK, path.slice(1)); sendFile(req, res, f, statSync(f).size); return;
      }
      if (req.method === "GET" && path === "/api/session") {
        res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
        res.end(JSON.stringify({ project, files: vids.map((v, i) => ({ name: v.name, size: v.size, fps: v.fps, url: `/f/${i}/${encodeURIComponent(v.name)}` })), replies })); return;
      }
      const fm = /^\/f\/(\d+)\//.exec(path);
      if (req.method === "GET" && fm && vids[+fm[1]]) { const v = vids[+fm[1]]; sendFile(req, res, v.path, v.size); return; }
      if (req.method === "POST" && path === "/api/send") {
        // the custom header means other websites cannot post here (browsers block it cross-site)
        if (req.headers["x-revision-desk"] !== "1") { res.writeHead(403).end(); return; }
        let body = "";
        req.setEncoding("utf8");
        req.on("data", d => { body += d; if (body.length > 1e6) req.destroy(); });
        req.on("end", () => {
          let d; try { d = JSON.parse(body); } catch { res.writeHead(400).end(); return; }
          res.writeHead(200, { "content-type": "application/json" }).end("{}");
          if (answered) return; answered = true;
          if (d.kind === "approve") console.log(`REVISION DESK: LOOKS GOOD\nThe user approved ${d.version || "this version"} of ${vids[vids.length - 1].name}.`);
          else console.log("REVISION DESK: REVISIONS\n" + String(d.text || "").trim());
          setTimeout(() => process.exit(0), 300);
        });
        return;
      }
      if (path === "/favicon.ico") { res.writeHead(204).end(); return; }
      res.writeHead(404).end();
    });
    server.once("error", no);
    server.listen(port, "127.0.0.1", () => ok(server));
  });
}

// a fixed port range keeps the desk's saved notes (they live in the browser per address) between rounds
let url;
for (let port = 47841; port <= 47860 && !url; port++) {
  try { await listen(port); url = `http://127.0.0.1:${port}/`; }
  catch (e) { if (e.code !== "EADDRINUSE") { console.log("REVISION DESK: ERROR " + e.message); process.exit(1); } }
}
if (!url) { console.log("REVISION DESK: ERROR no free port"); process.exit(1); }
if (!noOpen) openBrowser(url);
console.error(`Revision Desk is open at ${url} with ${vids[vids.length - 1].name}. Waiting for the user...`);
setTimeout(() => { console.log("REVISION DESK: NO ANSWER (the user did not send anything in time)"); process.exit(2); }, WAIT_MS);
