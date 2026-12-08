import Link from "next/link";

/** The small print shown next to every "Sign in with Google" button. */
export function SignInNote() {
  return (
    <>
      By signing in you agree to the <Link href="/terms">terms</Link>. Outside only gets your name, email and profile
      photo from Google. <Link href="/privacy">Privacy</Link>
    </>
  );
}
