# Setting up GitHub and Supabase: step by step

This guide takes the site from "files on your computer" to "live website with a real database". Follow the parts in order. Allow about 90 minutes the first time.

**What each service does**

| Service | Job | Cost to start |
|---|---|---|
| GitHub | Stores the website files and publishes them as a website (GitHub Pages). | Free |
| Supabase | The database, staff and guest sign-in, and live updates for the dashboards. | Free plan to test; a paid plan is advised for the real hotel (see Part F) |

The site works in two modes. With `enabled: false` in `assets/js/cloud-config.js` it is the self-contained demo (data stays in each visitor's browser). With `enabled: true` it reads and writes the Supabase database. You can publish on GitHub first, show the manager the demo, and switch to Supabase later without changing anything else.

---

## Part A. Before you start

1. An email address for the hotel's technical accounts (not a personal one), so access survives staff changes.
2. A GitHub account: https://github.com/signup
3. A Supabase account: https://supabase.com (sign in with GitHub is the simplest).
4. The zip file from Claude, unzipped into a folder called `andover-hotel-website`.

---

## Part B. GitHub

### B1. Create the repository
1. Sign in to GitHub. Click **+** (top right) > **New repository**.
2. Repository name: `andover-hotel-website`.
3. Choose **Private** while you are testing. (GitHub Pages from a private repository needs a paid GitHub plan; if you see that message, choose **Public** for now. The repository holds no secrets, see the warning in Part D.)
4. Leave "Add a README" **unticked**. Click **Create repository**.

### B2. Upload the files
Pick one way.

**Way 1: GitHub Desktop (easiest, no commands).**
1. Install GitHub Desktop: https://desktop.github.com and sign in.
2. **File > Add local repository** and choose the `andover-hotel-website` folder. If it says "not a git repository", click **create a repository**, then **Create repository**.
3. Click **Commit to main** (write the message "First version").
4. Click **Publish repository**, untick "Keep this code private" only if you chose Public in B1.

**Way 2: the command line.** In the folder:
```bash
git init
git add .
git commit -m "First version"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/andover-hotel-website.git
git push -u origin main
```

**Way 3: the web page.** On the empty repository page click **uploading an existing file**, drag in the *contents* of the folder (include the hidden `.github` folder; if your computer hides it, use Way 1 or 2), and click **Commit changes**.

### B3. Publish the website
1. In the repository open **Settings > Pages**.
2. Under **Build and deployment > Source** choose **GitHub Actions**.
3. Open the **Actions** tab. A run called "Publish website" starts by itself (if not, click it, then **Run workflow**). Wait for the green tick (about a minute).
4. Your site is at `https://YOUR-NAME.github.io/andover-hotel-website/`. Open it and click through. This is the demo version. Staff dashboard demo logins are in the README.

### B4. Use the hotel's own web address (when you are ready)
1. **Settings > Pages > Custom domain**: type `www.andoverhotel-ng.com` and save.
2. At the domain registrar add a DNS record: type **CNAME**, name **www**, value `YOUR-NAME.github.io`. GitHub shows the exact values. Allow up to a day.
3. Tick **Enforce HTTPS** once it becomes available.
4. The pages currently carry `https://www.andoverhotel-ng.com` in their search-engine tags, `sitemap.xml` and `robots.txt`. If the final domain is different, ask Claude to change it everywhere in one go.

### B5. Everyday changes
Edit a file, commit, push. The site republishes by itself in about a minute. Only people you invite under **Settings > Collaborators** can change it.

---

## Part C. Supabase

### C1. Create the project
1. At https://supabase.com/dashboard click **New project**. Create an organisation if asked (name it "The Andover Hotel").
2. Name: `andover-hotel`.
3. **Database password**: click Generate, then **save it in the hotel's password manager**. You will rarely need it, but it cannot be recovered, only reset.
4. **Region**: choose the one closest to Enugu that is on the list (for example Cape Town or London if offered). Speed for guests depends on this and it cannot be changed later.
5. Click **Create new project** and wait about two minutes.

### C2. Create the tables and access rules
1. Left menu: **SQL Editor** > **New query**.
2. Open `supabase/migrations/001_schema.sql` from the folder in any text editor, copy everything, paste it into the editor, and click **Run**. It should finish with "Success. No rows returned".
3. Click **New query** again. Open `supabase/seed.sql`, copy everything, paste, **Run**. This loads the starter rooms, menu, packages and spa price list (all still placeholders to be edited in the dashboard).
4. Check: left menu **Table Editor**. You should see `profiles`, `records` and `kv`. In `records` you will see rows for menu, rooms and so on.

What those files do: `001_schema.sql` builds the tables and the security rules. The rules are what keep one guest from seeing another guest's orders, keep staff to their own sections, let only the manager change money settings, and stop anyone from marking something as paid from a browser. Do not skip it and do not switch off "Row Level Security" on any table.

### C3. Sign-in settings
Go to **Authentication** in the left menu.

1. **Sign In / Providers**
   - **Allow anonymous sign-ins: ON.** Guests who have no account still place orders and requests; this gives each visitor a private identity so they can see only their own.
   - **Email** provider: ON.
   - **Confirm email**: ON for the live hotel (guests verify their address). While testing you may turn it OFF so sign-up works without email.
2. **URL Configuration**
   - **Site URL**: your site address from B3 or B4.
   - **Redirect URLs**: add the same address with `/**` on the end.
3. **Emails / SMTP Settings**: Supabase's built-in sender is only for testing and is heavily limited. Before launch, set up a real sender (for example a transactional email service) so confirmation and password-reset emails reach guests.

### C4. Create the staff accounts
1. **Authentication > Users > Add user > Create new user**. Enter the email and a strong password and tick **Auto Confirm User**. Do this for the manager first, then each staff member.
2. Open the SQL Editor and run the steps in `supabase/staff.sql` with the real emails. STEP 1 makes the manager; STEP 2 gives reception, restaurant, spa, gym and events their roles.
3. Staff sign in at `/admin/index.html` on the website using their email and password. A staff account only sees its own sections.
4. To remove access later: run the "take access away" line in `staff.sql`, and disable the user under Authentication > Users.

Use a separate, personal email and password for each person. Never share one login.

### C5. Connect the website to Supabase
1. **Project Settings** (gear, bottom left) > **API Keys** (older dashboards: **API**).
2. Copy the **Project URL** (looks like `https://abcdxyz.supabase.co`).
3. Copy the **anon / public** key (a long text starting `eyJ...`, or labelled "publishable"). **Use only this one.**
4. Put them on the site in **either** of these ways:
   - **Way 1 (simple):** edit `assets/js/cloud-config.js`: set `enabled: true`, paste the URL and the key. Commit and push.
   - **Way 2 (no key in the files):** in GitHub open **Settings > Secrets and variables > Actions > Variables > New repository variable** and add `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Then go to **Actions > Publish website > Run workflow**. The workflow writes the connection for you.

### C6. Test it
Open the published site in a normal window and another in a private window.

1. Restaurant page: the menu appears (it now comes from the database).
2. Place an order in the private window. In the normal window sign in at `/admin/index.html` as the restaurant or manager account. The order appears within a second or two. Change its status; the private window's order tracker updates.
3. Send a room reservation request. It appears for reception and the manager.
4. Create a guest account on the site, sign out, sign in again.
5. As the manager, edit a menu price in the dashboard, then reload the public site: the new price shows.
6. In the private window try `/admin/index.html` with a guest account: it must refuse with "does not have staff access".

---

## Part D. Rules that keep the system safe

- **Only the `anon` key and the project URL ever go on the website.** The **service_role** key and the **database password** must never be in GitHub, in the website files, in a chat, or in an email. If one leaks, reset it at once: Project Settings > API (rotate) or Database (reset password).
- Keep **Row Level Security ON** for every table in the Table Editor.
- Give staff roles only to people who need them. Review the list in `staff.sql` each month.
- Staff should turn on two-step sign-in for their email accounts. Supabase also supports an authenticator-app step for the manager; ask Claude to add it before launch.

---

## Part E. What works now and what does not yet

**Works and was tested** (in a local database and with a stand-in for Supabase; see "Honest status" below)
- Public site reads the menu, rooms, packages and spa list from the database.
- Guests (signed in or not) can send reservation requests, orders, chat messages and feedback; they see only their own.
- Staff dashboards update live and each role sees only its own sections.
- The manager alone can change payment settings, fees and alert times; other staff can still edit their own page text.
- Staff and guest accounts use real sign-in with hashed passwords handled by Supabase.

**Not done yet (planned, in this order)**
1. **Online payment.** The payment company's name is still to come. Until then the "pay online" step is switched off in live mode (guests send a request and the team confirms payment), because a payment must be confirmed by the payment company's server, never by a browser. When the agent is chosen, the next piece is a small Supabase "Edge Function" that creates the payment with the secret key, checks the company's signed confirmation, and then marks it paid.
2. **Email notifications and phone push alerts** for new requests (dashboard pop-ups and sound work while a dashboard is open).
3. **Photos stored as files.** Small photos are still kept inside the records. Supabase Storage (for bigger galleries and member photos) is the next step.
4. **Sign-in hardening before launch:** authenticator-app step for the manager, a bot check on sign-up, and a rate limit review.
5. **Policy pages and a penetration test** (see `SECURITY.md`).

**Honest status.** The database file was run and tested on a real PostgreSQL server with more than 25 checks of who can see and change what (for example: a guest cannot read another guest's order, cannot mark an order paid, cannot make themselves staff; the restaurant role cannot read gym members). The website code was tested against a stand-in for Supabase's browser library. It has **not** been run against your live Supabase project, so expect to spend a little time in Part C6 fixing small differences, and tell Claude exactly what you see (a screenshot of the browser console, F12, helps).

---

## Part F. Before real guests and real money

1. **Paid Supabase plan.** Free projects can be paused when unused and have limited backups. A hotel needs a plan with daily backups. Check the current terms on supabase.com/pricing.
2. **Backups**: confirm daily backups are on (Project Settings > Database > Backups) and practise restoring one.
3. **Real email sender** (C3, step 3).
4. **Data protection**: privacy notice, consent wording, and how long records are kept (Nigeria Data Protection Act 2023). Ask a Nigerian lawyer or data protection officer to confirm the details.
5. **Payment agent's checklist**: send them `SECURITY.md` and this guide. Ask Claude for the one-page security readiness document.
6. **Test every role** once more with the real staff accounts, on phones as well as computers.

---

## Problems and fixes

| What you see | Likely cause | Fix |
|---|---|---|
| Site shows demo data, not the database | `enabled` still `false`, or the GitHub variables are missing | Redo C5, then re-run the publish workflow |
| Browser console says "Anonymous sign-in is off" | Setting not switched on | C3 step 1 |
| Orders or requests silently do not save | Anonymous sign-ins off, or the SQL in C2 did not finish | Run `001_schema.sql` again (safe to repeat) and check C3 |
| Staff sign-in says "does not have staff access" | Role not set | Run the matching line in `staff.sql`, check the email spelling |
| Guest sign-up says to confirm email | "Confirm email" is on | Open the link in the email, or turn it off while testing |
| Pages show old content after an update | Browser keeps an old copy | Hard refresh (Ctrl+Shift+R), or clear site data |
| Dashboard shows nothing live | Realtime not on for the tables | Re-run the end of `001_schema.sql`, or Database > Publications, tick `records` and `kv` |

Re-running `001_schema.sql` is safe. Re-running `seed.sql` is safe (it will not overwrite changes made in the dashboard).
