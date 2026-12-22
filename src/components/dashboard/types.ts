import type { CategoryDef, Task } from "../../../shared/types";

// A top-level category on the Dashboard with its open tasks, including its
// subcategories'. Notes are only counted.
export type CategoryCard = { category: CategoryDef; items: Task[]; noteCount: number };
