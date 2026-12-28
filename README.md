# Family fridge

A shared list of jobs around the house, so repairs and chores stop getting forgotten. Every job is a note on the fridge, held up by the fruit magnet of whoever is doing it. Notes turn yellow the longer they wait.

- Anyone in the family can add a job, with a place, a date, a photo and who should do it
- Jobs nobody has taken say "Needs someone", and anyone can tap "I'll do it"
- Each job is To do, Doing, Stuck or Done, with a history of who did what
- Weekly and monthly jobs come back by themselves
- Remind someone in the app, or on their phone if you turn on messages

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

### Phone messages (optional)

Run `npx web-push generate-vapid-keys`, then add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and a long random `CRON_SECRET` to the project's environment variables, and deploy again. Everyone can then turn on messages in the Family tab. iPhones only allow this after Add to Home Screen.

The Sunday round-up goes out at 13:00 UTC. Change the time in `vercel.json`.

## Good to know

There are no passwords. Anyone with the invite link can join the family or sign in as someone in it, so only share it with family.

If the link leaks, open **Family > Make a new invite link**. You can sign out every other phone at the same time. Removing a person also changes the link.

Once a family has started its fridge, nobody else can start one on the same site. Set `ALLOW_NEW_FRIDGES=1` to allow more.

## Development

```bash
npm test
npm run typecheck
```

`lib/` holds the rules and database code, `app/api/` the endpoints, `components/` and `app/(fridge)/` the screens.
