import type {
  DayModule,
  ModuleId,
  ReviewModule,
} from "../kernel/modules.js";

export function createEmptyModule(
  id: ModuleId,
  title: string,
): DayModule & ReviewModule {
  return {
    id,
    getDay: () => ({
      module: id,
      title,
      items: [],
    }),
    getReviewSection: () => ({
      module: id,
      title,
      prompts: [],
    }),
  };
}
