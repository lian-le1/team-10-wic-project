# CareCapsule

**Everyone's day, at a glance. No calling around.**

A shared medication and check-in space for families caring for someone they love. Like the notes on the fridge, except the whole family can see them from anywhere.

Try it live at **https://carecapsule.vercel.app**

## Demo

https://github.com/user-attachments/assets/5350a7b5-e029-4fc1-b956-54fe6a6338d2

*A silent, one-minute walkthrough of CareCapsule's main features.*

---

## Project description

CareCapsule is a shared web app that helps families keep track of an aging parent's medications together. Caregivers see the whole day at a glance, with missed doses and low refills brought to the top, while parents follow a large, simple checklist on a tablet. Family members can also post quick check-ins and gentle nudges that appear on everyone's screen within seconds. We designed CareCapsule in Figma and built it with React, TypeScript, Vite, and Tailwind CSS, using Supabase for authentication, the Postgres database, access rules, and realtime updates, with Vercel handling hosting.

## Intended audience and impact

CareCapsule is for families who share the work of caring for an older parent. Usually one adult child ends up coordinating everything while siblings help from afar, and keeping everyone in sync means a constant stream of texts and calls asking whether Dad took his evening pills or picked up his refill. When messages slip through, doses get missed and prescriptions run out, and the person coordinating carries most of the worry.

We built CareCapsule to replace that phone tag with one calm, shared view of the day. Missed doses and low supplies rise to the top, and a refill countdown gives the family time to act before anything runs out. Before an appointment, a doctor-visit summary turns a month of history into a single page that makes the conversation easier.

Many of the people using CareCapsule will be older adults, so accessibility guided our design from the start. We used large text and buttons with strong contrast, and we gave the app the familiar look of notes on a fridge rather than a clinical feel. Parents don't need an account of their own, which lets them stay independent while their family gains peace of mind.

## Limitations

CareCapsule is still a student prototype that runs on invented demo data, and it isn't HIPAA compliant, so it shouldn't hold real health information yet. Reminders and nudges only appear inside the app, which means someone has to open CareCapsule to see them. Doses are also marked by hand, so the app records what family members report rather than verifying it, and supply counts are only as accurate as the last update. Schedules handle fixed daily times but not more complex plans such as tapering doses, and dose times follow each person's browser time zone, which could confuse families who live far apart. We also left out drug-interaction checks because reliable sources require paid medical databases. Most importantly, we tested with a demo family rather than with real caregivers and older adults.

## What we would do with more time

With more time, our first step would be testing CareCapsule with real caregivers and older adults and refining it based on what they tell us. We would then add reminders by text message and phone notification so that missed doses reach people even when the app is closed, along with medication name autocomplete to prevent typos. Before handling real health information, we would move to HIPAA-compliant hosting and complete a full security review.

---

# Project details

## Features

| Feature | What it does |
| --- | --- |
| **Family overview** | Today's doses for everyone, grouped into Morning, Afternoon, and Evening, with a progress row of capsules that fill in as doses are taken. |
| **Needs attention** | Missed doses and low supplies are flagged at the top, so the most important things are seen first. |
| **Large view** | A big-button checklist for the person taking the medication, designed for a tablet on the kitchen counter. One tap marks a dose as taken, with a 10-second undo. |
| **Check-ins and nudges** | Family members post short updates ("All good, see you at dinner!") and send gentle reminders instead of calling. |
| **Notifications** | One list of missed doses, low refills, new check-ins, join requests, and nudges. |
| **Medication inventory** | Every medication with its strength, dose, schedule, and label directions, plus a refill countdown ("About 5 days left"). |
| **Doctor-visit summary** | A printable PDF for appointments with current medications and the last 30 days of dose history, plus saved questions for the doctor. |
| **Family calendar** | Month, week, and day views of everyone's doses, plus one-click export to Google Calendar, Apple Calendar, or Outlook. |
| **Family management** | Private by invitation. Coordinators approve join requests, assign roles, and can add family members who won't use the app themselves. |
| **Live updates** | When one person marks a dose or posts a check-in, everyone else's screen updates within seconds. |

## How it works

1. **Bring your people.** Create a family, or request to join one with a private invitation code. The coordinator approves every request.
2. **Add the essentials.** Enter each medication's dose, schedule, and refill details. CareCapsule builds the daily schedule automatically.
3. **Stay in the loop.** Mark doses as taken, share check-ins, and let CareCapsule flag anything that needs attention.

## Built with

| Layer | Tools |
| --- | --- |
| Design | Figma |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query |
| Backend | Supabase with Postgres, authentication, Row Level Security, and realtime updates |
| Extras | jsPDF (doctor-visit PDFs), calendar export (.ics files and Google Calendar links) |
| Hosting | Vercel, deployed automatically from the `main` branch |
| Development | Claude Code, connected to Figma and Supabase, for turning designs into code and building the database |

### Data and privacy

The database has 11 tables covering families and their members, medications and dose schedules, dose logs, check-ins and nudges, health notes, care contacts, and invitations.

**Row Level Security** is turned on for every table, so a signed-in user can only see and change data for families where they are an approved member. Only coordinators can approve join requests, change roles, or remove members. Removed members are marked as removed rather than deleted, so a family's medication history is never lost by accident.

> CareCapsule is a student prototype. It uses invented demo data only, and is not a medical device or a substitute for advice from a doctor or pharmacist.

## Run it locally

You'll need [Node.js](https://nodejs.org) and a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/lian-le1/team-10-wic-project.git
cd team-10-wic-project
npm install
```

Create a file called `.env.local` in the project folder with your Supabase project's URL and publishable key.

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

Apply the database migrations in `supabase/migrations/` to your Supabase project in order, then start the app.

```bash
npm run dev
```

Open http://localhost:5173.

### Demo data

`supabase/seed/demo_family.sql` creates a complete demo family, "Morgan family (demo)", with Emma as coordinator, her brother Leo, and their parents David and Olivia, along with medications, 30 days of dose history, check-ins, and health notes, all dated relative to today. Create two users in Supabase first under Authentication → Users, then run the file in Supabase's SQL Editor. Running it again resets the demo family. See `CLAUDE.md` for details.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Check the code with oxlint |
| `npm run demo:video` | Record the demo video automatically with Playwright |

## Team

Team 10

- Lian Le
- Tenuun Oyunbat
- Tracy Li
- Nandita Arun
- Anaya Jain
