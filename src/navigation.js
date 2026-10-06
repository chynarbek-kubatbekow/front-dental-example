import {
  LayoutDashboard,
  CalendarDays,
  ListTodo,
  Users,
  Stethoscope,
  BriefcaseMedical,
  DoorOpen,
  Settings,
  Clock3,
} from "lucide-react";
export const navMeta = {
  dashboard: [LayoutDashboard, "Обзор"],
  calendar: [CalendarDays, "Расписание"],
  tasks: [ListTodo, "Задачи"],
  clients: [Users, "Пациенты"],
  team: [Stethoscope, "Команда"],
  services: [BriefcaseMedical, "Услуги"],
  resources: [DoorOpen, "Ресурсы"],
  settings: [Settings, "Настройки"],
  audit: [Clock3, "История"],
};
export const fallbackNav = [
  "dashboard",
  "calendar",
  "tasks",
  "clients",
  "team",
  "services",
  "resources",
  "settings",
];
export const pageCopy = {
  calendar: ["Расписание", "Все записи команды в одном месте"],
  tasks: ["Задачи", "Контроль текущей работы"],
  clients: ["Пациенты", "Контакты и история взаимодействия"],
  team: ["Команда", "Сотрудники и их загрузка"],
  services: ["Услуги", "Каталог услуг и стоимость"],
  resources: ["Ресурсы", "Кабинеты и оборудование"],
  settings: ["Настройки", "Параметры компании и модулей"],
  audit: ["История действий", "Изменения внутри компании"],
};
