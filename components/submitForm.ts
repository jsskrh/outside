import { startTransition, type FormEvent } from "react";

/**
 * An onSubmit handler that sends the form to an action without React's
 * automatic form reset, so a failed save keeps what was typed. Use it
 * together with `action={action}` on the same form: the action attribute is
 * what still works if someone taps before the page has finished loading, and
 * once it has, this handler takes over (React skips its own action and reset
 * when the event was prevented inside a transition).
 *
 * Only the button marked `data-main` goes through here; other buttons with
 * their own `formAction` (like Delete) are left to React as usual.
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
