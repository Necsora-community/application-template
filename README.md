# application-template

[Copier](https://copier.readthedocs.io/) template that generates a [Necsora](https://necsora.com)
application: an `application.yaml` with `necsora-identity`, Postgres and a broker, plus the register of
installed modules, the synchronization of users with Clerk, a place for the application's own component, and a React frontend.

## Create an application

```bash
copier copy gh:necsora-community/application-template my-app
cd my-app
git init
make component   # generates the app's component from component-template
make validate
make up          # or make up AUTH=none, to try it without sign-in on your machine only
make frontend-install frontend-dev   # in another terminal, then open http://localhost:5173
```

Before `make up`, preset [your Clerk values](#your-clerk-values) or write them in `deploy/.env` and
`frontend/.env.local`, and set up Clerk (below).

### Administrator

`copier` asks for the email and the password of the first administrator (leave the email empty to
skip). `make up` creates that user in Clerk with all the permissions of the application, then takes
email and password out of `deploy/.env`. A user who exists already only gets the permissions and
keeps their password.

For this to work, in the Clerk Dashboard:

- enable sign-in with password;
- set the session token claims of the app's README ("Sign-in and authentication"), `scope` included:
  the permissions travel there. If several applications share a Clerk instance, check the default
  value of `scope`: it names one application, and ordinary users of the others get no permissions.

### Your Clerk values

The template does not ask for the Clerk values. Write them once in `~/.config/copier/settings.yml`,
and every new application gets its `deploy/.env` and `frontend/.env.local` filled in:

```yaml
defaults:
  clerk_publishable_key: pk_test_...
  clerk_secret_key: sk_test_...
  # optional: the issuer is read from the publishable key, the audience is the application name
  # oidc_issuer_url: https://your-instance.clerk.accounts.dev
  # oidc_audience: the value of the "aud" claim, if it is the same for all your applications
```

The file holds a secret: keep it readable by you only (`chmod 600`) and out of any repository.
Without it the values are left empty, to be written in the two files by hand. Existing files are
never rewritten.

## The registry of people and companies

Answer yes to `anagrafica` (or pass `--data anagrafica=true`) to add
[necsora-anagrafica](https://github.com/Necsora-community/necsora-anagrafica): the menu gets
"Anagrafica", a screen to register people and companies with their addresses and contacts, and the
administrator gets its permissions.

## Update an existing application

```bash
cd my-app
git status      # commit your changes first
copier update
```

`deploy/.env` and `frontend/.env.local` are never rewritten. To make someone administrator, add
their email to `deploy/.env`, then run `make admin`, sign out and sign in again:

```bash
echo "ADMIN_EMAIL=you@example.com" >> deploy/.env   # ADMIN_PASSWORD too, if the user is new
make admin
```

An application created with 0.7.1 or 0.7.2 needs one step more before `copier update`: see 0.8.0 in
the [CHANGELOG](CHANGELOG.md).

## Develop the template

```bash
./scripts/test-template.sh
```
