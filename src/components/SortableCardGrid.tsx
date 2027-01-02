import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  ids: string[];
  onReorder: (ids: string[]) => void;
  // `dragged` is true for the card being dragged, both in its place and under the pointer.
  // `dragging` is true for every card while any of them is.
  renderCard: (id: string, dragged: boolean, dragging: boolean) => ReactNode;
  variant?: "cards" | "rows";
};

// "cards" are in up to three columns, filled left to right (card 1, 2, 3 across
// the top row, and so on), so the order reads like Google Keep's. "rows" are
// slim, in up to two columns, filled down the first and then the second. Both can be
// dragged to a new place: with a mouse after a few pixels of movement, on a
// touch screen after a short long-press, so clicks and scrolling still work.
// Other cards make room live while dragging; the new order is reported on drop.
export function SortableCardGrid({ ids, onReorder, renderCard, variant = "cards" }: Props) {
  const rows = variant === "rows";
  const columns = useColumnCount(rows);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const lastMove = useRef(0);
  const order = draft ?? ids;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    setDraft(ids);
  };

  // Move the dragged card into the hovered card's place. A short cooldown
  // stops two cards of different heights from swapping back and forth. Rows go
  // without it: a quick drag crosses several within the cooldown.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || over.id === active.id) return;
    const now = Date.now();
    if (!rows && now - lastMove.current < 120) return;
    lastMove.current = now;
    setDraft((current) => {
      const list = current ?? ids;
      const from = list.indexOf(String(active.id));
      const to = list.indexOf(String(over.id));
      if (from < 0 || to < 0) return list;
      const next = [...list];
      next.splice(from, 1);
      next.splice(to, 0, String(active.id));
      return next;
    });
  };

  const finish = (save: boolean) => {
    if (save && draft && draft.join() !== ids.join()) onReorder(draft);
    setDraft(null);
    setActiveId(null);
  };

  const cols: string[][] = Array.from({ length: columns }, () => []);
  const perColumn = Math.ceil(order.length / columns);
  order.forEach((id, i) => cols[rows ? Math.floor(i / perColumn) : i % columns].push(id));

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={() => finish(true)}
      onDragCancel={() => finish(false)}
    >
      <div className="grid items-start gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {cols.map((col, i) => (
          <div key={i} className={`flex min-w-0 flex-col ${rows ? "gap-2" : "gap-4"}`}>
            {col.map((id) => (
              <SortableCard key={id} id={id} placeholder={id === activeId}>
                {renderCard(id, id === activeId, activeId !== null)}
              </SortableCard>
            ))}
          </div>
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeId ? <div className="pop-shadow rotate-1 cursor-grabbing rounded-2xl">{renderCard(activeId, true, true)}</div> : null}
      </DragOverlay>
    </DndContext>
  );
}

function SortableCard({ id, placeholder, children }: { id: string; placeholder: boolean; children: ReactNode }) {
  const drag = useDraggable({ id });
  const drop = useDroppable({ id });
  return (
    <div
      ref={(el) => {
        drag.setNodeRef(el);
        drop.setNodeRef(el);
      }}
      {...drag.listeners}
      aria-roledescription="draggable card"
      className={`cursor-grab rounded-2xl transition-opacity active:cursor-grabbing ${placeholder ? "opacity-30" : ""}`}
    >
      {children}
    </div>
  );
}

// Cards: 1 column on phones, 2 on tablets, 3 from 1024px. Rows: 2 from 1024px.
function useColumnCount(rows: boolean): number {
  const count = () => {
    if (matchMedia("(min-width: 1024px)").matches) return rows ? 2 : 3;
    return !rows && matchMedia("(min-width: 640px)").matches ? 2 : 1;
  };
  const [columns, setColumns] = useState(count);
  useEffect(() => {
    const queries = [matchMedia("(min-width: 1024px)"), matchMedia("(min-width: 640px)")];
    const update = () => setColumns(count());
    queries.forEach((q) => q.addEventListener("change", update));
    return () => queries.forEach((q) => q.removeEventListener("change", update));
  }, [rows]);
  return columns;
}
