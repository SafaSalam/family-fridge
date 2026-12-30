# Family fridge

[![Live demo](https://img.shields.io/badge/Live%20demo-2EA44F)](https://family-fridge-eight.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

A shared list of jobs around the house, so repairs and chores stop getting forgotten. Every job is a note on the fridge, held up by the magnet of whoever is doing it. Notes turn yellow the longer they wait.

<p>
  <img src="docs/screenshots/fridge.jpg" width="240" alt="Jobs held on the fridge by fruit magnets">
  <img src="docs/screenshots/add-a-job.jpg" width="240" alt="Adding a job">
</p>

<sub>Sample jobs.</sub>

- Anyone in the family can add a job, with a place, a date, a photo and who should do it
- Jobs nobody has taken say "Needs someone", and anyone can tap "I'll do it"
- Each job is To do, Doing, Stuck or Done, with a history of who did what
- Weekly and monthly jobs come back by themselves
- Only the person who added a job can throw it away
- Pick a magnet from fruit, animals, treats, space or garden, add an emote, and change both whenever you like
- Give each note a colour and a pattern
- A leaderboard shows who finished the most, and who has the most to do
- Reminders and a daily list of open jobs show in the phone's notifications, even when the app is closed

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. The data is kept in `.data/`, with nothing else to install.

## Put it online

The family needs one address to share, so host it. With Vercel:

1. Import this repository as a new Vercel project.
2. In the project's Storage tab, add a Postgres database such as Neon. This sets `DATABASE_URL`. The tables are created on first use.
3. Deploy, open the address, start your fridge, and use **Family > Invite someone** to send everyone the link.
4. On each phone, use the browser's **Add to Home Screen**.

### Notifications

Nothing to set up. The fridge asks each person to turn them on, and sends a test message to show it works. The switch is also under **Family > Notifications on this phone**. iPhones only allow this after Add to Home Screen, on iOS 16.4 or later.

The daily reminder goes out between 10 and 11am Pakistan time (05:00 to 06:00 UTC). Change the hour in `vercel.json`, which is in UTC. Vercel's free plan allows one run a day, at some point within that hour.

## Good to know

There are no passwords. Anyone with the invite link can join the family or sign in as someone in it, so only share it with family.

If the link leaks, open **Family > Make a new invite link**. You can sign out every other phone at the same time. Removing a person also changes the link.

Once a family has started its fridge, nobody else can start one on the same site. Set `ALLOW_NEW_FRIDGES=1` to allow more.

## Pictures

Magnets and emotes are used under the MIT License. See [the credits](public/magnets/CREDITS.md).

## Development

```bash
npm test
npm run typecheck
```

`lib/` holds the rules and database code, `app/api/` the endpoints, `components/` and `app/(fridge)/` the screens.
