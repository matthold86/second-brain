import { createEmptyModule } from "../createEmptyModule.js";
import { groceryRoutes } from "./routes.js";

export { groceryRoutes };

export const groceryModule = {
  ...createEmptyModule("grocery", "Grocery"),
};
