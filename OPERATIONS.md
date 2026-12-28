# Quitech Operations

## Deploying database changes

The Docker API image runs `npm run migrate` before starting the server. Migrations are
tracked in `quitech_schema_migrations`, serialized with a PostgreSQL advisory lock, and
applied one at a time in transactions. If a migration fails, the container exits
instead of starting against a partially updated schema.

Add new schema changes as a new, sequentially named SQL file in `server/migrations`.
Do not edit a migration that has already been applied; the runner checks migration
checksums and will stop with an error if an applied file changes. The legacy migration
files are idempotent, so an existing database without the tracking table can be
registered safely on its first container startup.

For non-Docker deployments, run migrations before starting the API:

```powershell
npm --prefix server run migrate
```

Migrations do not create the PostgreSQL service/database itself; create that in Dokploy
first and provide its connection URL to the API. Take a database backup before
production migrations and confirm the API health endpoint after deployment.

## Deploying the API with Docker

The API image is built from the repository-root `Dockerfile`. In Dokploy, leave the
build path/context at the repository root and set the Dockerfile path to `Dockerfile`.
The image builds with Node.js 22, listens on container port `3001`, and includes the
migration and admin-creation scripts.

Set the API environment variables in Dokploy rather than copying a `.env` file into the
image. At minimum, configure `DATABASE_URL`, `NODE_ENV=production`, and
`CLIENT_ORIGIN`; keep PostgreSQL on its private network and use its internal hostname
and port `5432` in `DATABASE_URL`. Set `PGSSL=true` only if the database requires TLS.
For push notifications, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
`FIREBASE_PRIVATE_KEY` from the Firebase service account as separate Dokploy variables.
The private key can use PEM newlines or literal `\n` sequences. The legacy
`FIREBASE_SERVICE_ACCOUNT_JSON` variable remains supported as an alternative. Configure
any Google sign-in or email variables separately as needed; see `server/.env.example`.
The API stores sent push messages in a per-device inbox so the native app can replay
missed notifications after reconnecting. The app syncs when opened, resumed, or
reconnected, scheduling up to 100 notifications per Android batch (64 per iOS batch)
and continuing through larger backlogs. This requires the Android/iOS app to be rebuilt
with the Local Notifications plugin; normal API redeploys apply the inbox migration
automatically.
For browser push, add the Firebase web-app values and VAPID public key as
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
`VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and
`VITE_FIREBASE_VAPID_KEY` in the frontend build environment, then rebuild and deploy the
client over HTTPS. The messaging service worker is served from the app origin at
`/firebase-messaging-sw.js`; Firebase Hosting is not required. These `VITE_` values and
the VAPID public key are client-visible configuration, not Firebase Admin credentials.

After the database is available, deploy the API; its container applies pending
migrations before the server starts. Route the public API domain to container port
`3001` and use `/health` as the health-check path. Never include production secrets in
the Docker build context or image.

## Learning content

The study library is available from **Learn**. Studying is optional: quizzes remain accessible
directly, and lesson completion never gates quiz access. Learners can browse and filter lessons by
course and subject; signed-in learners can save lesson progress.

Migration `020_learning_platform.sql` adds lesson drafts, published lesson snapshots, and learner
progress. Apply it before deploying the API code that serves `/learning` and `/admin/learning`.
Every built-in quiz section across Foundations, Secondary, College & University, Professional, and
Popular Topics has a linked study guide. Guides use the section description and worked examples from
its question bank, alongside relevant external references. Guides without a review date are marked
**Expert review pending**; they provide coverage of the existing quiz catalogue, not a claim of
complete syllabus coverage.

Admins can open **Admin → Learning content** to create or edit lessons. Core Foundations has
substantial authored material; Secondary, College & University, Professional, and Popular Topics
now have expanded lessons using distinct examples and explanations from each topic's question bank.
Those lessons include worked examples, guided practice, cumulative application, and a study sequence.
Study-time estimates include the planned reading and learning activities; they must not be increased
without adding the corresponding material. Save drafts first, confirm course and
optional quiz-section links, provide learning objectives and HTTPS references, and set the date the
sources were actually reviewed before publishing. Draft edits do not replace live content until
published. Have subject experts review content against the applicable syllabus before treating it
as exam preparation.

## Resend email provider

To add Resend while retaining SMTP as a fallback choice:

1. Verify `quitech.online` (or the domain used for your sender) in Resend and publish the DNS records Resend provides, including DKIM and SPF records.
2. Add `RESEND_API_KEY` and `RESEND_FROM` to the API service's Coolify environment. Use a verified sender, for example `Quitech <notifications@quitech.online>`. Keep `SUPPORT_EMAIL` set for reply-to.
3. Deploy the API and apply pending database migrations with `npm --prefix server run migrate`.
4. Open Admin → Email and push health, run checks, select Resend as the active email provider, and save. The admin checks the Resend API key and verifies the sender domain before allowing the switch.
5. Send an admin test email and confirm delivery before relying on the provider. Switching providers changes future deliveries; queued emails are sent using the provider active when each job is processed.

## Web release

```powershell
npm --prefix client run build
```

Set `SERVER_API_URL` for the web proxy and keep `DATABASE_URL` server-only.

## Android release

```powershell
npm --prefix client run android:apk
npm --prefix client run android:aab
```

Update `versionCode` and `versionName` in `client/android/app/build.gradle` before publishing. Release builds require the configured signing properties in `client/android/keystore.properties`.

## Backup and restore

Back up PostgreSQL before migrations and on a scheduled basis. A release is not complete until a recent backup can be restored into a temporary database and the API health, login, quiz submission, certificate verification, feedback, and admin endpoints have been smoke-tested.

## Recommended release checks

- Run `npm --prefix server run build`.
- Run `npm --prefix client run build`.
- Run the authentication regression tests from the client package.
- Apply pending migrations.
- Verify signed-out quiz submission and feedback.
- Verify signed-in profile editing, progress sync, export, sign-out, and deletion.
- Verify admin feedback status changes and leaderboard moderation.
- Install the generated APK on a test device before uploading the AAB.
- After migration `017_push_notifications_default_on`, confirm new accounts start with helpful notifications enabled, test the Android/iOS permission prompt, and verify the account setting turns notifications off.
- After migration `018_live_user_presence`, verify authenticated sessions heartbeat every 30 seconds and the admin user list and active-user count refresh every 15 seconds. A session is online only while its last heartbeat is within 90 seconds; otherwise, show it offline with its last-seen time.
