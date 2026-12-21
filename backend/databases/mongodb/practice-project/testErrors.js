import "dotenv/config";

const base = `http://localhost:${process.env.PORT || 3000}`;
let pass = 0, fail = 0;

function check(label, ok, extra = "") {
  ok ? pass++ : fail++;
  console.log(ok ? "PASS" : "FAIL", label, ok ? "" : `\n   ${extra}`);
}

async function call(method, path, rawBody) {
  const res = await fetch(base + path, {
    method,
    headers: rawBody !== undefined ? { "Content-Type": "application/json" } : {},
    body: rawBody
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, isJson: (res.headers.get("content-type") || "").includes("application/json") };
}

// A good error response: right status, JSON, an "error" text, and NO stack trace
function expectError(label, r, status, messagePart) {
  const ok = r.status === status && r.isJson && typeof r.json?.error === "string"
    && !("stack" in r.json) && r.json.error.includes(messagePart);
  check(label, ok, `status ${r.status}, body ${r.text.slice(0, 150)}`);
}

try {
  let r = await call("GET", "/api/health");
  check("1 health", r.status === 200 && r.json?.status === "ok", r.text);

  r = await call("GET", "/api/games");
  check("2 list games", r.status === 200 && Array.isArray(r.json?.games), r.text.slice(0, 100));

  expectError("3 players=abc", await call("GET", "/api/games?players=abc"), 400, "players");
  expectError("4 invalid id", await call("GET", "/api/games/abc"), 400, "Invalid");
  expectError("5 missing game", await call("GET", "/api/games/64b7f0c2f1a2b3c4d5e6f701"), 404, "not found");
  expectError("6 unknown route", await call("GET", "/api/nope"), 404, "not found");
  expectError("7 broken JSON", await call("POST", "/api/nope", '{"title": '), 400, "JSON");

  r = await call("GET", "/api/debug/validation");
  expectError("8 validation", r, 400, "Validation");
  check("8b lists the bad fields", Array.isArray(r.json?.details) && r.json.details.length >= 3, r.text.slice(0, 200));

  expectError("9 duplicate email", await call("GET", "/api/debug/duplicate"), 409, "already exists");

  r = await call("GET", "/api/debug/crash");
  expectError("10 sync crash", r, 500, "Something went wrong");
  check("10b internal detail not leaked", !r.text.includes("SECRET"), r.text);

  expectError("11 async crash", await call("GET", "/api/debug/async-crash"), 500, "Something went wrong");

  r = await call("GET", "/api/games");
  check("12 server still alive after the crashes", r.status === 200, r.text.slice(0, 100));

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed (is the server running?):", err.message);
}