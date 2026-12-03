# CareCapsule

CareCapsule is a family caregiving app that helps families coordinate medications and appointments for a loved one.

## Stack

- React + TypeScript, built with Vite
- Tailwind CSS v4 (via the `@tailwindcss/vite` plugin; imported in `src/index.css`)
- React Router (`react-router`; `BrowserRouter` in `src/main.tsx`, routes in `src/App.tsx`)
- TanStack Query for server data: logged-in pages load from Supabase through hooks in `src/hooks/`, returning the types in `src/types/models.ts`, with loading, error and empty states (`components/ui/QueryState.tsx`). `RequireMember` lets in approved members only and provides `useCurrentFamily()`
- Supabase for the database (schema in `supabase/migrations/`, client in `src/lib/supabase.ts`, generated types in `src/types/database.ts`; needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`). Login is Supabase Auth with email and password (`useAuth` from `src/lib/auth.ts`; `RequireAuth` guards the logged-in routes). Join, Sign in, Request sent and Family management use the database (Supabase calls in `src/lib/membership.ts` and `src/lib/family.ts`), as do the `AppLayout` sidebar, Family overview, Family calendar, Medication inventory and Add medication (Supabase calls in `src/lib/medications.ts`, form validation in `src/lib/medicationForm.ts`). No logged-in page shows placeholder data. Changes appear live through Supabase Realtime (`src/hooks/useLiveUpdates.ts`, wired in by `RequireMember`); a new table that screens show must be added to that hook's list and to the `supabase_realtime` publication. Nudges and check-ins send no notifications. Dose schedules are daily times only, and a dose counts as taken only when it has a `dose_logs` row (`taken_by` is whoever logged it, not necessarily who took it). Medication inventory keeps its selection in `?member=` and `?medication=`, and its details panel offers "Add to Google Calendar" links and an .ics download for each daily dose time (`src/lib/calendarExport.ts`; floating local times, no account connection); add and edit share `components/MedicationForm.tsx`. The refill countdown (`src/lib/refill.ts`, shown with `components/RefillStatus.tsx`) divides `supply_remaining` by the number of daily dose times, counting 1 unit per dose and skipping as-needed and ended medications; 7 days or fewer shows "Refill soon" on Medication inventory and in Family overview's "Needs attention" section (warning colors are the `warn-*` tokens). A scheduled dose with no log 30 minutes after its time is missed (`dosesOn` and `missedOrLateDoses` in `src/lib/medications.ts`; none before the medication's start date), and one logged after that shows "Taken late". Missed doses show a red "Missed" badge with an icon (`components/MissedDose.tsx`; red is the `danger-*` tokens) on Family overview's "Needs attention" (today and yesterday), Medication inventory and Family calendar, each with "Mark as taken" and "Send a nudge" (`nudgeConfirmation` in `src/lib/nudge.ts`). `/today` (`TodayPage`) is a large-type view for older adults outside `AppLayout` (no sidebar, just a link back): a member picker remembered per family in `localStorage`, today's doses as big cards with "I took it" (min 64px tall) and a 10-second "Undo" (`undoDoseTaken` removes the log and gives back the supply only if logging took some); keep its text 20px or larger. `/medications/summary/:memberId` (`DoctorVisitSummaryPage`, also outside `AppLayout`, opened from "Doctor-visit summary" on Medication inventory) is a printable per-person summary: current medications, 30-day on time / late / missed counts per medication (`src/lib/doseHistory.ts`), health notes as "issues to discuss" and care contacts; "Print or save as PDF" calls `window.print()`, and the print styles (letter `@page`, `.print-plain` black on white, `print:hidden`) are at the end of `src/index.css`. Only coordinators see Delete medication, but the database policy still lets any approved member delete

## Project structure

- `src/pages/` — page-level components, one per route
- `src/components/` — app-level shared components (`Layout.tsx` for the public site, `AppLayout.tsx` for the logged-in app's sidebar + utility bar, `SiteHeader.tsx`, `SiteFooter.tsx`, `Logo.tsx`)
- `src/types/models.ts` — the types the logged-in screens share (`database.ts` beside it is generated from Supabase)
- `src/components/ui/` — reusable building blocks: `Button`/`ButtonLink`, `Card`, `Chip`, `Avatar`, `IconBadge`, `Icon`, `Container`, `SectionHeading`, `Accordion`, `TextField`, `SelectField`, `TextAreaField` (shared field styles in `fieldStyles.ts`), `FilterPills`
- `src/assets/` — icons and images exported from Figma
- `src/index.css` — design tokens in the Tailwind `@theme` block (colors, Nunito font, type scale, spacing, radius, shadows), taken from the Figma Welcome frame. Use these utilities (`bg-primary`, `text-ink`, `rounded-card`, `text-headline`, …) instead of hard-coded values
- `src/App.tsx` — route definitions (`/` is `WelcomePage`, `/sign-in` is `SignInPage`; `/today` is `TodayPage` and `/medications/summary/:memberId` is `DoctorVisitSummaryPage`, inside `RequireMember` but outside `AppLayout`; other logged-in screens (`/family`, `/calendar`, `/manage`, `/medications`, `/medications/new`, `/medications/:id/edit`) share the pathless `AppLayout` route)
- `public/` — static assets served as-is
- `reference/original-index.html` — a teammate's earlier static HTML version, kept for reference only; it is not part of the build

## Commands

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run lint` — lint with oxlint
- `npm run preview` — preview the production build
