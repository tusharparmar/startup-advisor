"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/lib/action";
import { buttonClass, cn, type ButtonVariant } from "./ui";

type Action = (previous: FormState, form: FormData) => Promise<FormState>;

type Props = {
  action: Action;
  submit: string;
  children?: ReactNode;
  className?: string;
  variant?: ButtonVariant;
  /** Clear the fields after a successful submit (for "add" forms). */
  reset?: boolean;
  /** Ask before submitting. */
  confirm?: string;
  /** Accessible name for buttons whose text is ambiguous on its own. */
  submitLabel?: string;
};

export function ActionForm({ action, submit, children, className, variant, reset, confirm, submitLabel }: Props) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (reset && state.ok) ref.current?.reset();
  }, [reset, state]);

  return (
    <form
      ref={ref}
      className={cn(className)}
      onSubmit={(event) => {
        // Submitting by hand keeps the user's input when the server returns an error.
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      <button type="submit" disabled={pending} aria-label={submitLabel} className={buttonClass(variant)}>
        {pending ? "Saving…" : submit}
      </button>
      {state.error && <p role="alert" className="col-span-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
