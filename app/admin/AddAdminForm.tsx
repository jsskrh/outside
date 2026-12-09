"use client";

import { useActionState, useEffect, useRef } from "react";
import { addAdmin } from "@/app/actions";
import { submitTo } from "@/components/submitForm";

export function AddAdminForm() {
  const [state, action, pending] = useActionState(addAdmin, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} className="inline-form" action={action} onSubmit={submitTo(action)}>
      <input
        name="email"
        type="email"
        required
        placeholder="Their Google email"
        aria-label="Email of the new admin"
        autoComplete="off"
      />
      <button className="pill pri" data-main disabled={pending}>
        {pending ? "Adding…" : "Add admin"}
      </button>
      {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
    </form>
  );
}
