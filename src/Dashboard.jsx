import React from "react";
import {
  CalendarDays,
  ListTodo,
  Users,
  Plus,
  Check,
  ArrowRight,
} from "lucide-react";
import { api, referenceList } from "./api";
import { fmtTime, fmtDate, getTimeZone } from "./dates";
import { Status, Empty, ErrorState, Loading } from "./ui";
import { useRemote } from "./useRemote";
export function Dashboard({ setPage, me, onNewBooking }) {
  const summary = useRemote((signal) => api("/v1/dashboard/", { signal }));
  const upcoming = useRemote((signal) =>
    referenceList(me, "appointments", "?ordering=starts_at", { signal }),
  );
  const taskList = useRemote((signal) =>
    referenceList(me, "tasks", "?ordering=due_at", { signal }),
  );
  const data = summary.data;
  const appointments = (upcoming.data || [])
    .filter((x) => !x.cancelled_at && new Date(x.ends_at) > new Date())
    .slice(0, 5);
  const tasks = (taskList.data || [])
    .filter((x) => !x.completed_at)
    .slice(0, 4);
  const error = [summary.error, upcoming.error, taskList.error]
    .filter(Boolean)
    .join(" · ");
  const load = () =>
    Promise.allSettled([
      summary.reload(),
      upcoming.reload(),
      taskList.reload(),
    ]);
  const hour = Number(fmtTime(new Date()).split(":")[0]);
  const greeting =
    hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow green">
            {new Intl.DateTimeFormat("ru-RU", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: getTimeZone(),
            }).format(new Date())}
          </span>
          <h1>{greeting}</h1>
          <p>Вот что происходит сегодня</p>
        </div>
        {me.capabilities?.["appointments.manage"] && (
          <button className="primary" onClick={onNewBooking}>
            <Plus size={18} />
            Новая запись
          </button>
        )}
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
          label="Активные пациенты"
          value={data?.active_clients ?? "—"}
          note="В клиентской базе"
          icon={Users}
        />
      </section>
      <section className="dashboard-grid">
        <div className="panel schedule-panel">
          <PanelHead
            title="Ближайшие записи"
            action={
              me.capabilities?.["appointments.view"] ? "Всё расписание" : null
            }
            onClick={() => setPage("calendar")}
          />
          {upcoming.busy ? (
            <Loading />
          ) : appointments.length ? (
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
            <Empty icon={CalendarDays} text="Предстоящих записей нет" />
          )}
        </div>
        <div className="panel">
          <PanelHead
            title="Задачи"
            action={me.capabilities?.["tasks.view"] ? "Все задачи" : null}
            onClick={() => setPage("tasks")}
          />
          {taskList.busy ? (
            <Loading />
          ) : tasks.length ? (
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
      {action && (
        <button onClick={onClick}>
          {action}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
