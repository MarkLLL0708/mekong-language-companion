<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Daily story moments are derived client-side from character photos (src/lib/stories.ts), not stored rows — keeps them free and in sync with admin media.
- Character life status is derived from the character's region and Vietnam time (src/lib/persona-routine.ts), never stored — the same helper feeds both the chat UI and the AI prompt so they stay consistent.
- Drama turns use an abortable latest-turn controller; only its current signal may publish messages or deferred events, so user interruptions cannot be overwritten by stale replies.
- Drama friend invites link to the public `/watch/$roomId` page (outside the signed-in `/app` area) so friends join in one tap; narrator captions come from `src/lib/drama-narrator.ts` client-side, so they cost no extra AI calls.
- Host and spectator Drama feeds share the reading-position hook; following is determined before new content arrives so earlier messages never lose the reader's position.
- Drama narration uses the selected scenario and current speaker/reply signals, not heat alone, to keep emotional descriptions and stakes connected to the conversation.

- Drama scene facts live in a browser-safe helper shared by the setup, narrator and AI prompt; named roles must stay consistent across all three surfaces.
- Drama evidence requests reshow the resolved scenario proof on host and spectator feeds; model-generated tags cannot invent evidence, so chaos cards and endings preserve the same incident.
- Featured additions, confirmed intro fallbacks and bonus clips live in a browser-safe catalog shared by homepage/profile/companion creation; stored admin intros take precedence, and bonus videos stay separate from photo galleries so Stories remain valid.
- Homepage video introductions use a shared gallery fed only by confirmed video-bearing lineup entries; muted loops and a collective pause control reveal all clips without selection tabs.
