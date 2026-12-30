# Changelog

## 0.19.3

- necsora-core 0.11.0, which now holds the former necsora-deployer: `make deploy` takes it from there.
  component-template 0.10.3.

Existing applications: `copier update`, then `make up`.

## 0.19.2

- necsora-core 0.9.0, which now holds the former necsora-conventions: `make validate` takes the
  validator from it. necsora-deployer 0.2.0, component-template 0.10.1.

Existing applications: `copier update`, then `make up`.

## 0.19.1

- `necsora-identity` 0.17.0. Its image also serves its own frontend; the application keeps using its
  own, so nothing changes for users.

Existing applications: `copier update`, then `make up`.

## 0.19.0

- **Breaking:** `components/clerk-sync` is gone: `necsora-identity` 0.16.0 keeps Clerk aligned by
  itself.

Existing applications: `copier update`, then in `deploy/.env` rename `CLERK_SYNC_SECRET_KEY` to
`NECSORA_IDENTITY_CLERK_SECRET_KEY`, delete `components/clerk-sync/` if anything is left in it, and
`make up`. Do not keep both running: Clerk would be called twice. The database schema `clerk_sync`
is no longer used and is left in place.

## 0.18.0

- Row-Level Security on PostgreSQL in the module register and, with `component-template` 0.10.0,
  in the application's component: requests and event consumers only reach their tenant's rows.
- **Breaking:** the backend tests run on PostgreSQL only; `make test` starts it with Docker, or
  uses `TEST_DATABASE_URL`.
- A NUL character in the input of the module register is a 422 instead of a 500.

Existing applications: `copier update`, then `make up`. The database user needs `CREATEROLE`. The
component is updated on its own (`copier update` in `components/<name>/`): see the upgrade notes
of `component-template` 0.10.0.

## 0.17.1

- `necsora-identity` 0.15.2, `necsora-core` 0.8.1 and `component-template` 0.9.1: when the identity
  provider cannot be reached, requests get 503 instead of 500 or 401.

Existing applications: `copier update`, then `make up`.

## 0.17.0

- Spec Kit 1.4.7 is set up for Claude Code (`.specify/`, `.claude/skills/`), with a constitution in every generated application.
- The application's component is generated from `component-template` 0.9.0.

- `AGENTS.md` of generated applications lets agents publish a release once tests and CI pass, without asking.

## 0.16.2

- `necsora-identity` 0.15.1: its image contains `LICENSE` and `NOTICE`.

Existing applications: `copier update`, then `make up`.

## 0.16.1

- Generated applications are validated with `necsora-conventions` 0.6.0 and deployed with
  `necsora-deployer` 0.1.1.

Existing applications: `copier update`.

## 0.16.0

- **Breaking (database):** `necsora-identity` 0.15.0 (from 0.13.0). Every table has the primary key
  `id_<table>` from a sequence, `created_by` and `updated_by`, and the fields with a finite set of
  values reference domain tables. Its API does not change.

Existing applications: back up the database and stop the application, `copier update`, then
`make up`. The migrations of `necsora-identity` run at startup.

## 0.15.0

- **Breaking:** every table has the primary key `id_<table>` from a sequence, `created_by` and
  `updated_by`. New migrations in `module_register` (`0005`, `0006`) and `clerk-sync` (`0002`)
  rebuild the existing tables and keep their rows.
- The components use necsora-core 0.8.0.
- The application's component is generated from `component-template` 0.8.0.
- `AGENTS.md` of generated applications states the rules for database tables.

Existing applications: back up the database, `copier update`, then `make up`. The application's
own component is not updated by this: update it from `component-template` (`copier update` in
its folder). `necsora-identity` is a published component and is unchanged.

## 0.14.1

- Frontend: updated dependencies, `jsdom` 31 included.

## 0.14.0

- Generated applications include `AGENTS.md` and `CLAUDE.md`: instructions for agents, following the Necsora development standards.
- The application's component is generated from `component-template` 0.6.1.
- `necsora-identity` 0.13.0: menus by role and a default admin menu. Existing applications:
  `copier update`, then `make up`, then install `necsora-identity` again from the modules screen.
- New "Menu" screen: administrators create, move and delete menu items and choose the roles that see
  each one. Every new item comes with its role, `menu:<name>`.
- The groups screen shows the roles of each group, and gives or takes away any role of the tenant. The top bar shows to each user the items of their roles.
- New "Roles" screen: create and delete roles, give them to users and groups.

## 0.13.0

- The modules screen no longer shows the note on modules never installed or uninstalled.
- It lists `necsora-core`, the library of the components, with its version.

## 0.12.0

- Profiles have no end date on their screen: it is neither asked nor shown.

## 0.11.0

- The "Admin" menu is shown to administrators only: the `necsora-identity:admin` scope, or the
  `admin` group of `necsora-identity`.

