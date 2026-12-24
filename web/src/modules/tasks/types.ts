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

export function taskMetaLabel(task: Task): string {
  return [taskPlaceLabel(task), task.location].filter(Boolean).join(" · ");
}
