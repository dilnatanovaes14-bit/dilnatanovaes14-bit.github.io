import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(fileURLToPath(import.meta.url));
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".png":"image/png", ".webp":"image/webp", ".gif":"image/gif" };
const server = createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method || "GET")) { res.writeHead(405).end("Method not allowed"); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname); } catch { res.writeHead(400).end("Bad request"); return; }
  let file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) { res.writeHead(403).end("Forbidden"); return; }
  if (pathname === "/" || !path.extname(file)) file = path.join(file, "index.html");
  try { const body = await readFile(file); res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" }); res.end(req.method === "HEAD" ? undefined : body); }
  catch { res.writeHead(404, { "Content-Type":"text/plain; charset=utf-8" }).end("Not found"); }
});
server.listen(4173, "127.0.0.1", () => console.log("SDTEC preview: http://127.0.0.1:4173"));
