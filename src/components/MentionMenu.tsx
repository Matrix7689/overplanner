import type { Mentions } from "../lib/useMentions";
import { MentionList } from "../ui/MentionList";
import { categoryOption } from "./CategoryIcon";

// The categories that match what follows "@" in Quick Add.
export function MentionMenu({ mentions: { id, open, matches, index, setIndex, pick } }: { mentions: Mentions }) {
  return (
    <>
      {open && <MentionList id={id} label="Categories" options={matches.map(categoryOption)} index={index} onIndex={setIndex} onPick={pick} />}
      <span role="status" className="sr-only">
        {open && `${matches.length} ${matches.length === 1 ? "category" : "categories"}. ${matches[index].name}`}
      </span>
    </>
  );
}
