This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Saving signups (Google Sheet)

Signups from the newsletter form are saved as rows in a Google Sheet you own.
It's free and needs no database. Vercel's servers can't keep files, so the
emails can't be saved on the site itself.

One-time setup:

1. Create a new Google Sheet, then open **Extensions → Apps Script**.
2. Replace the editor's contents with [`scripts/google-sheet-signups.gs`](scripts/google-sheet-signups.gs) and save.
3. In **Project Settings → Script properties**, add `SIGNUP_SECRET` with a long random value.
4. Click **Deploy → New deployment**, choose **Web app**, set *Execute as* to **Me** and
   *Who has access* to **Anyone**, then deploy and allow the permissions Google asks for.
   Copy the web app URL (it ends in `/exec`).
5. In Vercel, under **Project → Settings → Environment Variables**, add:
   - `SIGNUP_SHEET_URL`: the web app URL
   - `SIGNUP_SHEET_SECRET`: the same value as `SIGNUP_SECRET`
6. Redeploy the site. Each new signup appears as a row with the time it arrived;
   repeat signups are ignored.

If you change the script later, use **Deploy → Manage deployments → Edit → New version**
so the URL stays the same.

Locally, without these variables, signups are only logged to the console. In production,
missing variables make the form show an error instead of a fake success.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
