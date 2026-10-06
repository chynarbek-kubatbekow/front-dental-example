export const money = (v) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "KZT",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));
export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase() || "F";
export const patientCode = (item) =>
  `P-${String(item?.patient_number || "—").padStart(4, "0")}`;
export const employeeCode = (item) =>
  `D-${String(item?.employee_number || "—").padStart(4, "0")}`;
