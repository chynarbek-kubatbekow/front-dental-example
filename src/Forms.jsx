import React, { useState } from "react";
import { BriefcaseMedical, CircleAlert, Search } from "lucide-react";
import { initials } from "./formatters";
import { dateTimeISO } from "./dates";
import { Empty, ModalFrame } from "./ui";
export function UserCell({ name, sub, icon }) {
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
export function DataTable({ columns, rows, cells, busy }) {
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

export function EntityModal({
  title,
  fields,
  onClose,
  onSave,
  submitLabel = "Создать",
}) {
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
        Object.entries(values)
          .filter(([, value]) => value !== "")
          .map(([key, value]) => [
            key,
            fields.find((field) => field[0] === key)?.[2] === "datetime-local"
              ? dateTimeISO(value)
              : value,
          ]),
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
    <ModalFrame title={title} onClose={onClose} saving={busy}>
      <form onSubmit={submit}>
        <fieldset className="booking-fields" disabled={busy}>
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
                    min={
                      key === "duration_minutes"
                        ? 5
                        : key === "price"
                          ? 0
                          : undefined
                    }
                    minLength={type === "password" ? 8 : undefined}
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
        </fieldset>
        {error && (
          <div className="form-error">
            <CircleAlert size={16} />
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={onClose}
          >
            Отмена
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Сохраняем…" : submitLabel}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
