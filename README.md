# application-template

[Copier](https://copier.readthedocs.io/) template that generates a [Necsora](https://necsora.com)
application: an `application.yaml` with `necsora-identity`, Postgres and a broker, plus the register of
installed modules, the synchronization of users with Clerk, a place for the application's own component, and a React frontend.

```bash
copier copy gh:necsora-community/application-template my-app
cd my-app
# the template requires the two Clerk keys and the OIDC issuer, and writes the local settings files
make component   # generates the app's component from component-template
make validate
# then configure sign-in (see the app's README), or try without it: make up AUTH=none
make up
make frontend-install frontend-dev   # in another terminal
```

## Develop the template

```bash
./scripts/test-template.sh
```
