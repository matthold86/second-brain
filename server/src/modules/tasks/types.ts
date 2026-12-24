export const taskStatuses = ["open", "done"] as const;

export type TaskStatus = (typeof taskStatuses)[number];

export type TaskRecord = {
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

export type TaskInput = {
  title: string;
  description?: string | null;
  location?: string | null;
  dueDate?: string | null;
};

export type TaskReviewAnswer = {
  taskId: string;
  done: boolean;
};
