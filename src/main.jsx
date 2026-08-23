import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  Stethoscope,
  Users,
  X,
  Building2,
  BriefcaseMedical,
  DoorOpen,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { api, list, login, session } from "./api";
import "./styles.css";

const navMeta = {
  dashboard: [LayoutDashboard, "Обзор"],
  calendar: [CalendarDays, "Расписание"],
  tasks: [ListTodo, "Задачи"],
  clients: [Users, "Клиенты"],
  team: [Stethoscope, "Команда"],
  services: [BriefcaseMedical, "Услуги"],
  resources: [DoorOpen, "Ресурсы"],
  settings: [Settings, "Настройки"],
  audit: [Clock3, "История"],
};
const fallbackNav = [
  "dashboard",
  "calendar",
  "tasks",
  "clients",
  "team",
  "services",
  "resources",
  "settings",
];
const pageCopy = {
  calendar: ["Расписание", "Все записи команды в одном месте"],
  tasks: ["Задачи", "Контроль текущей работы"],
  clients: ["Клиенты", "Контакты и история взаимодействия"],
  team: ["Команда", "Сотрудники и их загрузка"],
  services: ["Услуги", "Каталог услуг и стоимость"],
  resources: ["Ресурсы", "Кабинеты и оборудование"],
  settings: ["Настройки", "Параметры компании и модулей"],
  audit: ["История действий", "Изменения внутри компании"],
};
const fmtTime = (v) =>
  v
    ? new Intl.DateTimeFormat("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(v))
    : "—";
const fmtDate = (v) =>
  v
    ? new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
      }).format(new Date(v))
    : "—";
const money = (v) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "KZT",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));
const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase() || "F";

function App() {
  const [me, setMe] = useState(null),
    [loading, setLoading] = useState(!!session.token),
    [error, setError] = useState("");
  const loadMe = async () => {
    try {
      setLoading(true);
      const first = await api("/v1/me/");
      if (!session.company && first.companies?.[0])
        session.company = first.companies[0].id;
      setMe(session.company ? await api("/v1/me/") : first);
      setError("");
    } catch (e) {
      if (e.status === 401) session.clear();
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (session.token) loadMe();
    else setLoading(false);
  }, []);
  if (loading) return <Splash />;
  if (!session.token || !me) return <Login onDone={loadMe} error={error} />;
  if (!me.active_company)
    return (
      <CompanyPicker
        me={me}
        onPick={async (id) => {
          session.company = id;
          await loadMe();
        }}
      />
    );
  return (
    <Shell
      me={me}
      refreshMe={loadMe}
      onLogout={() => {
        session.clear();
        setMe(null);
      }}
    />
  );
}

function Splash() {
  return (
    <div className="splash">
      <div className="brand-mark">
        <Sparkles size={24} />
      </div>
      <b>Fundament</b>
      <span className="spinner" />
    </div>
  );
}

function Login({ onDone, error: outerError }) {
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(outerError);
  const submit = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      setError("");
      await login(username, password);
      await onDone();
    } catch (err) {
      setError(err.status === 400 ? "Проверьте логин и пароль" : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="logo light">
          <span>
            <Sparkles size={19} />
          </span>
          Fundament
        </div>
        <div className="story-copy">
          <span className="eyebrow">Рабочее пространство</span>
          <h1>
            Порядок в расписании.
            <br />
            Спокойствие в работе.
          </h1>
          <p>
            Клиенты, команда и ежедневные задачи собраны в понятной системе.
          </p>
        </div>
        <div className="quote">
          <div className="quote-stars">★★★★★</div>
          <p>
            «Теперь администратор видит весь день сразу, а команда ничего не
            упускает»
          </p>
          <small>Команда Santé Clinic</small>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <div className="mobile-logo logo">
            <span>
              <Sparkles size={19} />
            </span>
            Fundament
          </div>
          <span className="eyebrow green">Вход в систему</span>
          <h2>С возвращением</h2>
          <p className="muted">Введите данные вашей учётной записи</p>
          <label>
            Логин
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && (
            <div className="form-error">
              <CircleAlert size={16} />
              {error}
            </div>
          )}
          <button className="primary wide" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner small" />
                Входим…
              </>
            ) : (
              <>
                Войти
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </section>
    </main>
  );
}

