import { startTransition, type FormEvent } from "react";

/**
 * An onSubmit handler that sends the form to an action without React's
 * automatic form reset, so a failed save keeps what was typed. Only the
 * button marked `data-main` goes through here; other buttons with their own
 * `formAction` (like Delete) are left to React as usual.
 */
export function submitTo(dispatch: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    if (submitter && submitter.dataset.main === undefined) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
}
