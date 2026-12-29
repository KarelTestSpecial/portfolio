import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const TIMEOUT_MS = 15000;
const CONCURRENCY = 5;
const USER_AGENT = "portfolio-link-check/1.0 (+https://kareltestspecial.github.io/portfolio/)";

function parseTsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() !== "");
  if (!lines.length) return [];
  const headers = lines[0].split("\t").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split("\t");
    return Object.fromEntries(headers.map((h, i) => [h, (cells[i] || "").trim()]));
  });
}

function collectUrlsFromTsv(filePath) {
  const rows = parseTsv(fs.readFileSync(filePath, "utf8"));
  const found = [];
  for (const [index, row] of rows.entries()) {
    const label = row.name || `row ${index + 2}`;
    for (const col of ["githubLink", "liveLink"]) {
      const url = (row[col] || "").trim();
      if (url) found.push({ url, source: `${path.basename(filePath)}:${index + 2}:${col}`, label });
    }
  }
  return found;
}

function collectUrlsFromJson(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const found = [];
  const re = /https?:\/\/[^\s"'<>)]+/g;
  let match;
  while ((match = re.exec(text)) !== null) {
    const url = match[0].replace(/[.,;:]+$/, "");
    found.push({ url, source: path.relative(root, filePath), label: "json" });
  }
  return found;
}

function collectUrls() {
  const found = [];
  const tsvPath = path.join(root, "projects", "projects.tsv");
  if (fs.existsSync(tsvPath)) found.push(...collectUrlsFromTsv(tsvPath));

  for (const rel of ["src/data/cv.json", "src/data/cv-eng.json"]) {
    const p = path.join(root, rel);
    if (fs.existsSync(p)) found.push(...collectUrlsFromJson(p));
  }

  // Deduplicate by URL but keep the first source as the primary label.
  const seen = new Map();
  for (const item of found) {
    if (!seen.has(item.url)) seen.set(item.url, { ...item, sources: [item.source], labels: [item.label] });
    else {
      const existing = seen.get(item.url);
      existing.sources.push(item.source);
      existing.labels.push(item.label);
    }
  }
  return [...seen.values()];
}

async function fetchStatus(url, method) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    // Drain a small amount to allow connection reuse/clean close; not needed for HEAD.
    if (method === "GET") {
      try { await res.arrayBuffer(); } catch { /* ignore body read errors */ }
    }
    return { ok: true, status: res.status, finalUrl: res.url };
  } catch (err) {
    return { ok: false, error: err.name === "AbortError" ? `timeout after ${TIMEOUT_MS}ms` : err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function checkUrl(url) {
  // Try HEAD first; some servers reject it. Fall back to GET on method/status quirks.
  let result = await fetchStatus(url, "HEAD");
  if (!result.ok) {
    // One retry for transient network errors.
    const retry = await fetchStatus(url, "GET");
    return { url, ...retry, method: "GET" };
  }

  const retryWithGet = [400, 401, 403, 405, 406, 409, 429, 500, 501, 502, 503];
  if (retryWithGet.includes(result.status)) {
    let getResult = await fetchStatus(url, "GET");
    // One retry for transient server/network failures.
    if (!getResult.ok || getResult.status >= 500) {
      await new Promise((r) => setTimeout(r, 1000));
      const retry = await fetchStatus(url, "GET");
      if (retry.ok || !getResult.ok) getResult = retry;
    }
    if (getResult.ok) return { url, ...getResult, method: "GET", headStatus: result.status };
    return { url, ...getResult, method: "GET", headStatus: result.status };
  }
  return { url, ...result, method: "HEAD" };
}

function classify(result) {
  if (!result.ok) return "dead";
  const status = result.status;
  if (status >= 200 && status < 400) return "ok";
  if (status === 404 || status === 410 || status === 451) return "dead";
  // Bot-block / rate-limit / auth-wall: warn but don't fail the build.
  if ([401, 403, 405, 406, 409, 429, 999].includes(status)) return "warn";
  if (status >= 500) return "dead";
  return "warn";
}

async function runWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const current = next++;
      results[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function main() {
  const items = collectUrls();
  if (items.length === 0) {
    console.log("No URLs found.");
    return;
  }

  console.log(`Checking ${items.length} unique URL(s)...\n`);
  const results = await runWithConcurrency(items, CONCURRENCY, async (item) => {
    const result = await checkUrl(item.url);
    return { ...item, ...result, verdict: classify(result) };
  });

  const dead = [];
  const warn = [];
  const ok = [];

  for (const r of results) {
    if (r.verdict === "dead") dead.push(r);
    else if (r.verdict === "warn") warn.push(r);
    else ok.push(r);
  }

  const line = (r) => {
    const status = r.ok ? `${r.status}` : `ERR`;
    const detail = r.ok ? "" : ` (${r.error})`;
    const via = r.method === "GET" && r.headStatus ? ` [HEAD ${r.headStatus} -> GET]` : "";
    const location = r.sources[0];
    const label = r.labels[0] !== "json" ? ` "${r.labels[0]}"` : "";
    return `  ${status.padEnd(4)} ${r.url}${detail}${via}\n       <- ${location}${label}`;
  };

  if (ok.length) {
    console.log(`OK (${ok.length})`);
    for (const r of ok) console.log(line(r));
    console.log();
  }

  if (warn.length) {
    console.log(`WARN (${warn.length}) — not failing (bot-block/rate-limit/auth-wall):`);
    for (const r of warn) console.log(line(r));
    console.log();
  }

  if (dead.length) {
    console.log(`DEAD (${dead.length}) — these links are broken:`);
    for (const r of dead) console.log(line(r));
    console.log();
  }

  console.log(`Summary: ${ok.length} ok, ${warn.length} warn, ${dead.length} dead`);

  if (dead.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
