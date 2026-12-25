import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/sheet";
import { formatPretty, type Habit } from "@/lib/habits";
import { cn } from "@/lib/cn";

export function NoteSheet({
  habit,
  dateKey,
  onOpenChange,
  onSave,
}: {
  habit: Habit;
  dateKey: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (key: string, done: boolean, note: string) => void;
}) {
  const open = dateKey !== null;
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const token = useRef<string | null>(null);

  useEffect(() => {
    if (!dateKey) {
      token.current = null;
      return;
    }
    if (token.current === dateKey) return;
    token.current = dateKey;
    const log = habit.logs[dateKey];
    setText(log?.note ?? "");
    setDone(Boolean(log?.done));
  }, [dateKey, habit]);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      label={dateKey ? formatPretty(dateKey) : "Note"}
      description="What went well? What got in the way?"
      footer={
        <button
          type="button"
          onClick={() => {
            if (!dateKey) return;
            onSave(dateKey, done, text);
            onOpenChange(false);
          }}
          className="h-12 w-full rounded-full bg-coral text-base font-semibold text-on-coral"
        >
          Save note
        </button>
      }
    >
      <div className="grid gap-4">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="What went well? What got in the way?"
          maxLength={500}
          rows={5}
          className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-base text-fg outline-none"
        />
        <button
          type="button"
          role="switch"
          aria-checked={done}
          onClick={() => setDone((value) => !value)}
          className="flex h-14 items-center justify-between rounded-2xl border border-line px-4"
        >
          <span className="text-sm font-medium">Marked done</span>
          <span className={cn("flex h-7 w-12 rounded-full p-0.5", done ? "bg-coral" : "bg-line")}>
            <span className={cn("block size-6 rounded-full bg-fg transition-transform", done && "translate-x-5")} />
          </span>
        </button>
        {text.trim() ? (
          <button
            type="button"
            onClick={() => setText("")}
            className="h-11 text-sm font-medium text-coral"
          >
            Clear note
          </button>
        ) : null}
      </div>
    </Sheet>
  );
}
