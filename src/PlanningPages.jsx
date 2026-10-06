import React, { useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, ListTodo } from "lucide-react";
import { api, errorMessage, list, referenceList } from "./api";
import {
  dateLabel,
  fmtTime,
  inDateScope,
  localDate,
  startOfWeek,
} from "./dates";
import {
  DateNavigator,
  Empty,
  ErrorState,
  Loading,
  PageHeader,
  Status,
} from "./ui";
import { useRemote } from "./useRemote";

const initialPeriod = () => ({
  scope: "day",
  day: localDate(),
  week: startOfWeek(localDate()),
});
const groupByDay = (rows, field) => {
  const groups = new Map();
  for (const row of rows) {
    const day = row[field] ? localDate(new Date(row[field])) : "none";
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(row);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
};
export function CalendarPage({
  me,
  Booking,
  startBooking = false,
  onBookingOpened,
}) {
  const [period, setPeriod] = useState(initialPeriod),
    [showHistory, setShowHistory] = useState(false);
  const [booking, setBooking] = useState(startBooking ? {} : null),
    [mutationBusy, setMutationBusy] = useState(false);
  const appointments = useRemote((signal) =>
    list("appointments", "?ordering=starts_at", { signal }),
  );
  const refs = useRemote(async (signal) => {
    const resources = ["clients", "employees", "services", "statuses"];
    const result = await Promise.allSettled(
      resources.map((resource) =>
        resource === "statuses"
          ? list(resource, "?entity_type=appointment", { signal })
          : referenceList(me, resource, "", { signal }),
      ),
    );
    return {
      ...Object.fromEntries(
        resources.map((resource, i) => [
          resource,
          result[i].status === "fulfilled" ? result[i].value : [],
        ]),
      ),
      warnings: result
        .filter(
          (x) => x.status === "rejected" && x.reason.name !== "AbortError",
        )
        .map((x) => errorMessage(x.reason)),
    };
  });
  const canManage = me.capabilities?.["appointments.manage"];
  const active = useMemo(
    () =>
      (appointments.data || []).filter(
        (a) =>
          showHistory || (!a.cancelled_at && new Date(a.ends_at) > new Date()),
      ),
    [appointments.data, showHistory],
  );
  const visible = active.filter((a) =>
    inDateScope(a.starts_at, period.scope, period.day, period.week),
  );
  const change = (values) => setPeriod((p) => ({ ...p, ...values }));
  const openBooking = (appointment) => {
    setBooking(appointment || {});
    onBookingOpened?.();
  };
  const onSaved = async (saved) => {
    const day = localDate(new Date(saved.starts_at));
    setPeriod({ scope: "day", day, week: startOfWeek(day) });
    setShowHistory(false);
    setBooking(null);
    await appointments.reload();
    await refs.reload();
  };
  const cancel = async (row) => {
    if (!confirm(`Отменить запись «${row.title}»? Она останется в истории.`))
      return;
    setMutationBusy(true);
    try {
      await api(`/v1/appointments/${row.id}/cancel/`, {
        method: "POST",
        body: JSON.stringify({ reason: "Отменено пользователем" }),
      });
      await appointments.reload();
    } catch (error) {
      appointments.setError(errorMessage(error));
    } finally {
      setMutationBusy(false);
    }
  };
  const lookup = (resource, id) =>
    refs.data?.[resource]?.find((x) => x.id === id);
  return (
    <>
      <PageHeader
        title="Расписание"
        desc="Выберите день или неделю. Новая запись появится в блоке своей даты."
        action={canManage ? "Быстрая запись" : null}
        onAction={() => openBooking()}
      />
      <DateNavigator
        {...period}
        onChange={change}
        rows={active}
        dateField="starts_at"
        allLabel="Все записи"
      />
      <div className="view-summary">
        <b>
          {period.scope === "day"
            ? dateLabel(period.day, { year: "numeric" })
            : period.scope === "week"
              ? "Записи выбранной недели"
              : "Все записи по дням"}{" "}
          · {visible.length}
        </b>
        <label>
          <input
            type="checkbox"
            checked={showHistory}
            onChange={(e) => setShowHistory(e.target.checked)}
          />
          Показывать прошедшие и отменённые
        </label>
      </div>
      {appointments.error && (
        <ErrorState message={appointments.error} retry={appointments.reload} />
      )}
      {!!refs.data?.warnings.length && (
        <ErrorState
          message={`Часть справочников не загрузилась: ${refs.data.warnings.join(" · ")}`}
          retry={refs.reload}
        />
      )}
      {appointments.busy ? (
        <Loading />
      ) : visible.length ? (
        groupByDay(visible, "starts_at").map(([day, rows]) => (
          <section className="panel day-group" key={day}>
            <div className="day-group-head">
              <h2>{dateLabel(day, { weekday: "long", year: "numeric" })}</h2>
              <span>{rows.length} записей</span>
              {canManage && day >= localDate() && (
                <button
                  className="text-button"
                  onClick={() => {
                    change({ day, week: startOfWeek(day), scope: "day" });
                    openBooking();
                  }}
                >
                  ＋ Записать на этот день
                </button>
              )}
            </div>
            {rows.map((a) => {
              const patient = lookup("clients", a.client),
                employee = lookup("employees", a.employee),
                service = lookup("services", a.service);
              return (
                <div className="appointment" key={a.id}>
                  <time>
                    {fmtTime(a.starts_at)}
                    <small>{fmtTime(a.ends_at)}</small>
                  </time>
                  <span className="rail" />
                  <div className="appointment-copy">
                    <b>{a.title}</b>
                    <small>
                      {patient
                        ? [patient.last_name, patient.first_name]
                            .filter(Boolean)
                            .join(" ")
                        : a.client_detail?.first_name || "Пациент"}{" "}
                      ·{" "}
                      {employee?.user_detail?.name ||
                        a.employee_detail?.user_detail?.name ||
                        "Сотрудник"}{" "}
                      ·{" "}
                      {service?.name || a.service_detail?.name || "Без услуги"}{" "}
                      ·{" "}
                      {Math.round(
                        (new Date(a.ends_at) - new Date(a.starts_at)) / 60000,
                      )}{" "}
                      мин
                    </small>
                  </div>
                  {canManage &&
                    !a.cancelled_at &&
                    new Date(a.ends_at) > new Date() && (
                      <div className="appointment-actions">
                        <button
                          className="move-btn"
                          disabled={mutationBusy}
                          onClick={() => openBooking(a)}
                        >
                          Перенести
                        </button>
                        <button
                          className="delete-appointment"
                          disabled={mutationBusy}
                          onClick={() => cancel(a)}
                        >
                          Отменить
                        </button>
                      </div>
                    )}
                  <Status
                    text={
                      a.cancelled_at
                        ? "Отменена"
                        : new Date(a.ends_at) <= new Date()
                          ? "Прошедшая"
                          : "Запланирована"
                    }
                    muted={
                      !!a.cancelled_at || new Date(a.ends_at) <= new Date()
                    }
                  />
                </div>
              );
            })}
          </section>
        ))
      ) : (
        <div className="panel">
          <Empty
            icon={CalendarDays}
            text={
              period.scope === "day"
                ? "На выбранный день записей нет"
                : "В выбранном периоде записей нет"
            }
          />
          {canManage && (
            <div className="empty-action">
              <button className="secondary" onClick={() => openBooking()}>
                Создать запись
              </button>
            </div>
          )}
        </div>
      )}
      {booking &&
        (refs.busy ? (
          <Loading />
        ) : (
          refs.data && (
            <Booking
              refs={refs.data}
              me={me}
              appointment={booking.id ? booking : null}
              initialDate={
                booking.starts_at
                  ? localDate(new Date(booking.starts_at))
                  : period.day
              }
              onClose={() => {
                setBooking(null);
                onBookingOpened?.();
              }}
              onSaved={onSaved}
            />
          )
        ))}
    </>
  );
}

export function TasksPage({ me, Editor }) {
  const [period, setPeriod] = useState(initialPeriod),
    [modal, setModal] = useState(false),
    [showCompleted, setShowCompleted] = useState(false),
    [savingId, setSavingId] = useState("");
  const tasks = useRemote((signal) =>
    list("tasks", "?ordering=due_at", { signal }),
  );
  const refs = useRemote(async (signal) => {
    const result = await Promise.allSettled([
      list("statuses", "?entity_type=task", { signal }),
      referenceList(me, "employees", "", { signal }),
    ]);
    return {
      statuses: result[0].status === "fulfilled" ? result[0].value : [],
      employees: result[1].status === "fulfilled" ? result[1].value : [],
      warnings: result
        .filter(
          (x) => x.status === "rejected" && x.reason.name !== "AbortError",
        )
        .map((x) => errorMessage(x.reason)),
    };
  });
  const canManage = me.capabilities?.["tasks.manage"];
  const rows = (tasks.data || []).filter(
    (t) => showCompleted || !t.completed_at,
  );
  const visible = rows.filter((t) =>
    inDateScope(t.due_at, period.scope, period.day, period.week),
  );
  const priorities = {
    urgent: "Срочно",
    high: "Высокий",
    normal: "Обычный",
    low: "Низкий",
  };
  const complete = async (task) => {
    setSavingId(task.id);
    try {
      const closed = refs.data?.statuses.find((s) => s.is_closed);
      await api(`/v1/tasks/${task.id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          completed_at: new Date().toISOString(),
          ...(closed ? { status: closed.id } : {}),
        }),
      });
      await tasks.reload();
    } catch (error) {
      tasks.setError(errorMessage(error));
    } finally {
      setSavingId("");
    }
  };
  return (
    <>
      <PageHeader
        title="Задачи"
        desc="Задачи сгруппированы по сроку. Без срока доступны в режиме «Все задачи»."
        action={canManage ? "Новая задача" : null}
        onAction={() => setModal(true)}
      />
      <DateNavigator
        {...period}
        onChange={(values) => setPeriod((p) => ({ ...p, ...values }))}
        rows={rows}
        dateField="due_at"
        allLabel="Все задачи"
      />
      <div className="view-summary">
        <b>
          {period.scope === "day"
            ? dateLabel(period.day)
            : period.scope === "week"
              ? "Задачи выбранной недели"
              : "Все задачи по дням"}{" "}
          · {visible.length}
        </b>
        <label>
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
          />
          Показывать выполненные
        </label>
      </div>
      {tasks.error && <ErrorState message={tasks.error} retry={tasks.reload} />}
      {!!refs.data?.warnings.length && (
        <ErrorState
          message={refs.data.warnings.join(" · ")}
          retry={refs.reload}
        />
      )}
      {tasks.busy ? (
        <Loading />
      ) : visible.length ? (
        groupByDay(visible, "due_at").map(([day, items]) => (
          <section className="panel day-group" key={day}>
            <div className="day-group-head">
              <h2>
                {day === "none"
                  ? "Без срока"
                  : dateLabel(day, { weekday: "long", year: "numeric" })}
              </h2>
              <span>{items.length} задач</span>
            </div>
            <div className="planning-tasks">
              {items.map((t) => (
                <article className="planning-task" key={t.id}>
                  <div>
                    <b>{t.title}</b>
                    <p>{t.description || "Без описания"}</p>
                    <small>
                      <Clock3 size={14} />
                      {t.due_at ? fmtTime(t.due_at) : "Без срока"} ·{" "}
                      {t.assignees
                        ?.map(
                          (id) =>
                            refs.data?.employees.find((e) => e.id === id)
                              ?.user_detail?.name,
                        )
                        .filter(Boolean)
                        .join(", ") || "Без исполнителя"}
                    </small>
                  </div>
                  <span className={`priority p-${t.priority}`}>
                    {priorities[t.priority] || t.priority}
                  </span>
                  {t.completed_at ? (
                    <Status text="Выполнена" muted />
                  ) : (
                    canManage && (
                      <button
                        className="secondary"
                        disabled={!!savingId}
                        onClick={() => complete(t)}
                      >
                        <Check size={16} />
                        {savingId === t.id ? "Сохраняем…" : "Выполнить"}
                      </button>
                    )
                  )}
                </article>
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="panel">
          <Empty icon={ListTodo} text="В выбранном периоде задач нет" />
        </div>
      )}
      {modal && refs.busy && <Loading />}
      {modal && !refs.busy && (
        <Editor
          title="Новая задача"
          fields={[
            ["title", "Название", "text", true],
            ["description", "Описание", "textarea"],
            [
              "due_at",
              "Срок",
              "datetime-local",
              false,
              null,
              `${period.day}T09:00`,
            ],
            [
              "priority",
              "Приоритет",
              "select",
              true,
              Object.entries(priorities).map(([value, label]) => [
                value,
                label,
              ]),
              "normal",
            ],
            [
              "status",
              "Статус",
              "select",
              true,
              (refs.data?.statuses || [])
                .filter((s) => !s.is_closed)
                .map((s) => [s.id, s.name]),
            ],
            [
              "assignee",
              "Исполнитель",
              "select",
              false,
              [
                ["", "Без исполнителя"],
                ...(refs.data?.employees || []).map((e) => [
                  e.id,
                  e.user_detail?.name,
                ]),
              ],
            ],
          ]}
          onClose={() => setModal(false)}
          onSave={async (values) => {
            const { assignee, ...fields } = values;
            const saved = await api("/v1/tasks/", {
              method: "POST",
              body: JSON.stringify({
                ...fields,
                assignees: assignee
                  ? [assignee]
                  : me.active_company.membership_id
                    ? [me.active_company.membership_id]
                    : [],
              }),
            });
            if (saved.due_at) {
              const day = localDate(new Date(saved.due_at));
              setPeriod({ scope: "day", day, week: startOfWeek(day) });
            } else setPeriod((p) => ({ ...p, scope: "all" }));
            setModal(false);
            await tasks.reload();
          }}
        />
      )}
    </>
  );
}
