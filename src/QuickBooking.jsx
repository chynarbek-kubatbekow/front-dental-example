import React, { useState } from "react";
import { api, errorMessage } from "./api";
import { dateLabel, dateTimeISO, fmtTime, localDate } from "./dates";
import { ErrorState, ModalFrame } from "./ui";
import { useRemote } from "./useRemote";

export function QuickBooking({
  refs,
  me,
  appointment,
  initialDate,
  onClose,
  onSaved,
  ClientEditor,
}) {
  const canChooseEmployee = me.permissions?.some((p) =>
    ["*", "appointments.view_all", "appointments.manage_all"].includes(p),
  );
  const [employee, setEmployee] = useState(
    appointment?.employee ||
      (canChooseEmployee
        ? refs.employees[0]?.id
        : me.active_company.membership_id) ||
      me.active_company.membership_id ||
      "",
  );
  const [service, setService] = useState(appointment?.service || "");
  const [duration, setDuration] = useState(
    appointment
      ? Math.round(
          (new Date(appointment.ends_at) - new Date(appointment.starts_at)) /
            60000,
        )
      : 60,
  );
  const [date, setDate] = useState(
    initialDate >= localDate() ? initialDate : localDate(),
  );
  const [client, setClient] = useState(appointment?.client || ""),
    [clients, setClients] = useState(refs.clients);
  const [clientEditor, setClientEditor] = useState(null),
    [manualTime, setManualTime] = useState(""),
    [slot, setSlot] = useState(null);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const slots = useRemote(
    (signal) =>
      employee && date
        ? api(
            `/v1/appointments/available-slots/?employee=${employee}&date=${date}&duration=${duration}&step=15${appointment ? `&exclude=${appointment.id}` : ""}`,
            { signal },
          )
        : Promise.resolve({ slots: [] }),
    [employee, date, duration],
  );
  const change = (callback) => {
    setSlot(null);
    setManualTime("");
    setError("");
    callback();
  };
  const canEditPatient = me.capabilities?.["clients.manage"];
  const employees = (
    refs.employees.length
      ? refs.employees
      : employee
        ? [{ id: employee, user_detail: { name: me.user.name } }]
        : []
  ).filter(
    (e) => canChooseEmployee || e.id === me.active_company.membership_id,
  );
  const save = async (event) => {
    event.preventDefault();
    setError("");
    if (!employee || !client || (!slot && !manualTime) || slots.busy)
      return setError("Выберите сотрудника, пациента и свободное время.");
    try {
      setSaving(true);
      const starts_at = manualTime
        ? dateTimeISO(`${date}T${manualTime}`)
        : slot.starts_at;
      const ends_at = manualTime
        ? new Date(
            new Date(starts_at).getTime() + duration * 60000,
          ).toISOString()
        : slot.ends_at;
      if (new Date(starts_at) <= new Date())
        throw new Error("Выберите время в будущем.");
      const selectedService = refs.services.find((s) => s.id === service);
      const body = appointment
        ? {
            employee,
            service: service || null,
            starts_at,
            ends_at,
            resources: appointment.resources || [],
            notes: appointment.notes || "",
          }
        : {
            title: selectedService?.name || "Запись пациента",
            client,
            employee,
            service: service || null,
            status:
              refs.statuses.find((s) => s.is_default && !s.is_closed)?.id ||
              refs.statuses.find((s) => !s.is_closed)?.id,
            starts_at,
            ends_at,
            resources: [],
            notes: "",
          };
      const saved = await api(
        appointment
          ? `/v1/appointments/${appointment.id}/reschedule/`
          : "/v1/appointments/",
        { method: "POST", body: JSON.stringify(body) },
      );
      await onSaved(saved);
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  };
  const selectedTime = manualTime || (slot ? fmtTime(slot.starts_at) : "");
  return (
    <>
      <ModalFrame
        title={appointment ? "Перенести запись" : "Быстрая запись"}
        onClose={onClose}
        saving={saving}
        className="quick-modal"
      >
        <form onSubmit={save}>
          <p className="modal-description">
            Выберите будущую дату и свободное время. Запись появится в
            расписании этого дня.
          </p>
          <fieldset disabled={saving} className="booking-fields">
            <div className="quick-grid">
              <label>
                Сотрудник
                <select
                  required
                  value={employee}
                  onChange={(e) => change(() => setEmployee(e.target.value))}
                >
                  <option value="">Выберите сотрудника</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.user_detail?.name} · {e.job_title || "сотрудник"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Услуга
                <select
                  value={service}
                  onChange={(e) =>
                    change(() => {
                      setService(e.target.value);
                      setDuration(
                        refs.services.find((s) => s.id === e.target.value)
                          ?.duration_minutes || 60,
                      );
                    })
                  }
                >
                  <option value="">Без услуги</option>
                  {refs.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.duration_minutes} мин
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Дата
                <input
                  type="date"
                  required
                  min={localDate()}
                  value={date}
                  onChange={(e) => change(() => setDate(e.target.value))}
                />
              </label>
              <label>
                Длительность, минут
                <input
                  type="number"
                  required
                  min="5"
                  max="480"
                  value={duration}
                  onChange={(e) => change(() => setDuration(e.target.value))}
                />
              </label>
              <label>
                Пациент
                <select
                  required
                  disabled={!!appointment}
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                >
                  <option value="">Выберите пациента</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      P-{String(c.patient_number || "").padStart(4, "0")} ·{" "}
                      {[c.last_name, c.first_name, c.patronymic]
                        .filter(Boolean)
                        .join(" ")}{" "}
                      · {c.phone || "без телефона"}
                    </option>
                  ))}
                  {appointment && !clients.some((c) => c.id === client) && (
                    <option value={client}>Пациент текущей записи</option>
                  )}
                </select>
              </label>
              {canEditPatient && (
                <div className="patient-quick-actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={!client}
                    onClick={() =>
                      setClientEditor(clients.find((c) => c.id === client))
                    }
                  >
                    Карточка пациента
                  </button>
                  {!appointment && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setClientEditor({})}
                    >
                      ＋ Новый пациент
                    </button>
                  )}
                </div>
              )}
            </div>
            {!employees.length && (
              <ErrorState message="Нет доступного сотрудника. Добавьте сотрудника в разделе «Команда»." />
            )}
            {!clients.length && !appointment && !canEditPatient && (
              <ErrorState message="Нет доступных пациентов для записи. Обратитесь к администратору." />
            )}
            {!refs.statuses.length && !appointment && (
              <ErrorState message="Нет статусов записи. Настройте статусы компании." />
            )}
            <div className="slot-section">
              <b>Свободное время · {duration || "—"} мин</b>
              {slots.error && (
                <ErrorState message={slots.error} retry={slots.reload} />
              )}
              {slots.busy ? (
                <div className="slot-loading" role="status">
                  <span className="spinner" />
                  Ищем интервалы…
                </div>
              ) : slots.data?.slots.length ? (
                <div className="slots">
                  {slots.data.slots.map((s) => (
                    <button
                      type="button"
                      aria-pressed={slot?.starts_at === s.starts_at}
                      className={
                        slot?.starts_at === s.starts_at ? "selected" : ""
                      }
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
                  Свободных интервалов нет. Выберите другой день или сотрудника.
                </div>
              )}
              <div className="manual-time">
                <label>
                  Указать точное время
                  <input
                    type="time"
                    step="60"
                    value={manualTime}
                    onChange={(e) => {
                      setManualTime(e.target.value);
                      setSlot(null);
                    }}
                  />
                </label>
                <small>
                  Время проверяется по графику сотрудника и занятым записям.
                </small>
              </div>
            </div>
          </fieldset>
          {error && <ErrorState message={error} />}
          {selectedTime && (
            <p className="booking-summary">
              {dateLabel(date, { year: "numeric" })}, {selectedTime} ·{" "}
              {duration} мин
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary"
              disabled={saving}
              onClick={onClose}
            >
              Отмена
            </button>
            <button
              className="primary"
              disabled={
                saving ||
                slots.busy ||
                !!slots.error ||
                !employee ||
                !client ||
                !selectedTime ||
                (!appointment && !refs.statuses.length)
              }
            >
              {saving
                ? "Сохраняем…"
                : appointment
                  ? "Перенести запись"
                  : selectedTime
                    ? `Записать на ${selectedTime}`
                    : "Выберите время"}
            </button>
          </div>
        </form>
      </ModalFrame>
      {clientEditor && (
        <ClientEditor
          client={clientEditor.id ? clientEditor : null}
          employees={refs.employees}
          onClose={() => setClientEditor(null)}
          onSaved={(saved) => {
            setClients((items) =>
              clientEditor.id
                ? items.map((c) => (c.id === saved.id ? saved : c))
                : [...items, saved],
            );
            setClient(saved.id);
            setClientEditor(null);
          }}
        />
      )}
    </>
  );
}
