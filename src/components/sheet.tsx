import type { ReactNode } from "react";
import { Drawer } from "vaul";

export function Sheet({
  open,
  onOpenChange,
  label,
  description,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-sheet outline-none">
          <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line" aria-hidden="true" />
          <Drawer.Title className="px-5 pt-4 text-lg font-semibold tracking-tight text-balance">
            {label}
          </Drawer.Title>
          <Drawer.Description className={description ? "px-5 pt-1 text-sm text-pretty text-muted" : "sr-only"}>
            {description ?? label}
          </Drawer.Description>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-4">{children}</div>
          {footer ? <div className="px-5 pt-1 pb-safe">{footer}</div> : <div className="pb-2" />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
