import test from "node:test";
import assert from "node:assert/strict";
import {
  dateTimeISO,
  inDateScope,
  localDate,
  setTimeZone,
  shiftDate,
  startOfWeek,
  toDateTimeInput,
} from "../src/dates.js";
import { api, list, referenceList, session } from "../src/api.js";

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key),
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = new EventTarget();

test("dates filter separate days and Monday-to-Sunday weeks across months", () => {
  setTimeZone("Asia/Almaty");
  assert.equal(startOfWeek("2026-10-06"), "2026-10-05");
  assert.equal(startOfWeek("2026-11-01"), "2026-10-26");
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(
    inDateScope("2026-10-08T05:00:00Z", "day", "2026-10-06", "2026-10-05"),
    false,
  );
  assert.equal(
    inDateScope("2026-10-08T05:00:00Z", "day", "2026-10-08", "2026-10-05"),
    true,
  );
  assert.equal(
    inDateScope("2026-10-08T05:00:00Z", "week", "2026-10-06", "2026-10-05"),
    true,
  );
  assert.equal(
    inDateScope("2026-10-12T05:00:00Z", "week", "2026-10-06", "2026-10-05"),
    false,
  );
  assert.equal(inDateScope(null, "all", "2026-10-06", "2026-10-05"), true);
  assert.equal(inDateScope(null, "day", "2026-10-06", "2026-10-05"), false);
});
test("company timezone handles midnight and datetime-local values", () => {
  setTimeZone("Asia/Almaty");
  assert.equal(localDate(new Date("2026-10-05T20:30:00Z")), "2026-10-06");
  assert.equal(dateTimeISO("2026-10-06T09:00"), "2026-10-06T04:00:00.000Z");
  setTimeZone("America/New_York");
  assert.equal(dateTimeISO("2026-07-06T09:00"), "2026-07-06T13:00:00.000Z");
  assert.equal(toDateTimeInput("2026-07-06T13:00:00Z"), "2026-07-06T09:00");
  setTimeZone("Asia/Almaty");
});
test("pagination retrieves all 57 rows and keeps tenant headers on our API", async () => {
  session.token = "qa-token";
  session.company = "qa-company";
  const urls = [];
  globalThis.fetch = async (url, options) => {
    urls.push(url);
    assert.equal(options.headers.Authorization, "Token qa-token");
    assert.equal(options.headers["X-Company-ID"], "qa-company");
    const second = url.includes("page=2");
    return new Response(
      JSON.stringify({
        results: Array.from({ length: second ? 7 : 50 }, (_, i) => ({
          id: i + (second ? 50 : 0),
        })),
        next: second
          ? null
          : "https://untrusted.example/api/v1/clients/?search=Ivan&page=2",
      }),
    );
  };
  const rows = await list("clients", "?search=Ivan");
  assert.equal(rows.length, 57);
  assert.equal(rows.at(-1).id, 56);
  assert.equal(
    urls[1],
    "http://127.0.0.1:8000/api/v1/clients/?search=Ivan&page=2",
  );
});
test("missing reference permission does not issue a request or reject the page", async () => {
  globalThis.fetch = async () => {
    throw new Error("must not be called");
  };
  assert.deepEqual(await referenceList({ capabilities: {} }, "roles"), []);
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: "Denied" }), { status: 403 });
  assert.deepEqual(
    await referenceList({ capabilities: { "roles.view": true } }, "roles"),
    [],
  );
});
test("expired session clears credentials and notifies the app", async () => {
  session.token = "old-token";
  session.company = "qa-company";
  let notified = false;
  window.addEventListener(
    "fundament:session-expired",
    () => {
      notified = true;
    },
    { once: true },
  );
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: "Expired" }), { status: 401 });
  await assert.rejects(api("/v1/me/"), (error) => error.status === 401);
  assert.equal(session.token, "");
  assert.equal(session.company, "");
  assert.equal(notified, true);
});
test("network failure has a usable message, request cancellation stays cancellable", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(api("/v1/me/"), /Нет связи с сервером/);
  globalThis.fetch = async () => {
    throw new DOMException("Aborted", "AbortError");
  };
  await assert.rejects(api("/v1/me/"), (error) => error.name === "AbortError");
});
