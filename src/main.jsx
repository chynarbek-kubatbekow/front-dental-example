import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ChevronDown,
  CircleAlert,
  LogOut,
  Menu,
  Sparkles,
  X,
  Building2,
  ArrowRight,
} from "lucide-react";
import { api, login, session, errorMessage } from "./api";
import { setTimeZone } from "./dates";
import { CalendarPage, TasksPage } from "./PlanningPages";
import { QuickBooking } from "./QuickBooking";
import { Empty, ErrorState } from "./ui";
import { Dashboard } from "./Dashboard";
import { navMeta, fallbackNav } from "./navigation";
import { initials } from "./formatters";
import { ClientsPage, ClientEditor } from "./ClientsPage";
import {
  CrudPage,
  TeamPage,
  SettingsPage,
  AuditPage,
  configs,
} from "./DirectoryPages";
import { EntityModal } from "./Forms";
import "./styles.css";

function App() {
  const [me, setMe] = useState(null),
    [loading, setLoading] = useState(!!session.token),
    [error, setError] = useState("");
  const loadMe = async () => {
    try {
      setLoading(true);
      const first = await api("/v1/me/");
      if (
        session.company &&
        !first.companies?.some((c) => c.id === session.company)
      )
        session.company = "";
      if (!session.company && first.companies?.length === 1)
        session.company = first.companies[0].id;
      const current = session.company ? await api("/v1/me/") : first;
      setTimeZone(current.active_company?.timezone);
      setMe(current);
      setError("");
    } catch (e) {
      if (e.status === 401) session.clear();
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const expired = () => {
      setMe(null);
      setError("Сессия истекла. Войдите снова.");
      setLoading(false);
    };
    window.addEventListener("fundament:session-expired", expired);
    return () =>
      window.removeEventListener("fundament:session-expired", expired);
  }, []);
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
        onLogout={() => {
          session.clear();
          setMe(null);
        }}
        onPick={async (id) => {
          session.company = id;
          await loadMe();
        }}
      />
    );
  return (
    <Shell
      me={me}
      key={me.active_company.id}
      refreshMe={async () => {
        const current = await api("/v1/me/");
        setTimeZone(current.active_company?.timezone);
        setMe(current);
      }}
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
  useEffect(() => setError(outerError), [outerError]);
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
            Пациенты, команда и ежедневные задачи собраны в понятной системе.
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
              required
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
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

function CompanyPicker({ me, onPick, onLogout }) {
  return (
    <main className="picker">
      <div className="brand-mark">
        <Building2 size={24} />
      </div>
      <h1>Выберите компанию</h1>
      <p>Рабочее пространство можно сменить позже</p>
      {!me.companies.length && (
        <p>Нет доступных компаний. Обратитесь к администратору.</p>
      )}
      <button className="secondary" onClick={onLogout}>
        Выйти
      </button>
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
  const readPage = () =>
    new URLSearchParams(window.location.hash.slice(1).replace("?", "&")).get(
      "page",
    ) ||
    window.location.hash.slice(1).split("?")[0] ||
    available[0] ||
    "";
  const [page, updatePage] = useState(readPage),
    [mobile, setMobile] = useState(false);
  const [bookingRequested, setBookingRequested] = useState(false);
  const setPage = (value) => {
    window.location.hash = value;
    updatePage(value);
  };
  useEffect(() => {
    const changed = () => updatePage(readPage());
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    if (!available.includes(page)) setPage(available[0] || "");
  }, [available.join(","), page]);
  const company = me.active_company;
  const switchCompany = async (e) => {
    session.company = e.target.value;
    try {
      await refreshMe();
    } catch (error) {
      session.company = company.id;
      alert(errorMessage(error));
    }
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
        </header>
        <main className="content">
          {!available.length ? (
            <Empty
              icon={Building2}
              text="Для вашей роли пока нет доступных разделов. Обратитесь к администратору."
            />
          ) : page === "dashboard" ? (
            <Dashboard
              me={me}
              setPage={setPage}
              onNewBooking={() => {
                setBookingRequested(true);
                setPage("calendar");
              }}
            />
          ) : (
            <ResourcePage
              key={`${company.id}:${page}`}
              page={page}
              me={me}
              refreshMe={refreshMe}
              startBooking={bookingRequested}
              onBookingOpened={() => setBookingRequested(false)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function BookingWithPatient(props) {
  return <QuickBooking {...props} ClientEditor={ClientEditor} />;
}

function ResourcePage({ page, me, refreshMe, startBooking, onBookingOpened }) {
  if (page === "calendar")
    return (
      <CalendarPage
        me={me}
        Booking={BookingWithPatient}
        startBooking={startBooking}
        onBookingOpened={onBookingOpened}
      />
    );
  if (page === "clients") return <ClientsPage me={me} />;
  if (page === "tasks") return <TasksPage me={me} Editor={EntityModal} />;
  if (page === "team") return <TeamPage me={me} />;
  if (page === "settings")
    return <SettingsPage me={me} refreshMe={refreshMe} />;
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

createRoot(document.getElementById("root")).render(<App />);
