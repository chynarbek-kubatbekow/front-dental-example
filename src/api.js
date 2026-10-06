const BASE = (
  import.meta.env?.VITE_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/$/, "");

export const session = {
  get token() {
    return localStorage.getItem("fundament_token") || "";
  },
  set token(value) {
    value
      ? localStorage.setItem("fundament_token", value)
      : localStorage.removeItem("fundament_token");
  },
  get company() {
    return localStorage.getItem("fundament_company") || "";
  },
  set company(value) {
    value
      ? localStorage.setItem("fundament_company", value)
      : localStorage.removeItem("fundament_company");
  },
  clear() {
    this.token = "";
    this.company = "";
  },
};

export async function api(path, options = {}) {
  const { context, ...requestOptions } = options;
  const token = context?.token ?? session.token;
  const company = context?.company ?? session.company;
  const headers = { Accept: "application/json", ...options.headers };
  const isLogin = path === "/auth/token/";
  if (token && !isLogin) headers.Authorization = `Token ${token}`;
  if (company && !isLogin) headers["X-Company-ID"] = company;
  if (options.body && !(options.body instanceof FormData))
    headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(`${BASE}${path}`, { ...requestOptions, headers });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Нет связи с сервером. Проверьте подключение и повторите запрос.",
    );
  }
  const data =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !isLogin && token === session.token) {
      session.clear();
      window.dispatchEvent(new Event("fundament:session-expired"));
    }
    const error = new Error(data?.detail || "Не удалось выполнить запрос");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function list(resource, query = "", options = {}) {
  const rows = [],
    seen = new Set();
  const requestOptions = {
    ...options,
    context: { token: session.token, company: session.company },
  };
  let path = `/v1/${resource}/${query}`;
  while (path) {
    if (seen.has(path))
      throw new Error("Сервер вернул повторяющуюся страницу данных.");
    seen.add(path);
    const data = await api(path, requestOptions);
    if (Array.isArray(data)) return [...rows, ...data];
    rows.push(...(data?.results || []));
    // Never send credentials to a pagination URL supplied by another origin.
    path = data?.next
      ? `/v1/${resource}/${new URL(data.next, `${BASE}/`).search}`
      : "";
  }
  return rows;
}

export function errorMessage(error) {
  const messages = Object.values(error.data || {})
    .flat()
    .filter((x) => typeof x === "string");
  return messages.join(" · ") || error.message || "Не удалось выполнить запрос";
}

export async function referenceList(me, resource, query = "", options = {}) {
  if (!me.capabilities?.[`${resource}.view`]) return [];
  try {
    return await list(resource, query, options);
  } catch (error) {
    if (error.status === 403) return [];
    throw error;
  }
}

export async function login(username, password) {
  session.clear();
  const data = await api("/auth/token/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  session.token = data.token;
  return data;
}