## 0.10.0

- `deploy/.env` and `frontend/.env.local` are filled in with the Clerk values that you preset in
  `~/.config/copier/settings.yml` (README). Nothing is asked and nothing is saved in the answers file.
- `copier` asks for the email and the password of the first administrator; `make up` or
  `make admin` creates that user in Clerk with all the permissions. Existing applications: add
  `ADMIN_EMAIL` and `ADMIN_PASSWORD` to `deploy/.env`, then `make admin`.
- The app opens on an empty home page instead of the list of users. The name of the app, in the top
  bar, leads back to it.

## 0.9.0

- `make component` creates a virtual environment in each component (`components/<name>/.venv`) and
  installs its dependencies; `make venvs` does it again. `make test` uses them, so it no longer fails
  with `externally-managed-environment`.

## 0.8.0

- The template no longer asks for the Clerk publishable key, the OIDC issuer and the secret key.
  It creates `deploy/.env` and `frontend/.env.local` with those values empty: fill them in (README).
  Existing files are not rewritten.
- Updating an application from 0.7.1 or 0.7.2: the old version wants the secret key, and `--data`
  does not reach it. Add the line `clerk_secret_key: sk_test_placeholder` to `.copier-answers.yml`,
  commit, then run `copier update`: the line goes away and `deploy/.env` keeps your key.

## 0.7.2

- Fix: in 0.7.1 the question for the Clerk secret key failed with "Required" before you could type.
  With `--defaults`, `copier update` now needs `--data clerk_secret_key=...`.

## 0.7.1

- The Clerk secret key is shown while you type it. It is still not saved in `.copier-answers.yml`.

## 0.7.0

- The two Clerk keys are required to create an application, and the template asks for the OIDC
  issuer too (the default comes from the publishable key). `copier update` asks for
  the secret key again (it is not saved); `deploy/.env` is not rewritten.
- "My profile" changes the email and the password, with Clerk. `necsora-identity` keeps the email
  of the first sign-in, so the old address stays on the Clerk account.
- The main menu is "Admin", with users, agents, groups, profiles and modules in its submenu.
- Top bar: notifications (empty for now) and the profile photo, uploaded from "My profile" and kept
  by the component named after the application (`/modules/v1/me/avatar`). Existing applications:
  `copier update`, then rebuild (`make up`).
- New menu entry: profiles, with their assignments to users and groups and their roles.

## 0.6.0

- The template asks for the two Clerk keys (optional). From the publishable key it fills in
  `frontend/.env.local` and the issuer in `deploy/.env`; the secret key goes only to `deploy/.env`
  and is not kept in `.copier-answers.yml`. Neither file is committed or rewritten by an update.

## 0.5.0

- One list of users with Clerk: whoever signs in becomes a user of `necsora-identity` 0.11, and
  the new `clerk-sync` component creates in Clerk the users created there.
- New users join the group `users`.
- **The session claims changed**: `tid` is now the application name (one list for everyone), with
  `email`, `email_verified` and `name`. Update them in Clerk; data kept under the old `tid`s is no
  longer shown.

## 0.4.2

- **Authentication is on by default**: `make up` and `make deploy` need `OIDC_ISSUER_URL` and
  `OIDC_AUDIENCE` in `deploy/.env`. `AUTH=none` turns it off.
- The example "items" screen is gone: the app opens on the users. The component keeps its API.

## 0.4.1

- component-template is pinned to its release `v0.6.0` instead of a commit.

## 0.4.0

- `necsora-identity` 0.10: the fixed user roles are gone; new screen for groups and their members.
- New component, named after the application: the register of installed modules
  (`/v1/tenants/{tenantId}/modules`), with a screen to install and uninstall them.
- `make component` uses component-template 0.6.0, so the application's component can be installed.
- The default session scope includes `<app>:read`; update the claims in Clerk.
- Existing applications: `copier update`, then rebuild (`make up`) and install `necsora-identity`
  in each tenant. The upgrade of identity drops the stored user roles.

## 0.3.1

- Sign-in setup: the claims go in the Clerk session token; a JWT template is optional.

## 0.3.0

- `necsora-identity` 0.5, with screens for users, roles and agents.
- TypeScript types generated from the OpenAPI files (`make api-types`).
- One gateway in front of the components; `make up AUTH=oidc` and `make production`.

## 0.2.2

- The application name is shown in the top bar, the item field has a placeholder and the local
  user name is translated.

## 0.2.1

- Clerk sign-in moved from the unsupported `@clerk/clerk-react` to `@clerk/react`.

## 0.2.0

- React frontend: app shell, light and dark theme, Italian and English, optional Clerk sign-in.

## 0.1.0

- First version: backend application with `necsora-identity` and one local component.
