export type TaskStatus = "open" | "done";

export type Task = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  dueDate: string | null;
  status: TaskStatus;
  completedOn: string | null;
  sortOrder: number;
  createdAt: string;
};

export function formatTaskDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const utcNoon = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(utcNoon);
}

export function taskPlaceLabel(task: Task): string {
  return task.dueDate ? formatTaskDate(task.dueDate) : "Inbox";
}

export function isTaskOverdue(task: Task, date: string): boolean {
  return task.status === "open" && task.dueDate != null && task.dueDate < date;
}

export function daysUntilDue(dueDate: string, date: string): number {
  const [dueYear, dueMonth, dueDay] = dueDate.split("-").map(Number);
  const [year, month, day] = date.split("-").map(Number);
  const dueUtc = Date.UTC(dueYear, dueMonth - 1, dueDay);
  const todayUtc = Date.UTC(year, month - 1, day);
  return Math.round((dueUtc - todayUtc) / 86_400_000);
}

function dayCountLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function taskDueLabel(task: Task, date: string): string {
  const place = taskPlaceLabel(task);
  return isTaskOverdue(task, date) ? `Overdue · ${place}` : place;
}

export function taskTodayDueLabel(task: Task, date: string): string {
  if (task.dueDate == null) {
    return "Inbox";
  }

  const days = daysUntilDue(task.dueDate, date);
  const place = formatTaskDate(task.dueDate);
  if (days === 0) {
    return `${place} · Due Today`;
  }
  if (days > 0) {
    return `${place} · ${dayCountLabel(days, "day", "days")}`;
  }
  return `${place} · overdue`;
}

export function taskMetaLabel(task: Task): string {
  return [taskPlaceLabel(task), task.location].filter(Boolean).join(" · ");
}
