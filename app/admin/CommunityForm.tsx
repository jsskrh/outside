"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { submitTo } from "@/components/submitForm";
import { addCommunity, deleteCommunity, saveCommunity } from "@/app/actions";
import type { Community } from "@/lib/types";

export function CommunityForm({
  community,
  all,
  eventCount = 0,
  hasChildren = false,
  showPickLink = true,
}: {
  community?: Community;
  all: Community[];
  eventCount?: number;
  hasChildren?: boolean;
  showPickLink?: boolean;
}) {
  const [state, action, pending] = useActionState(community ? saveCommunity : addCommunity, null);
  const formRef = useRef<HTMLFormElement>(null);

  // The add form clears after a successful add; edit forms keep their values.
  useEffect(() => {
    if (state?.ok && !community) formRef.current?.reset();
  }, [state, community]);
  // Only top-level communities can be parents (one level deep).
  const parents = all.filter((c) => !c.parentId && c.id !== community?.id);

  return (
    <form ref={formRef} className="cform" action={action} onSubmit={submitTo(action)}>
      {community && <input type="hidden" name="id" value={community.id} />}
      <input
        name="name"
        defaultValue={community?.name ?? ""}
        placeholder="Name, e.g. Group Therapy"
        required
        maxLength={60}
        aria-label="Community name"
      />
      <input
        name="instagramUrl"
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={community?.instagramUrl ?? ""}
        placeholder="Instagram link"
        aria-label="Instagram link"
      />
      {hasChildren ? (
        <p className="muted note">Has its own sub-communities, so it stays at the top.</p>
      ) : (
        <select name="parentId" defaultValue={community?.parentId ?? ""} aria-label="Part of">
          <option value="">Not part of another community</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              Part of {p.name}
            </option>
          ))}
        </select>
      )}
      <div className="btns">
        <button className="pill pri" data-main disabled={pending}>
          {pending ? "Saving…" : community ? "Save" : "Add community"}
        </button>
        {community && (
          <button
            className="pill ghost bad"
            formAction={deleteCommunity}
            formNoValidate
            onClick={(e) => {
              const extra = eventCount
                ? ` Its ${eventCount} ${eventCount === 1 ? "event stays" : "events stay"}, just without this label.`
                : "";
              if (!window.confirm(`Delete ${community.name}?${extra}`)) e.preventDefault();
            }}
          >
            Delete
          </button>
        )}
        {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
        {community && showPickLink && (
          <Link className="pill" href={`/admin/communities/${community.id}`}>
            Pick events ({eventCount})
          </Link>
        )}
      </div>
    </form>
  );
}
