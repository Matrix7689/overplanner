import { Archive, Check, Pin, PinOff, Trash2 } from "lucide-react";
import { isCurrent, isNote, type Item } from "../../shared/types";
import { RowMark, RowText, type ItemRowProps } from "../components/ItemRow";
import { completeTask } from "../lib/celebrate";
import { useStore } from "../store/useStore";
import { SwipeRow, type SwipeAction } from "./SwipeRow";

// What swiping a task or note does: right finishes it, left offers the rest.
export function useSwipeActions(item: Item, category?: string): { right: SwipeAction | null; left: SwipeAction[] } {
  const setStatus = useStore((s) => s.setStatus);
  const updateItem = useStore((s) => s.updateItem);
  const deleteItem = useStore((s) => s.deleteItem);
  const remove: SwipeAction = { label: "Delete", icon: Trash2, run: () => deleteItem(item.id), danger: true };
  if (!isCurrent(item)) return { right: null, left: [remove] };
  return {
    right: isNote(item)
      ? { label: "Archive", icon: Archive, run: () => setStatus(item.id, "archived") }
      : { label: "Done", icon: Check, run: (at) => completeTask(item, at, category) },
    left: [{ label: item.pinned ? "Unpin" : "Pin", icon: item.pinned ? PinOff : Pin, run: () => updateItem(item.id, { pinned: !item.pinned }) }, remove],
  };
}

// A row on phones: the checkbox and the text. The editor has every button.
export function PhoneItemRow(props: ItemRowProps) {
  const { item } = props;
  return (
    <li>
      <SwipeRow {...useSwipeActions(item, props.hideCategory)}>
        <div className="flex items-start gap-3 py-0.5">
          <RowMark item={item} category={props.hideCategory} className="mt-3" />
          <RowText {...props} className="flex min-h-11 flex-col justify-center py-1.5" />
          {item.pinned && (
            <>
              <Pin className="mt-3.5 size-4 shrink-0 rotate-45 fill-current text-caption" aria-hidden />
              <span className="sr-only">Pinned</span>
            </>
          )}
        </div>
      </SwipeRow>
    </li>
  );
}
