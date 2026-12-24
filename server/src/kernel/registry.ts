import { fitnessModule } from "../modules/fitness/index.js";
import { groceryModule } from "../modules/grocery/index.js";
import { habitsModule } from "../modules/habits/index.js";
import { mealsModule } from "../modules/meals/index.js";
import { readingModule } from "../modules/reading/index.js";
import { tasksModule } from "../modules/tasks/index.js";
import type { DayModule, ReviewModule } from "./modules.js";

export const dayModules: DayModule[] = [
  habitsModule,
  mealsModule,
  fitnessModule,
  tasksModule,
  readingModule,
];

export const reviewModules: ReviewModule[] = [
  habitsModule,
  mealsModule,
  fitnessModule,
  tasksModule,
  readingModule,
];

export const registeredModules = [
  habitsModule,
  mealsModule,
  groceryModule,
  tasksModule,
  fitnessModule,
  readingModule,
];
