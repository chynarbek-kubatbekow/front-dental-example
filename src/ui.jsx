import React, { useEffect, useId, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  RefreshCw,
  X,
} from "lucide-react";
import { dateLabel, localDate, shiftDate, startOfWeek } from "./dates";

export function PageHeader({ title, desc, action, onAction }) {
  return (
    <div className="page-title compact">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action && (
        <button className="primary" onClick={onAction}>
          <span aria-hidden="true">＋</span>
          {action}
        </button>
      )}
    </div>
  );
}
export function Status({ text, muted }) {
  return (
    <span className={muted ? "status muted-status" : "status"}>
      <i aria-hidden="true" />
      {text}
    </span>
  );
}
export function Empty({ icon: Icon, text }) {
  return (
    <div className="empty">
      <Icon size={28} />
      <p>{text}</p>
    </div>
  );
}
export function ErrorState({ message, retry }) {
  return (
    <div className="error-state" role="alert">
      <CircleAlert size={18} />
      <span>{message}</span>
      {retry && (
        <button onClick={() => retry()}>
          <RefreshCw size={15} />
          Повторить
        </button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="table-loading" role="status">
      <span className="spinner" />
      Загружаем данные…
    </div>
  );
}
export function DateNavigator({
  scope,
  day,
  week,
  onChange,
  rows,
  dateField,
  allLabel,
}) {
  const changeWeek = (value) => {
    if (value) {
      const w = startOfWeek(value);
      onChange({
        week: w,
        day: value,
        scope: scope === "day" ? "day" : "week",
      });
    }
  };
  const move = (amount) =>
    onChange({
      week: shiftDate(week, amount),
      day: shiftDate(day, amount),
      scope: scope === "all" ? "week" : scope,
    });
  return (
    <section className="date-navigator" aria-label="Выбор периода">
      <div className="calendar-nav">
        <div>
          <button
            className="icon-btn"
            aria-label="Предыдущая неделя"
            onClick={() => move(-7)}
          >
            <ChevronLeft />
          </button>
          <button
            className="secondary"
            onClick={() =>
              onChange({
                day: localDate(),
                week: startOfWeek(localDate()),
                scope: "day",
              })
            }
          >
            Сегодня
          </button>
          <button
            className="icon-btn"
            aria-label="Следующая неделя"
            onClick={() => move(7)}
          >
            <ChevronRight />
          </button>
        </div>
        <label className="week-picker">
          Выбрать неделю
          <input
            aria-label="Дата недели"
            type="date"
            value={week}
            onChange={(e) => changeWeek(e.target.value)}
          />
        </label>
        <b>
          {dateLabel(week)} —{" "}
          {dateLabel(shiftDate(week, 6), { year: "numeric" })}
        </b>
      </div>
      <div className="period-actions">
        <button
          className={scope === "all" ? "secondary selected" : "secondary"}
          aria-pressed={scope === "all"}
          onClick={() => onChange({ scope: "all" })}
        >
          {allLabel} · {rows.length}
        </button>
        <button
          className={scope === "week" ? "secondary selected" : "secondary"}
          aria-pressed={scope === "week"}
          onClick={() => onChange({ scope: "week" })}
        >
          Вся неделя
        </button>
      </div>
      <div className="calendar-strip">
        {Array.from({ length: 7 }, (_, i) => {
          const value = shiftDate(week, i),
            count = rows.filter(
              (r) =>
                r[dateField] && localDate(new Date(r[dateField])) === value,
            ).length;
          return (
            <button
              key={value}
              aria-label={`${dateLabel(value)}, ${count}`}
              aria-pressed={scope === "day" && day === value}
              className={`${scope === "day" && day === value ? "selected" : ""} ${value === localDate() ? "actual-today" : ""}`}
              onClick={() => onChange({ day: value, scope: "day" })}
            >
              <small>
                {dateLabel(value, {
                  weekday: "short",
                  day: undefined,
                  month: undefined,
                })}
              </small>
              <b>{Number(value.slice(-2))}</b>
              <span className="day-count">{count}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ModalFrame({
  title,
  onClose,
  children,
  className = "",
  saving = false,
}) {
  const ref = useRef(null),
    titleId = useId(),
    closeRef = useRef(onClose),
    savingRef = useRef(saving);
  closeRef.current = onClose;
  savingRef.current = saving;
  useEffect(() => {
    const element = ref.current,
      previous = document.activeElement;
    const focusable = () =>
      [
        ...element.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
        ),
      ].filter((el) => el.getClientRects().length);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (
      element.querySelector("[autofocus]") ||
      focusable().find((el) => el.tagName !== "BUTTON") ||
      element
    ).focus();
    const keydown = (event) => {
      if ([...document.querySelectorAll("[data-modal]")].at(-1) !== element)
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (!savingRef.current) closeRef.current();
      }
      if (event.key === "Tab") {
        const items = focusable(),
          first = items[0],
          last = items.at(-1);
        if (!first) {
          event.preventDefault();
          element.focus();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !element.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !element.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = originalOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <section
        ref={ref}
        data-modal
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`modal ${className}`}
      >
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Закрыть окно"
            disabled={saving}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
