# HIA Google Sign-In setup

HIA uses Google Identity Services (GIS) to return a signed OpenID Connect ID
token to the login page. The HIA server verifies that token and links its stable
Google `sub` value to an existing HIA account. It does not create HIA accounts,
change roles, or use a Google token as an HIA session.

The login flow uses only the authentication identity claims `openid`, `email`,
and `profile`. It does not request Google API access scopes. The GIS popup
JavaScript callback is used, so an OAuth redirect URI is not required.

## Create or select a Google Cloud project

1. Open the Google Cloud Console and create a project for HIA, or select the
   existing project that owns HIA's OAuth configuration.
2. Open **Google Auth Platform → Branding** and configure the application name,
   HIA logo, support email, homepage, privacy policy, and any required authorized
   domains.
3. Configure the OAuth audience and publishing status appropriate for HIA.
   While the app is in testing mode, add the HIA administrator and member test
   accounts as test users.
4. Open **Google Auth Platform → Clients** and create an OAuth client with
   application type **Web application**.
5. Add the exact origins where the login page will run to **Authorized
   JavaScript origins**. For local development, add:
   - `http://localhost`
   - `http://localhost:3000`
   - If used, `http://127.0.0.1:3000`
6. Copy the Web client ID into the deployment environment as described below.
   Do not create or configure a client secret for this ID-token flow.

For the selected GIS popup callback flow, configure authorized JavaScript
origins; no redirect URI is used. If the implementation is deliberately changed
to GIS redirect mode later, the exact HTTPS callback URL must also be registered
as an authorized redirect URI and the server-side flow must be reviewed again.

## Configure the application

Set `GOOGLE_CLIENT_ID` in the local `.env` file using the Web application client
ID from Google Cloud Console. The value is a public client identifier, not a
client secret. Do not add a `GOOGLE_CLIENT_SECRET`.

In Vercel, add `GOOGLE_CLIENT_ID` separately to the intended Development,
Preview, and Production environments. Use the client ID whose Google Cloud
authorized JavaScript origins match that environment. Production OAuth origins
and branding must be configured by the HIA project owner; this guide does not
change production settings.

If `GOOGLE_CLIENT_ID` is unset, the Google Sign-In API returns a configuration
error and the existing HIA password login remains available.

## Test safely

1. Keep the existing password login available during rollout.
2. Add only designated HIA administrator and approved member test accounts to
   Google's test-user list while consent is in testing mode.
3. Test on an origin registered in Google Cloud. Confirm the Google email is
   verified and matches the existing HIA account email.
4. Verify the admin, approved-member, and applicant redirect behavior and test
   unknown, unverified, rejected, and inactive accounts.
5. Confirm that logout clears the HIA session. HIA logout does not sign the
   browser out of Google; the GIS button requires a deliberate user action and
   automatic account selection is disabled.

The first successful Google login links the verified Google subject to the
matching existing HIA user. If the email matches multiple HIA accounts, the
Google subject is already linked elsewhere, or the account has a different
Google subject, login is rejected for administrator review.

## Database requirement

The additive migration
`20261205193000_add_google_subject_to_user` adds a nullable unique Google
subject column. It has not been applied. Apply it only through the project's
approved database change process before enabling Google login in a database
environment. Existing user rows are not changed by the migration.
