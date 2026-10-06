import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { build } from "vite";
import { JSDOM } from "jsdom";
import {
  dateTimeISO,
  localDate,
  shiftDate,
  startOfWeek,
} from "../src/dates.js";

test("full frontend flow: days, future booking, all priorities, navigation and settings", async (t) => {
  await build({
    logLevel: "silent",
    build: { outDir: "../.qa/ui-build", emptyOutDir: false },
  });
  const dom = new JSDOM(
    '<!doctype html><html><body><div id="root"></div></body></html>',
    { url: "http://localhost:5173/#calendar", pretendToBeVisual: true },
  );
  t.after(() => dom.window.close());
  for (const name of [
    "window",
    "document",
    "localStorage",
    "HTMLElement",
    "HTMLInputElement",
    "HTMLSelectElement",
    "MutationObserver",
    "Event",
    "KeyboardEvent",
  ])
    globalThis[name] = dom.window[name];
  globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: dom.window.navigator,
  });
  dom.window.HTMLElement.prototype.getClientRects = () => [
    { width: 100, height: 20 },
  ];
  localStorage.setItem("fundament_token", "qa-token");
  localStorage.setItem("fundament_company", "company");
  const today = localDate(),
    tomorrow = shiftDate(today, 1),
    future = startOfWeek(shiftDate(today, 14));
  const clientRows = Array.from({ length: 57 }, (_, i) => ({
    id: `client-${i}`,
    first_name: `Пациент ${i}`,
    last_name: "Тест",
    patient_number: i + 1,
    is_active: true,
  }));
  const employee = {
    id: "employee",
    employee_number: 1,
    user_detail: { name: "Тестовый врач" },
    job_title: "Врач",
    roles: [],
    is_active: true,
  };
  const caps = Object.fromEntries(
    [
      "dashboard",
      "appointments",
      "tasks",
      "clients",
      "employees",
      "services",
      "resources",
      "roles",
      "settings",
      "audit",
    ].flatMap((r) => [
      [`${r}.view`, true],
      [`${r}.manage`, true],
    ]),
  );
  let enabled = [
    "appointments",
    "tasks",
    "clients",
    "employees",
    "services",
    "resources",
    "schedule",
    "comments",
    "audit",
  ];
  const me = () => ({
    user: { name: "Тест", username: "qa" },
    permissions: ["*"],
    active_company: {
      id: "company",
      name: "Тестовая клиника",
      timezone: "Asia/Almaty",
      membership_id: "employee",
    },
    companies: [{ id: "company", name: "Тестовая клиника" }],
    capabilities: caps,
    navigation: [
      "dashboard",
      "calendar",
      "tasks",
      "clients",
      "team",
      "services",
      "resources",
      "settings",
      "audit",
    ]
      .filter(
        (k) => !["services", "resources"].includes(k) || enabled.includes(k),
      )
      .map((key) => ({ key })),
  });
  let appointmentRows = [
    {
      id: "one",
      title: "Завтрашняя запись",
      starts_at: dateTimeISO(`${tomorrow}T10:00`),
      ends_at: dateTimeISO(`${tomorrow}T11:00`),
      client: "client-0",
      employee: "employee",
    },
    {
      id: "two",
      title: "Запись будущей недели",
      starts_at: dateTimeISO(`${future}T10:00`),
      ends_at: dateTimeISO(`${future}T11:00`),
      client: "client-0",
      employee: "employee",
    },
  ];
  let taskRows = [
    {
      id: "low",
      title: "Низкий приоритет",
      priority: "low",
      due_at: dateTimeISO(`${future}T09:00`),
      assignees: ["employee"],
    },
    {
      id: "undated",
      title: "Без срока тест",
      priority: "normal",
      due_at: null,
      assignees: [],
    },
  ];
  const mutations = [],
    calls = [];
  globalThis.fetch = async (raw, options = {}) => {
    if (options.signal?.aborted)
      throw new DOMException("Aborted", "AbortError");
    const url = new URL(raw),
      path = url.pathname.replace("/api/v1/", ""),
      body = options.body ? JSON.parse(options.body) : null;
    calls.push(path);
    let data;
    if (options.method && options.method !== "GET") {
      mutations.push({ path, method: options.method, body });
      if (path === "appointments/") {
        data = { id: "new", ...body };
        appointmentRows.push(data);
      } else if (path === "tasks/") {
        data = { id: "new-task", ...body };
        taskRows.push(data);
      } else if (path.startsWith("tasks/")) {
        const item = taskRows.find((t) => path.includes(t.id));
        Object.assign(item, body);
        data = item;
      } else if (path === "company-settings/") {
        enabled = body.enabled_modules;
        data = {
          ...body,
          available_modules: [
            "appointments",
            "tasks",
            "clients",
            "employees",
            "services",
            "resources",
          ],
        };
      } else if (path === "clients/") {
        data = { id: "new-client", patient_number: 58, ...body };
        clientRows.push(data);
      } else throw new Error(`Unexpected mutation ${path}`);
    } else if (path === "me/") data = me();
    else if (path === "appointments/available-slots/") {
      const date = url.searchParams.get("date");
      data = {
        slots: [
          {
            starts_at: dateTimeISO(`${date}T12:00`),
            ends_at: dateTimeISO(`${date}T13:00`),
          },
        ],
      };
    } else if (path === "appointments/") data = appointmentRows;
    else if (path === "tasks/") data = taskRows;
    else if (path === "clients/") {
      const page = Number(url.searchParams.get("page") || 1);
      data = {
        results: clientRows.slice((page - 1) * 50, page * 50),
        next: page === 1 ? `${url.origin}/api/v1/clients/?page=2` : null,
      };
    } else if (path === "employees/") data = [employee];
    else if (path === "services/")
      data = [
        {
          id: "service",
          name: "Осмотр",
          duration_minutes: 60,
          price: 5000,
          is_active: true,
        },
      ];
    else if (path === "resources/")
      data = [
        {
          id: "resource",
          name: "Кабинет 1",
          resource_type: "Кабинет",
          is_active: true,
        },
      ];
    else if (path === "statuses/")
      data = [
        { id: "status", name: "Новая", is_default: true, is_closed: false },
      ];
    else if (path === "roles/" || path === "audit/") data = [];
    else if (path === "company-settings/")
      data = {
        settings: {},
        enabled_modules: enabled,
        available_modules: [
          "appointments",
          "tasks",
          "clients",
          "employees",
          "services",
          "resources",
        ],
      };
    else if (path === "dashboard/")
      data = {
        appointments_today: 0,
        open_tasks: 2,
        active_clients: 57,
        working_employees: 1,
      };
    else throw new Error(`Unexpected request ${raw}`);
    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    });
  };
  const waitFor = async (predicate) => {
    for (let i = 0; i < 200; i++) {
      if (predicate()) return;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`Timeout. UI: ${document.body.textContent}`);
  };
  const text = () => document.body.textContent;
  const button = (label) =>
    [...document.querySelectorAll("button")].find(
      (b) => b.textContent.trim().replace(/^[＋+]\s*/, "") === label,
    );
  const click = (label) => {
    const element = button(label);
    assert.ok(element, `Button ${label}`);
    assert.equal(element.disabled, false, `Enabled ${label}`);
    element.focus();
    element.click();
  };
  const change = (element, value) => {
    const prototype =
      element.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(
      element,
      value,
    );
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const html = await readFile(resolve("../.qa/ui-build/index.html"), "utf8");
  const script = html.match(/src="([^\"]+\.js)"/)[1].replace(/^\//, "");
  await import(pathToFileURL(resolve("../.qa/ui-build", script)).href);
  await waitFor(() => text().includes("На выбранный день записей нет"));
  assert.equal(text().includes("Система работает"), false);
  assert.equal(document.querySelectorAll(".calendar-strip button").length, 7);
  click("Все записи · 2");
  await waitFor(
    () =>
      text().includes("Завтрашняя запись") &&
      text().includes("Запись будущей недели"),
  );
  assert.equal(document.querySelectorAll(".day-group").length, 2);
  change(document.querySelector('[aria-label="Дата недели"]'), future);
  await waitFor(() => text().includes("Записи выбранной недели"));
  assert.equal(text().includes("Завтрашняя запись"), false);
  document.querySelector(".calendar-strip button").click();
  await waitFor(
    () =>
      document
        .querySelector(".calendar-strip button")
        .getAttribute("aria-pressed") === "true",
  );
  click("Быстрая запись");
  await waitFor(
    () => document.querySelector('[role="dialog"]') && text().includes("12:00"),
  );
  const dialog = document.querySelector('[role="dialog"]');
  assert.equal(dialog.querySelector('input[type="date"]').value, future);
  const clientSelect = [...dialog.querySelectorAll("select")].find((e) =>
    e.innerHTML.includes("client-56"),
  );
  assert.ok(clientSelect, "57th patient is available");
  change(clientSelect, "client-56");
  click("12:00");
  await waitFor(() => button("Записать на 12:00")?.disabled === false);
  click("Записать на 12:00");
  await waitFor(
    () =>
      !document.querySelector('[role="dialog"]') &&
      document.querySelectorAll(".appointment").length === 2,
  );
  assert.equal(
    mutations.find((m) => m.path === "appointments/").body.client,
    "client-56",
  );
  assert.equal(
    localDate(
      new Date(
        mutations.find((m) => m.path === "appointments/").body.starts_at,
      ),
    ),
    future,
  );
  click("Быстрая запись");
  await waitFor(() => document.querySelector('[role="dialog"]'));
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  await waitFor(() => !document.querySelector('[role="dialog"]'));
  assert.ok(
    document.activeElement === button("Быстрая запись"),
    "Focus returns to booking button",
  );
  click("Задачи");
  await waitFor(() => button("Все задачи · 2"));
  click("Все задачи · 2");
  await waitFor(
    () =>
      text().includes("Низкий приоритет") && text().includes("Без срока тест"),
  );
  click("Новая задача");
  await waitFor(() => document.querySelector('[role="dialog"]'));
  const taskDialog = document.querySelector('[role="dialog"]');
  change(
    taskDialog.querySelector('input[type="text"]'),
    "Новая назначенная задача",
  );
  change(
    taskDialog.querySelector('input[type="datetime-local"]'),
    `${future}T14:00`,
  );
  const assigneeSelect = [...taskDialog.querySelectorAll("select")].find((e) =>
    e.innerHTML.includes("Без исполнителя"),
  );
  change(assigneeSelect, "employee");
  taskDialog
    .querySelector("form")
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await waitFor(
    () =>
      text().includes("Новая назначенная задача") &&
      !document.querySelector('[role="dialog"]'),
  );
  assert.deepEqual(mutations.find((m) => m.path === "tasks/").body.assignees, [
    "employee",
  ]);
  assert.equal(
    mutations.find((m) => m.path === "tasks/").body.due_at,
    dateTimeISO(`${future}T14:00`),
  );
  click("Услуги");
  await waitFor(() => text().includes("Осмотр"));
  click("Ресурсы");
  await waitFor(() => text().includes("Кабинет 1"));
  assert.equal(text().includes("Осмотр"), false);
  click("Настройки");
  await waitFor(() => document.querySelectorAll(".module-row").length === 6);
  const servicesToggle = [...document.querySelectorAll(".module-row")]
    .find((e) => e.textContent.includes("Услуги"))
    .querySelector("input");
  servicesToggle.click();
  click("Сохранить изменения");
  await waitFor(() => !button("Услуги") && text().includes("Сохранено"));
  assert.equal(window.location.hash, "#settings");
  assert.ok(calls.includes("resources/"));
  dom.window.close();
});