function CompanyPicker({ me, onPick }) {
  return (
    <main className="picker">
      <div className="brand-mark">
        <Building2 size={24} />
      </div>
      <h1>Выберите компанию</h1>
      <p>Рабочее пространство можно сменить позже</p>
      <div className="company-list">
        {me.companies.map((c) => (
          <button key={c.id} onClick={() => onPick(c.id)}>
            <span>{initials(c.name)}</span>
            <div>
              <b>{c.name}</b>
              <small>
                {c.roles?.map((r) => r.name).join(", ") || "Участник"}
              </small>
            </div>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    </main>
  );
}

function Shell({ me, refreshMe, onLogout }) {
  const available = me.navigation?.map((n) => n.key) || fallbackNav;
  const [page, setPage] = useState(available[0] || "dashboard"),
    [mobile, setMobile] = useState(false);
  const company = me.active_company;
  const switchCompany = async (e) => {
    session.company = e.target.value;
    await refreshMe();
  };
  return (
    <div className="app-shell">
      <aside className={mobile ? "sidebar open" : "sidebar"}>
        <div className="sidebar-head">
          <div className="logo">
            <span>
              <Sparkles size={18} />
            </span>
            Fundament
          </div>
          <button
            className="icon-btn close-menu"
            onClick={() => setMobile(false)}
          >
            <X />
          </button>
        </div>
        <div className="company-switch">
          <span className="company-avatar">{initials(company.name)}</span>
          <div>
            <b>{company.name}</b>
            <small>{company.job_title || "Рабочее пространство"}</small>
          </div>
          {me.companies.length > 1 && (
            <>
              <ChevronDown size={16} />
              <select value={company.id} onChange={switchCompany}>
                {me.companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <nav>
          {available.map((key) => {
            const [Icon, label] = navMeta[key] || [LayoutDashboard, key];
            return (
              <button
                key={key}
                className={page === key ? "active" : ""}
                onClick={() => {
                  setPage(key);
                  setMobile(false);
                }}
              >
                <Icon size={19} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-user">
          <span>{initials(me.user.name)}</span>
          <div>
            <b>{me.user.name}</b>
            <small>{me.user.email || me.user.username}</small>
          </div>
          <button className="icon-btn" title="Выйти" onClick={onLogout}>
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      {mobile && <button className="scrim" onClick={() => setMobile(false)} />}
      <div className="main">
        <header>
          <button className="icon-btn menu-btn" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <div className="header-company">{company.name}</div>
          <div className="header-date">
            <span className="live-dot" />
            Система работает
          </div>
        </header>
        <main className="content">
          {page === "dashboard" ? (
            <Dashboard setPage={setPage} />
          ) : (
            <ResourcePage page={page} me={me} />
          )}
        </main>
      </div>
    </div>
  );
}

function Dashboard({ setPage }) {
  const [data, setData] = useState(null),
    [appointments, setAppointments] = useState([]),
    [tasks, setTasks] = useState([]),
    [error, setError] = useState("");
  const load = async () => {
    try {
      const [d, a, t] = await Promise.all([
        api("/v1/dashboard/"),
        list("appointments", "?ordering=starts_at"),
        list("tasks", "?ordering=due_at"),
      ]);
      setData(d);
      setAppointments(a.slice(0, 5));
      setTasks(t.filter((x) => !x.completed_at).slice(0, 4));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const greeting =
    new Date().getHours() < 12
      ? "Доброе утро"
      : new Date().getHours() < 18
        ? "Добрый день"
        : "Добрый вечер";
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow green">
            {new Intl.DateTimeFormat("ru-RU", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date())}
          </span>
          <h1>{greeting}</h1>
          <p>Вот что происходит сегодня</p>
        </div>
        <button className="primary" onClick={() => setPage("calendar")}>
          <Plus size={18} />
          Новая запись
        </button>
      </div>
      {error && <ErrorState message={error} retry={load} />}
      <section className="stats">
        <Stat
          label="Записи сегодня"
          value={data?.appointments_today ?? "—"}
          note={`${data?.working_employees ?? 0} сотрудников работают`}
          icon={CalendarDays}
        />
        <Stat
          label="Открытые задачи"
          value={data?.open_tasks ?? "—"}
          note={
            data?.overdue_tasks
              ? `${data.overdue_tasks} просрочено`
              : "Всё идёт по плану"
          }
          icon={ListTodo}
          warn={!!data?.overdue_tasks}
        />
        <Stat
          label="Активные клиенты"
          value={data?.active_clients ?? "—"}
          note="В клиентской базе"
          icon={Users}
        />
      </section>
      <section className="dashboard-grid">
        <div className="panel schedule-panel">
          <PanelHead
            title="Ближайшие записи"
            action="Всё расписание"
            onClick={() => setPage("calendar")}
          />
          {appointments.length ? (
            <div className="appointments">
              {appointments.map((a, i) => (
                <div className="appointment" key={a.id}>
                  <time>
                    {fmtTime(a.starts_at)}
                    <small>
                      {Math.max(
                        1,
                        Math.round(
                          (new Date(a.ends_at) - new Date(a.starts_at)) / 60000,
                        ),
                      )}{" "}
                      мин
                    </small>
                  </time>
                  <span
                    className="rail"
                    style={{
                      background: ["#18695b", "#d28b37", "#6d5cae", "#4588a5"][
                        i % 4
                      ],
                    }}
                  />
                  <div className="appointment-copy">
                    <b>{a.title}</b>
                    <small>{fmtDate(a.starts_at)}</small>
                  </div>
                  <Status
                    text={a.cancelled_at ? "Отменена" : "Запланирована"}
                    muted={!!a.cancelled_at}
                  />
                </div>
              ))}
            </div>
          ) : (
            <Empty icon={CalendarDays} text="На сегодня записей нет" />
          )}
        </div>
        <div className="panel">
          <PanelHead
            title="Задачи"
            action="Все задачи"
            onClick={() => setPage("tasks")}
          />
          {tasks.length ? (
            <div className="task-list">
              {tasks.map((t) => (
                <div className="task" key={t.id}>
                  <span className="task-check">
                    <Check size={13} />
                  </span>
                  <div>
                    <b>{t.title}</b>
                    <small>
                      {t.due_at
                        ? `До ${fmtDate(t.due_at)}, ${fmtTime(t.due_at)}`
                        : "Без срока"}
                    </small>
                  </div>
                  <span className={`priority p-${t.priority}`}>
                    {{
                      low: "Низкий",
                      normal: "Обычный",
                      high: "Высокий",
                      urgent: "Срочно",
                    }[t.priority] || t.priority}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <Empty icon={Check} text="Открытых задач нет" />
          )}
        </div>
      </section>
    </>
  );
}

function Stat({ label, value, note, icon: Icon, warn }) {
  return (
    <div className="stat">
      <div className="stat-icon">
        <Icon size={21} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small className={warn ? "warning" : ""}>{note}</small>
      </div>
    </div>
  );
}
function PanelHead({ title, action, onClick }) {
  return (
    <div className="panel-head">
      <h2>{title}</h2>
      <button onClick={onClick}>
        {action}
        <ArrowRight size={16} />
      </button>
    </div>
  );
}
function Status({ text, muted }) {
  return (
    <span className={muted ? "status muted-status" : "status"}>
      <i />
      {text}
    </span>
  );
}
function Empty({ icon: Icon, text }) {
  return (
    <div className="empty">
      <Icon size={28} />
      <p>{text}</p>
    </div>
  );
}
function ErrorState({ message, retry }) {
  return (
    <div className="error-state">
      <CircleAlert size={18} />
      <span>{message}</span>
      <button onClick={retry}>
        <RefreshCw size={15} />
        Повторить
      </button>
    </div>
  );
}

const configs = {
  clients: {
    resource: "clients",
    columns: ["Клиент", "Контакты", "Метки", "Статус"],
    title: (r) => `${r.first_name} ${r.last_name || ""}`,
    cells: (r) => [
      <UserCell
        key="n"
        name={`${r.first_name} ${r.last_name || ""}`}
        sub={r.email || "Без почты"}
      />,
      r.phone || "—",
      r.tags?.length ? r.tags.join(", ") : "—",
      <Status
        key="s"
        text={r.is_active ? "Активен" : "В архиве"}
        muted={!r.is_active}
      />,
    ],
    form: [
      ["first_name", "Имя", "text", true],
      ["last_name", "Фамилия"],
      ["phone", "Телефон"],
      ["email", "Email", "email"],
      ["notes", "Заметка", "textarea"],
    ],
  },
  services: {
    resource: "services",
    columns: ["Услуга", "Категория", "Длительность", "Стоимость", "Статус"],
    title: (r) => r.name,
    cells: (r) => [
      <UserCell
        key="n"
        name={r.name}
        sub={r.description || "Без описания"}
        icon
      />,
      r.category || "—",
      `${r.duration_minutes} мин`,
      money(r.price),
      <Status
        key="s"
        text={r.is_active ? "Активна" : "Скрыта"}
        muted={!r.is_active}
      />,
    ],
    form: [
      ["name", "Название", "text", true],
      ["category", "Категория"],
      ["duration_minutes", "Длительность, мин", "number", true, null, 60],
      ["price", "Стоимость", "number", true],
      ["description", "Описание", "textarea"],
    ],
  },
  resources: {
    resource: "resources",
    columns: ["Ресурс", "Тип", "Статус"],
    title: (r) => r.name,
    cells: (r) => [
      <UserCell key="n" name={r.name} sub="Ресурс компании" icon />,
      r.resource_type || "—",
      <Status
        key="s"
        text={r.is_active ? "Доступен" : "Недоступен"}
        muted={!r.is_active}
      />,
    ],
    form: [
      ["name", "Название", "text", true],
      ["resource_type", "Тип ресурса"],
    ],
  },
};

function ResourcePage({ page, me }) {
  if (page === "calendar") return <CalendarPage me={me} />;
  if (page === "tasks") return <TasksPage me={me} />;
  if (page === "team") return <TeamPage me={me} />;
  if (page === "settings") return <SettingsPage me={me} />;
  if (page === "audit") return <AuditPage />;
  const config = configs[page];
  if (!config) return null;
  return (
    <CrudPage
      page={page}
      config={config}
      canManage={me.capabilities?.[`${config.resource}.manage`]}
    />
  );
}

function CrudPage({ page, config, canManage }) {
  const [rows, setRows] = useState([]),
    [search, setSearch] = useState(""),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [modal, setModal] = useState(false);
  const load = async () => {
    try {
      setBusy(true);
      setRows(
        await list(
          config.resource,
          search ? `?search=${encodeURIComponent(search)}` : "",
        ),
      );
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const id = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(id);
  }, [search]);
  const [title, desc] = pageCopy[page];
  return (
    <>
      <PageHeader
        title={title}
        desc={desc}
        action={
          canManage
            ? `Добавить ${page === "clients" ? "клиента" : page === "services" ? "услугу" : "ресурс"}`
            : null
        }
        onAction={() => setModal(true)}
      />
      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input
            placeholder="Поиск…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span>{rows.length} записей</span>
      </div>
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : (
        <DataTable
          columns={
            page === "clients" && canManage
              ? [...config.columns, ""]
              : config.columns
          }
          rows={rows}
          cells={(row) => [
            ...config.cells(row),
            ...(page === "clients" && canManage
              ? [
                  <button
                    className="archive-btn"
                    onClick={async () => {
                      if (
                        !confirm(
                          `Убрать клиента «${config.title(row)}» в архив?`,
                        )
                      )
                        return;
                      await api(`/v1/clients/${row.id}/`, { method: "DELETE" });
                      load();
                    }}
                  >
                    В архив
                  </button>,
                ]
              : []),
          ]}
          busy={busy}
        />
      )}{" "}
      {modal && (
        <EntityModal
          title={`Новый объект`}
          fields={config.form}
          onClose={() => setModal(false)}
          onSave={async (values) => {
            await api(`/v1/${config.resource}/`, {
              method: "POST",
              body: JSON.stringify({ ...values, is_active: true }),
            });
            setModal(false);
            load();
          }}
        />
      )}
    </>
  );
}

function CalendarPage({ me }) {
  const [rows, setRows] = useState([]),
    [refs, setRefs] = useState(null),
    [modal, setModal] = useState(false),
    [reschedule, setReschedule] = useState(null),
    [error, setError] = useState("");
  const load = async () => {
    try {
      const start = encodeURIComponent(new Date().toISOString());
      const [a, c, e, s, st] = await Promise.all([
        list("appointments", `?start=${start}&ordering=starts_at`),
        list("clients"),
        list("employees"),
        list("services"),
        list("statuses", "?entity_type=appointment"),
      ]);
      setRows(a);
      setRefs({ clients: c, employees: e, services: s, statuses: st });
    } catch (x) {
      setError(x.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const by = (arr, id, name) => arr?.find((x) => x.id === id)?.[name] || "";
  return (
    <>
      <PageHeader
        title="Расписание"
        desc="Прошедшие записи скрываются автоматически, но сохраняются в истории"
        action={
          me.capabilities?.["appointments.manage"] ? "Быстрая запись" : null
        }
        onAction={() => setModal(true)}
      />
      {error && <ErrorState message={error} retry={load} />}
      <div className="calendar-strip">
        {[...Array(7)].map((_, i) => {
          const d = new Date();
          d.setDate(d.getDate() + i);
          return (
            <div className={i === 0 ? "today" : ""} key={i}>
              <small>
                {new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(
                  d,
                )}
              </small>
              <b>{d.getDate()}</b>
            </div>
          );
        })}
      </div>
      <div className="panel calendar-list">
        {rows.length ? (
          rows.map((a) => (
            <div className="appointment" key={a.id}>
              <time>
                {fmtDate(a.starts_at)}
                <small>{fmtTime(a.starts_at)}</small>
              </time>
              <span className="rail" />
              <div className="appointment-copy">
                <b>{a.title}</b>
                <small>
                  {by(refs?.clients, a.client, "first_name")} ·{" "}
                  {by(refs?.employees, a.employee, "user_detail")?.name ||
                    "Сотрудник"}{" "}
                  · {by(refs?.services, a.service, "name") || "Без услуги"} ·{" "}
                  {Math.round(
                    (new Date(a.ends_at) - new Date(a.starts_at)) / 60000,
                  )}{" "}
                  мин
                </small>
              </div>
              {me.capabilities?.["appointments.manage"] && (
                <div className="appointment-actions">
                  <button className="move-btn" onClick={() => setReschedule(a)}>
                    Перенести
                  </button>
                  <button
                    className="delete-appointment"
                    onClick={async () => {
                      if (!confirm(`Удалить запись «${a.title}»?`)) return;
                      await api(`/v1/appointments/${a.id}/`, {
                        method: "DELETE",
                      });
                      load();
                    }}
                  >
                    Удалить
                  </button>
                </div>
              )}
              <Status
                text={a.cancelled_at ? "Отменена" : "Запланирована"}
                muted={!!a.cancelled_at}
              />
            </div>
          ))
        ) : (
          <Empty icon={CalendarDays} text="Предстоящих записей нет" />
        )}
      </div>
      {modal && refs && (
        <QuickBooking
          refs={refs}
          onClose={() => setModal(false)}
          onSaved={() => {
            setModal(false);
            load();
          }}
        />
      )}
      {reschedule && refs && (
        <QuickBooking
          refs={refs}
          appointment={reschedule}
          onClose={() => setReschedule(null)}
          onSaved={() => {
            setReschedule(null);
            load();
          }}
        />
      )}
    </>
  );
}

function TasksPage({ me }) {
  const [rows, setRows] = useState([]),
    [statuses, setStatuses] = useState([]),
    [modal, setModal] = useState(false),
    [error, setError] = useState("");
  const load = async () => {
    try {
      const [r, s] = await Promise.all([
        list("tasks", "?ordering=due_at"),
        list("statuses", "?entity_type=task"),
      ]);
      setRows(r);
      setStatuses(s);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <PageHeader
        title="Задачи"
        desc="Приоритеты и контроль исполнения"
        action={me.capabilities?.["tasks.manage"] ? "Новая задача" : null}
        onAction={() => setModal(true)}
      />
      {error && <ErrorState message={error} retry={load} />}
      <div className="kanban">
        {["urgent", "high", "normal"].map((p) => (
          <section key={p}>
            <h3>
              <i className={`p-${p}`} />
              {{ urgent: "Срочные", high: "Важные", normal: "Обычные" }[p]}
              <span>{rows.filter((x) => x.priority === p).length}</span>
            </h3>
            {rows
              .filter((x) => x.priority === p)
              .map((t) => (
                <article key={t.id}>
                  <b>{t.title}</b>
                  <p>{t.description || "Без описания"}</p>
                  <small>
                    <Clock3 size={14} />
                    {t.due_at
                      ? `${fmtDate(t.due_at)}, ${fmtTime(t.due_at)}`
                      : "Без срока"}
                  </small>
                </article>
              ))}
          </section>
        ))}
      </div>
      {modal && (
        <EntityModal
          title="Новая задача"
          fields={[
            ["title", "Название", "text", true],
            ["description", "Описание", "textarea"],
            ["due_at", "Срок", "datetime-local"],
            [
              "priority",
              "Приоритет",
              "select",
              true,
              [
                ["normal", "Обычный"],
                ["high", "Высокий"],
                ["urgent", "Срочный"],
                ["low", "Низкий"],
              ],
            ],
            [
              "status",
              "Статус",
              "select",
              true,
              statuses.map((s) => [s.id, s.name]),
            ],
          ]}
          onClose={() => setModal(false)}
          onSave={async (v) => {
            await api("/v1/tasks/", {
              method: "POST",
              body: JSON.stringify({ ...v, assignees: [] }),
            });
            setModal(false);
            load();
          }}
        />
      )}
    </>
  );
}

function TeamPage({ me }) {
  const [rows, setRows] = useState([]),
    [roles, setRoles] = useState([]),
    [modal, setModal] = useState(false);
  const load = async () => {
    const [people, companyRoles] = await Promise.all([
      list("employees"),
      list("roles"),
    ]);
    setRows(people);
    setRoles(companyRoles);
  };
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <PageHeader
        title="Команда"
        desc="Сотрудники, аккаунты и роли в компании"
        action={
          me.capabilities?.["employees.manage"] ? "Добавить сотрудника" : null
        }
        onAction={() => setModal(true)}
      />
      <div className="team-grid">
        {rows.map((r) => (
          <article className="team-card" key={r.id}>
            <span className="big-avatar" style={{ background: r.color }}>
              {initials(r.user_detail?.name)}
            </span>
            <h3>{r.user_detail?.name}</h3>
            <p>
              {r.job_title || "Сотрудник"}
              {r.roles?.length
                ? ` · ${r.roles
                    .map((id) => roles.find((x) => x.id === id)?.name)
                    .filter(Boolean)
                    .join(", ")}`
                : ""}
            </p>
            <Status
              text={r.is_active ? "Работает" : "Неактивен"}
              muted={!r.is_active}
            />
          </article>
        ))}
      </div>
      {modal && (
        <EntityModal
          title="Новый сотрудник"
          fields={[
            ["first_name", "Имя", "text", true],
            ["last_name", "Фамилия"],
            ["username", "Логин", "text", true],
            ["email", "Email", "email"],
            ["phone", "Телефон"],
            ["job_title", "Должность"],
            [
              "role_id",
              "Роль",
              "select",
              false,
              [["", "Без роли"], ...roles.map((r) => [r.id, r.name])],
            ],
            ["password", "Пароль", "password", true],
          ]}
          onClose={() => setModal(false)}
          onSave={async (v) => {
            const { role_id, ...user } = v;
            const selectedRole =
              role_id || roles.find((role) => role.code === "employee")?.id;
            await api("/v1/users/", {
              method: "POST",
              body: JSON.stringify({
                ...user,
                role_ids: selectedRole ? [selectedRole] : [],
              }),
            });
            setModal(false);
            load();
          }}
        />
      )}
    </>
  );
}

function SettingsPage({ me }) {
  const [data, setData] = useState(null),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    api("/v1/company-settings/").then(setData);
  }, []);
  const toggle = (k) =>
    setData((d) => ({
      ...d,
      enabled_modules: d.enabled_modules.includes(k)
        ? d.enabled_modules.filter((x) => x !== k)
        : [...d.enabled_modules, k],
    }));
  const save = async () => {
    setData(
      await api("/v1/company-settings/", {
        method: "PATCH",
        body: JSON.stringify({
          settings: data.settings,
          enabled_modules: data.enabled_modules,
        }),
      }),
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };
  return (
    <>
      <PageHeader title="Настройки" desc="Модули рабочего пространства" />
      <div className="settings-card">
        <h2>Разделы системы</h2>
        <p>Оставьте только те инструменты, которыми пользуется команда.</p>
        {data?.available_modules.map((k) => (
          <label className="module-row" key={k}>
            <span>
              <b>{navMeta[k]?.[1] || k}</b>
              <small>Доступен сотрудникам с соответствующими правами</small>
            </span>
            <input
              type="checkbox"
              checked={data.enabled_modules.includes(k)}
              onChange={() => toggle(k)}
            />
            <i />
          </label>
        ))}
        {me.capabilities?.["settings.manage"] && (
          <button className="primary" onClick={save}>
            {saved ? (
              <>
                <Check size={18} />
                Сохранено
              </>
            ) : (
              <>Сохранить изменения</>
            )}
          </button>
        )}
      </div>
    </>
  );
}
function AuditPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    list("audit", "?ordering=-created_at").then(setRows);
  }, []);
  return (
    <>
      <PageHeader title="История действий" desc="Прозрачный журнал изменений" />
      <DataTable
        columns={["Дата", "Действие", "Объект", "Автор"]}
        rows={rows}
        cells={(r) => [
          `${fmtDate(r.created_at)}, ${fmtTime(r.created_at)}`,
          r.action,
          r.object_repr || r.model_name,
          r.actor_detail?.name || "Система",
        ]}
      />
    </>
  );
}

function PageHeader({ title, desc, action, onAction }) {
  return (
    <div className="page-title compact">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action && (
        <button className="primary" onClick={onAction}>
          <Plus size={18} />
          {action}
        </button>
      )}
    </div>
  );
}
function UserCell({ name, sub, icon }) {
  return (
    <div className="user-cell">
      <span>{icon ? <BriefcaseMedical size={17} /> : initials(name)}</span>
      <div>
        <b>{name}</b>
        <small>{sub}</small>
      </div>
    </div>
  );
}
function DataTable({ columns, rows, cells, busy }) {
  if (busy)
    return (
      <div className="table-loading">
        <span className="spinner" />
        Загружаем данные…
      </div>
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cells(r).map((c, i) => (
                <td key={i} data-label={columns[i]}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Empty icon={Search} text="Ничего не найдено" />}
    </div>
  );
}

function EntityModal({ title, fields, onClose, onSave }) {
  const initial = Object.fromEntries(
    fields.map(([k, , , req, opts, defaultValue]) => [
      k,
      defaultValue ?? opts?.[0]?.[0] ?? "",
    ]),
  );
  const [values, setValues] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      setError("");
      const cleaned = Object.fromEntries(
        Object.entries(values).filter(([, v]) => v !== ""),
      );
      await onSave(cleaned);
    } catch (err) {
      setError(
        Object.entries(err.data || {})
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" · ") || err.message,
      );
      setBusy(false);
    }
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow green">Fundament</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="form-grid">
          {fields.map(([key, label, type = "text", required, options]) => (
            <label className={type === "textarea" ? "full" : ""} key={key}>
              {label}
              {type === "textarea" ? (
                <textarea
                  required={required}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              ) : type === "select" ? (
                <select
                  required={required}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                >
                  {options.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={type}
                  required={required}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              )}
            </label>
          ))}
        </div>
        {error && (
          <div className="form-error">
            <CircleAlert size={16} />
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Сохраняем…" : "Создать"}
          </button>
        </div>
      </form>
    </div>
  );
}
function QuickBooking({ refs, appointment, onClose, onSaved }) {
  const day = new Date();
  day.setDate(day.getDate() + 1);
  while (day.getDay() === 0 || day.getDay() === 6)
    day.setDate(day.getDate() + 1);
  const iso = day.toISOString().slice(0, 10);
  const [employee, setEmployee] = useState(
      appointment?.employee || refs.employees[0]?.id || "",
    ),
    [service, setService] = useState(
      appointment?.service || refs.services[0]?.id || "",
    ),
    [duration, setDuration] = useState(
      refs.services.find((item) => item.id === appointment?.service)
        ?.duration_minutes ||
        refs.services[0]?.duration_minutes ||
        60,
    ),
    [date, setDate] = useState(iso),
    [client, setClient] = useState(
      appointment?.client || refs.clients[0]?.id || "",
    ),
    [newClient, setNewClient] = useState(false),
    [newClientName, setNewClientName] = useState(""),
    [newClientPhone, setNewClientPhone] = useState(""),
    [manualTime, setManualTime] = useState(""),
    [slot, setSlot] = useState(null),
    [slots, setSlots] = useState([]),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (!employee || !date) return;
    setSlot(null);
    setLoading(true);
    api(
      `/v1/appointments/available-slots/?employee=${employee}&date=${date}&duration=${duration}&step=60${appointment ? `&exclude=${appointment.id}` : ""}`,
    )
      .then((d) => {
        setSlots(d.slots);
        setError("");
      })
      .catch((e) => {
        setSlots([]);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [employee, duration, date]);
  const save = async () => {
    if (
      (!client && !newClient) ||
      (newClient && !newClientName.trim()) ||
      (!slot && !manualTime)
    )
      return setError("Укажите клиента и выберите свободное время.");
    try {
      setSaving(true);
      let appointmentClient = client;
      if (newClient) {
        const createdClient = await api("/v1/clients/", {
          method: "POST",
          body: JSON.stringify({
            first_name: newClientName.trim(),
            last_name: "",
            phone: newClientPhone.trim(),
            email: "",
            notes: "Создан при быстрой записи",
            tags: [],
            extra_data: {},
            is_active: true,
          }),
        });
        appointmentClient = createdClient.id;
      }
      const selectedService = refs.services.find((x) => x.id === service);
      let selectedSlot = slot;
      if (manualTime) {
        const startsAt = new Date(`${date}T${manualTime}:00`);
        selectedSlot = {
          starts_at: startsAt.toISOString(),
          ends_at: new Date(
            startsAt.getTime() + Number(duration) * 60000,
          ).toISOString(),
        };
      }
      await api(
        appointment
          ? `/v1/appointments/${appointment.id}/reschedule/`
          : "/v1/appointments/",
        {
          method: "POST",
          body: JSON.stringify({
            title: selectedService?.name || "Запись клиента",
            client: appointmentClient,
            employee,
            service: service || null,
            status:
              refs.statuses.find((x) => x.is_default)?.id ||
              refs.statuses[0]?.id,
            starts_at: selectedSlot.starts_at,
            ends_at: selectedSlot.ends_at,
            resources: appointment?.resources || [],
            notes: appointment?.notes || "",
          }),
        },
      );
      onSaved();
    } catch (e) {
      setError(
        Object.values(e.data || {})
          .flat()
          .join(" · ") || e.message,
      );
      setSaving(false);
    }
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal quick-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow green">За несколько секунд</span>
            <h2>Быстрая запись</h2>
            <p>Система покажет только действительно свободные интервалы.</p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="quick-grid">
          <label>
            Сотрудник
            <select
              value={employee}
              onChange={(e) => setEmployee(e.target.value)}
            >
              {refs.employees.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.user_detail?.name} — {x.job_title || "сотрудник"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Услуга
            <select
              value={service}
              onChange={(e) => {
                const value = e.target.value;
                setService(value);
                setDuration(
                  refs.services.find((item) => item.id === value)
                    ?.duration_minutes || 60,
                );
              }}
            >
              <option value="">Без услуги · 30 мин</option>
              {refs.services.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} · {x.duration_minutes} мин
                </option>
              ))}
            </select>
          </label>
          <label>
            Длительность, минут
            <input
              type="number"
              min="1"
              max="480"
              value={duration}
              onChange={(e) =>
                setDuration(Math.max(1, Number(e.target.value) || 1))
              }
            />
            <span className="field-help">
              Можно указать 60, 90 или любое время до минуты
            </span>
          </label>
          <label>
            Дата
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          {!newClient ? (
            <label>
              Клиент
              <select
                value={client}
                onChange={(e) => setClient(e.target.value)}
              >
                {refs.clients.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.first_name} {x.last_name} · {x.phone || "без телефона"}
                  </option>
                ))}
              </select>
              {!appointment && (
                <button
                  type="button"
                  className="inline-create"
                  onClick={() => setNewClient(true)}
                >
                  + Новый клиент
                </button>
              )}
            </label>
          ) : (
            <div className="quick-new-client">
              <label>
                Имя нового клиента
                <input
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Например, Анна"
                />
              </label>
              <label>
                Телефон
                <input
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="+7 700 000 00 00"
                />
              </label>
              <button
                type="button"
                className="inline-create"
                onClick={() => setNewClient(false)}
              >
                Выбрать существующего
              </button>
            </div>
          )}
        </div>
        <div className="slot-section">
          <b>Свободное время · длительность {duration} мин</b>
          {loading ? (
            <div className="slot-loading">
              <span className="spinner small-green" />
              Ищем интервалы…
            </div>
          ) : slots.length ? (
            <div className="slots">
              {slots.map((s) => (
                <button
                  className={slot?.starts_at === s.starts_at ? "selected" : ""}
                  key={s.starts_at}
                  onClick={() => {
                    setSlot(s);
                    setManualTime("");
                  }}
                >
                  {fmtTime(s.starts_at)}
                </button>
              ))}
            </div>
          ) : (
            <div className="no-slots">
              На этот день свободных интервалов нет. Выберите другую дату.
            </div>
          )}
          <div className="manual-time">
            <label>
              Точное время вручную
              <input
                type="time"
                step="60"
                value={manualTime}
                onChange={(e) => {
                  setManualTime(e.target.value);
                  if (e.target.value) setSlot(null);
                }}
              />
            </label>
            <small>
              Например, 10:07 или 14:35. Backend проверит график и занятость.
            </small>
          </div>
        </div>
        {error && (
          <div className="form-error">
            <CircleAlert size={16} />
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button className="secondary" onClick={onClose}>
            Отмена
          </button>
          <button
            className="primary"
            disabled={(!slot && !manualTime) || saving}
            onClick={save}
          >
            {saving
              ? "Создаём…"
              : manualTime
                ? `Записать на ${manualTime}`
                : slot
                  ? `Записать на ${fmtTime(slot.starts_at)}`
                  : "Выберите время"}
          </button>
        </div>
      </div>
    </div>
  );
}
function AppointmentModal({ refs, onClose, onSave }) {
  const now = new Date(Date.now() + 3600000);
  now.setMinutes(0, 0, 0);
  const later = new Date(now.getTime() + 1800000);
  return (
    <EntityModal
      title="Новая запись"
      fields={[
        ["title", "Название", "text", true],
        [
          "client",
          "Клиент",
          "select",
          true,
          refs.clients.map((x) => [x.id, `${x.first_name} ${x.last_name}`]),
        ],
        [
          "employee",
          "Сотрудник",
          "select",
          true,
          refs.employees.map((x) => [x.id, x.user_detail?.name]),
        ],
        [
          "service",
          "Услуга",
          "select",
          false,
          [["", "Без услуги"], ...refs.services.map((x) => [x.id, x.name])],
        ],
        [
          "status",
          "Статус",
          "select",
          true,
          refs.statuses.map((x) => [x.id, x.name]),
        ],
        ["starts_at", "Начало", "datetime-local", true],
        ["ends_at", "Окончание", "datetime-local", true],
        ["notes", "Комментарий", "textarea"],
      ]}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

createRoot(document.getElementById("root")).render(<App />);
