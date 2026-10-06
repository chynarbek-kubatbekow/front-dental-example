import React, { useState } from "react";
import { Search, MoreHorizontal, CircleAlert } from "lucide-react";
import { api, list, referenceList, errorMessage } from "./api";
import { patientCode, employeeCode } from "./formatters";
import { UserCell, DataTable } from "./Forms";
import { PageHeader, ErrorState, ModalFrame } from "./ui";
import { useRemote } from "./useRemote";
export function ClientsPage({ me }) {
  const [search, setSearch] = useState(""),
    [editing, setEditing] = useState(null),
    [archiving, setArchiving] = useState(false);
  const remote = useRemote(
    (signal) =>
      list(
        "clients",
        `${search ? `?search=${encodeURIComponent(search)}&` : "?"}ordering=patient_number`,
        { signal },
      ),
    [search],
    search ? 300 : 0,
  );
  const directory = useRemote((signal) =>
    referenceList(me, "employees", "", { signal }),
  );
  const rows = remote.data || [],
    employees = directory.data || [],
    busy = remote.busy,
    error = remote.error;
  const load = remote.reload;
  const archive = async (row) => {
    if (
      !confirm(
        `Переместить пациента ${patientCode(row)} в архив? История записей сохранится.`,
      )
    )
      return;
    setArchiving(true);
    try {
      await api(`/v1/clients/${row.id}/`, { method: "DELETE" });
      await load();
    } catch (error) {
      remote.setError(errorMessage(error));
    } finally {
      setArchiving(false);
    }
  };
  return (
    <>
      <PageHeader
        title="Пациенты"
        desc="Контакты, медицинские заметки и история в одной карточке"
        action={me.capabilities?.["clients.manage"] ? "Новый пациент" : null}
        onAction={() => setEditing({})}
      />
      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input
            placeholder="ФИО, номер пациента, телефон или диагноз…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span>{rows.length} пациентов</span>
      </div>
      {directory.error && (
        <ErrorState message={directory.error} retry={directory.reload} />
      )}
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : (
        <DataTable
          busy={busy}
          columns={[
            "№",
            "Пациент",
            "Контакты",
            "Лечащий врач",
            "Диагноз / заметка",
            "",
          ]}
          rows={rows}
          cells={(row) => [
            <b className="record-code">{patientCode(row)}</b>,
            <UserCell
              name={[row.last_name, row.first_name, row.patronymic]
                .filter(Boolean)
                .join(" ")}
              sub={
                row.birth_date
                  ? `Дата рождения: ${row.birth_date}`
                  : "Дата рождения не указана"
              }
            />,
            <span>
              {row.phone || "Без телефона"}
              <small className="cell-sub">{row.email || ""}</small>
            </span>,
            row.primary_doctor_detail
              ? `${employeeCode(row.primary_doctor_detail)} · ${row.primary_doctor_detail.user_detail?.name}`
              : "Не назначен",
            <span className="clinical-preview">
              {row.diagnosis || row.doctor_notes || row.notes || "Нет заметок"}
            </span>,
            me.capabilities?.["clients.manage"] ? (
              <div className="row-menu">
                <button
                  className="icon-btn"
                  title="Действия"
                  onClick={() => setEditing(row)}
                >
                  <MoreHorizontal size={18} />
                </button>
                <button
                  className="archive-btn"
                  disabled={archiving}
                  onClick={() => archive(row)}
                >
                  В архив
                </button>
              </div>
            ) : null,
          ]}
        />
      )}
      {editing && (
        <ClientEditor
          client={editing.id ? editing : null}
          employees={employees}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      )}
    </>
  );
}

export function ClientEditor({ client, employees, onClose, onSaved }) {
  const [values, setValues] = useState({
    first_name: "",
    last_name: "",
    patronymic: "",
    phone: "",
    email: "",
    birth_date: "",
    primary_doctor: "",
    diagnosis: "",
    doctor_notes: "",
    notes: "",
    ...(client || {}),
  });
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const field = (name) => ({
    value: values[name] || "",
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });
  const save = async (e) => {
    e.preventDefault();
    if (!values.first_name.trim()) return setError("Укажите имя пациента.");
    try {
      setSaving(true);
      const result = await api(
        client ? `/v1/clients/${client.id}/` : "/v1/clients/",
        {
          method: client ? "PATCH" : "POST",
          body: JSON.stringify({
            first_name: values.first_name.trim(),
            last_name: values.last_name.trim(),
            patronymic: values.patronymic.trim(),
            phone: values.phone.trim(),
            email: values.email.trim(),
            birth_date: values.birth_date || null,
            primary_doctor: values.primary_doctor || null,
            diagnosis: values.diagnosis.trim(),
            doctor_notes: values.doctor_notes.trim(),
            notes: values.notes.trim(),
            tags: values.tags || [],
            extra_data: values.extra_data || {},
            is_active: true,
          }),
        },
      );
      await onSaved(result);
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
    <ModalFrame
      title={client ? "Карточка пациента" : "Новый пациент"}
      onClose={onClose}
      saving={saving}
      className="patient-modal"
    >
      <form onSubmit={save}>
        <p className="modal-description">
          {client ? patientCode(client) : "Новая карточка"} · Контакты и
          медицинские заметки
        </p>
        <div className="form-grid">
          <label>
            Фамилия
            <input {...field("last_name")} autoFocus />
          </label>
          <label>
            Имя *<input {...field("first_name")} required />
          </label>
          <label>
            Отчество
            <input {...field("patronymic")} />
          </label>
          <label>
            Дата рождения
            <input type="date" {...field("birth_date")} />
          </label>
          <label>
            Телефон
            <input {...field("phone")} placeholder="+7 700 000 00 00" />
          </label>
          <label>
            Email
            <input type="email" {...field("email")} />
          </label>
          <label className="full">
            Лечащий врач
            <select {...field("primary_doctor")}>
              <option value="">Не назначен</option>
              {values.primary_doctor &&
                !employees.some((x) => x.id === values.primary_doctor) && (
                  <option value={values.primary_doctor}>
                    Назначенный врач
                  </option>
                )}
              {employees.map((x) => (
                <option key={x.id} value={x.id}>
                  {employeeCode(x)} · {x.user_detail?.name} ·{" "}
                  {x.job_title || "сотрудник"}
                </option>
              ))}
            </select>
          </label>
          <label className="full">
            Диагноз
            <textarea
              {...field("diagnosis")}
              placeholder="Предварительный или подтверждённый диагноз"
            />
          </label>
          <label className="full">
            Заметки врача
            <textarea
              {...field("doctor_notes")}
              placeholder="План лечения, противопоказания, важные детали"
            />
          </label>
          <label className="full">
            Заметка администратора
            <textarea
              {...field("notes")}
              placeholder="Например: предпочитает вечернее время"
            />
          </label>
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
          <button className="primary" disabled={saving}>
            {saving ? "Сохраняем…" : "Сохранить карточку"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}
