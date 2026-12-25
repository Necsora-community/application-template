# application-template

[Copier](https://copier.readthedocs.io/) template that generates a [Necsora](https://necsora.com)
application: an `application.yaml` with `necsora-identity`, Postgres and a broker, plus the register of
installed modules, the synchronization of users with Clerk, a place for the application's own component, and a React frontend.

```bash
copier copy gh:necsora-community/application-template my-app
cd my-app
# Clerk values: preset them once (see below), or write them in deploy/.env and frontend/.env.local
make component   # generates the app's component from component-template
make validate
# then configure sign-in (see the app's README), or try without it: make up AUTH=none
make up
make frontend-install frontend-dev   # in another terminal
```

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

## Develop the template

```bash
./scripts/test-template.sh
```
