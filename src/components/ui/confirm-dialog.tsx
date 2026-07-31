"use client";

import * as React from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ButtonProps["variant"];
}

interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean;
  loading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={variant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ConfirmState {
  open: boolean;
  options: ConfirmOptions;
  resolve?: (value: boolean) => void;
}

/**
 * One implementation for every destructive-action confirmation in the app.
 *
 * ```tsx
 * const { confirm, dialog } = useConfirm();
 * // ...
 * <Can permission="students:delete">
 *   <Button variant="destructive" onClick={async () => {
 *     if (!(await confirm({ title: "Delete student?", description: "This cannot be undone." }))) return;
 *     const result = await deleteStudent(id);
 *     toast.fromActionResult(result, "Student deleted");
 *   }}>Delete</Button>
 * </Can>
 * {dialog}
 * ```
 */
export function useConfirm() {
  const [state, setState] = React.useState<ConfirmState>({
    open: false,
    options: { title: "" },
  });
  const [loading, setLoading] = React.useState(false);

  const confirm = React.useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setState({ open: true, options, resolve });
    });
  }, []);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        state.resolve?.(false);
        setState((s) => ({ ...s, open: false }));
      }
    },
    [state],
  );

  const handleConfirm = React.useCallback(() => {
    state.resolve?.(true);
    setState((s) => ({ ...s, open: false }));
  }, [state]);

  const dialog = (
    <ConfirmDialog
      open={state.open}
      loading={loading}
      onOpenChange={handleOpenChange}
      onConfirm={handleConfirm}
      {...state.options}
    />
  );

  return { confirm, dialog, setLoading };
}
