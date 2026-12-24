# application-template

[Copier](https://copier.readthedocs.io/) template that generates a [Necsora](https://necsora.com)
application: an `application.yaml` with `necsora-identity`, Postgres and a broker, plus the register of
installed modules, the synchronization of users with Clerk, a place for the application's own component, and a React frontend.

```bash
copier copy gh:necsora-community/application-template my-app
cd my-app
# write the Clerk values in deploy/.env and frontend/.env.local (see below)
make component   # generates the app's component from component-template
make validate
# then configure sign-in (see the app's README), or try without it: make up AUTH=none
make up
make frontend-install frontend-dev   # in another terminal
```

The template does not ask for the Clerk values. Write them in the generated application:

| File | Variable | Value |
|---|---|---|
| `deploy/.env` | `OIDC_ISSUER_URL` | Frontend API URL shown by Clerk, without a trailing slash |
| `deploy/.env` | `CLERK_SYNC_SECRET_KEY` | secret key (`sk_test_...` or `sk_live_...`) |
| `frontend/.env.local` | `VITE_CLERK_PUBLISHABLE_KEY` | publishable key (`pk_test_...` or `pk_live_...`) |

## Develop the template

```bash
./scripts/test-template.sh
```
