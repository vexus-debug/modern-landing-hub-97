<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## GATEPASS — MANDATORY SKILLS CHECK (applies to every agent, every task)

No plan, implementation, edit, refactor, fix, review, migration, or any other action concerning this codebase may begin until the agent has:

1. Opened `skills/INDEX.md` and identified every skill relevant to the task.
2. Read the relevant skills' `SKILL.md` (and any referenced rules/references files).
3. Followed those skills' instructions throughout the work; where a skill conflicts with the user's explicit request, the user's request wins and the conflict is stated.

Work that skips this gatepass is not permitted. Why: the curated skills in `skills/` encode the quality standards this codebase must follow.

## MANDATORY CHANGELOG — every code change must be logged

Any agent that adds, fixes or changes anything in the app must, in the same task, add an entry at the TOP of the right file:

- Dental clinic dashboard (`/dashboard`) → `src/data/updates/dentalUpdates.ts`
- Lab dashboard (`/lab-dashboard`) → `src/data/updates/labUpdates.ts` (changes affecting both → add to both)

Each entry needs: unique `id`, `date` (YYYY-MM-DD), short `title`, correct `category` (`feature`, `bug_fix`, `improvement`, `ui_ux`, `security`), and `items` written in simple, non-technical language a clinic/lab staff member understands (say what they will notice, not code details). Entries show on each dashboard's Updates page as a chronological timeline. Why: staff must always see what changed.

## Imported structure
- Imported from github.com/vexus-debug/modern-landing-hub-aeff421c as-is: plain Vite SPA (index.html + src/main.tsx, react-router-dom, Tailwind 3). Do not convert to TanStack Start unless asked.
- Supabase publishable config lives in .env (VITE_SUPABASE_*); edge functions and migrations are under supabase/.
