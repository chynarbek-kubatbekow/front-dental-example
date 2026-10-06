import React, { useState } from "react";
import { Search, Check, Users } from "lucide-react";
import { api, list, referenceList, errorMessage } from "./api";
import { money, initials, employeeCode } from "./formatters";
import { fmtDate, fmtTime } from "./dates";
import { pageCopy, navMeta } from "./navigation";
import { UserCell, DataTable, EntityModal } from "./Forms";
import { PageHeader, Status, Empty, ErrorState, Loading } from "./ui";
import { useRemote } from "./useRemote";
export const configs = {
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

export function CrudPage({ page, config, canManage }) {
  const [search, setSearch] = useState(""),
    [editing, setEditing] = useState(null),
    [archiving, setArchiving] = useState(false);
  const remote = useRemote(
    (signal) =>
      list(
        config.resource,
        search ? `?search=${encodeURIComponent(search)}` : "",
        { signal },
      ),
    [search, config.resource],
    search ? 300 : 0,
  );
  const rows = remote.data || [];
  const [title, desc] = pageCopy[page];
  const archive = async (row) => {
    if (
      !confirm(
        `Убрать «${config.title(row)}» в архив? Связанные записи сохранятся.`,
      )
    )
      return;
    setArchiving(true);
    try {
      await api(`/v1/${config.resource}/${row.id}/`, { method: "DELETE" });
      await remote.reload();
    } catch (error) {
      remote.setError(errorMessage(error));
    } finally {
      setArchiving(false);
    }
  };
  return (
    <>
      <PageHeader
        title={title}
        desc={desc}
        action={
          canManage
            ? page === "services"
              ? "Добавить услугу"
              : "Добавить ресурс"
            : null
        }
        onAction={() => setEditing({})}
      />
      <div className="toolbar">
        <div className="search">
          <Search size={18} />
          <input
            aria-label="Поиск"
            placeholder="Поиск…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span>{rows.length} записей</span>
      </div>
      {remote.error && (
        <ErrorState message={remote.error} retry={remote.reload} />
      )}
      <DataTable
        busy={remote.busy}
        columns={canManage ? [...config.columns, "Действия"] : config.columns}
        rows={rows}
        cells={(row) => [
          ...config.cells(row),
          ...(canManage
            ? [
                <div className="row-menu">
                  <button className="secondary" onClick={() => setEditing(row)}>
                    Изменить
                  </button>
                  <button
                    className="archive-btn"
                    disabled={archiving}
                    onClick={() => archive(row)}
                  >
                    В архив
                  </button>
                </div>,
              ]
            : []),
        ]}
      />
      {editing && (
        <EntityModal
          title={
            editing.id
              ? "Редактировать"
              : page === "services"
                ? "Новая услуга"
                : "Новый ресурс"
          }
          submitLabel="Сохранить"
          fields={config.form.map((field) =>
            editing.id
              ? [...field.slice(0, 5), editing[field[0]] ?? ""]
              : field,
          )}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            await api(
              `/v1/${config.resource}/${editing.id ? `${editing.id}/` : ""}`,
              {
                method: editing.id ? "PATCH" : "POST",
                body: JSON.stringify({ ...values, is_active: true }),
              },
            );
            setEditing(null);
            await remote.reload();
          }}
        />
      )}
    </>
  );
}

export function TeamPage({ me }) {
  const [modal, setModal] = useState(false);
  const remote = useRemote((signal) => list("employees", "", { signal }));
  const roleRemote = useRemote((signal) =>
    referenceList(me, "roles", "", { signal }),
  );
  const rows = remote.data || [],
    roles = roleRemote.data || [],
    load = remote.reload;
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
      {remote.error && <ErrorState message={remote.error} retry={load} />}
      {roleRemote.error && (
        <ErrorState message={roleRemote.error} retry={roleRemote.reload} />
      )}
      {remote.busy && <Loading />}
      {!remote.busy && !rows.length && !remote.error && (
        <Empty icon={Users} text="Сотрудников пока нет" />
      )}
      <div className="team-grid">
        {rows.map((r) => (
          <article className="team-card" key={r.id}>
            <span className="big-avatar" style={{ background: r.color }}>
              {initials(r.user_detail?.name)}
            </span>
            <h3>
              {employeeCode(r)} · {r.user_detail?.name}
            </h3>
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

export function SettingsPage({ me, refreshMe }) {
  const remote = useRemote((signal) =>
    api("/v1/company-settings/", { signal }),
  );
  const { data, setData } = remote;
  const [saved, setSaved] = useState(false),
    [saving, setSaving] = useState(false);
  const toggle = (k) =>
    setData((d) => ({
      ...d,
      enabled_modules: d.enabled_modules.includes(k)
        ? d.enabled_modules.filter((x) => x !== k)
        : [...d.enabled_modules, k],
    }));
  const save = async () => {
    setSaving(true);
    remote.setError("");
    try {
      setData(
        await api("/v1/company-settings/", {
          method: "PATCH",
          body: JSON.stringify({
            settings: data.settings,
            enabled_modules: data.enabled_modules,
          }),
        }),
      );
      await refreshMe();
      setSaved(true);
    } catch (error) {
      remote.setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <PageHeader title="Настройки" desc="Модули рабочего пространства" />
      {remote.error && (
        <ErrorState message={remote.error} retry={remote.reload} />
      )}
      {remote.busy && <Loading />}
      <div className="settings-card">
        <h2>Разделы системы</h2>
        <p>Оставьте только те инструменты, которыми пользуется команда.</p>
        {data?.available_modules.map((k) => (
          <label className="module-row" key={k}>
            <span>
              <b>
                {{
                  employees: "Команда",
                  schedule: "Рабочие графики",
                  appointments: "Записи",
                  comments: "Комментарии",
                }[k] ||
                  navMeta[k]?.[1] ||
                  k}
              </b>
              <small>Доступен сотрудникам с соответствующими правами</small>
            </span>
            <input
              type="checkbox"
              disabled={!me.capabilities?.["settings.manage"] || saving}
              checked={data.enabled_modules.includes(k)}
              onChange={() => toggle(k)}
            />
            <i />
          </label>
        ))}
        {me.capabilities?.["settings.manage"] && (
          <button className="primary" disabled={saving || !data} onClick={save}>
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
export function AuditPage() {
  const remote = useRemote((signal) =>
    list("audit", "?ordering=-created_at", { signal }),
  );
  const rows = remote.data || [];
  return (
    <>
      <PageHeader title="История действий" desc="Прозрачный журнал изменений" />
      {remote.error && (
        <ErrorState message={remote.error} retry={remote.reload} />
      )}
      <DataTable
        busy={remote.busy}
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
