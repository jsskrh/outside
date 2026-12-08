import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { isBlocked, upsertGoogleUser } from "@/lib/users";

// Google sign-in. Reads AUTH_SECRET, AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET
// from the environment. Sessions live in a signed cookie (JWT); the user
// record itself lives in Mongo's `users` collection.
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 90 },
  trustHost: true,
  callbacks: {
    // Blocked accounts can't sign in; Auth.js shows them an "access denied"
    // page instead.
    async signIn({ account, profile }) {
      if (account?.provider === "google" && profile?.sub) return !(await isBlocked(profile.sub));
      return true;
    },
    async jwt({ token, account, profile }) {
      if (account?.provider === "google" && profile?.sub) {
        token.uid = await upsertGoogleUser({
          googleId: profile.sub,
          email: profile.email ?? token.email ?? "",
          name: profile.name ?? token.name ?? "Friend",
          image: typeof profile.picture === "string" ? profile.picture : (token.picture ?? null),
        });
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.uid === "string") session.user.id = token.uid;
      return session;
    },
  },
});
