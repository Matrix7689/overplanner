import type { Item, Task } from "../../shared/types";
import { groupByDue, splitUndated } from "./agenda";

const RECENT = 10;

export type PhoneAgenda = {
  overdue: Task[];
  today: Task[];
  week: Task[];
  later: { date: string; tasks: Task[] }[];
  laterCount: number;
  pinned: Task[]; // these two have no date
  recent: Task[];
  more: number; // undated tasks not listed
};

// Every open task with a date, as on the Calendar page, then the undated ones
// worth showing. Pure: `today` is a local "YYYY-MM-DD".
export function phoneAgenda(items: Item[], today: string): PhoneAgenda {
  const open = items.filter((it): it is Task => it.kind !== "note" && it.status === "open");
  const { overdue, today: due, week, later, undated } = groupByDue(open, today);
  const { pinned, recent } = splitUndated(undated, RECENT);

  const days: PhoneAgenda["later"] = [];
  for (const task of later) {
    const last = days.at(-1);
    if (last && last.date === task.dueDate) last.tasks.push(task);
    else days.push({ date: task.dueDate!, tasks: [task] });
  }
  return { overdue, today: due, week, later: days, laterCount: later.length, pinned, recent, more: undated.length - pinned.length - recent.length };
}
