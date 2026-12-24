# application-template

[Copier](https://copier.readthedocs.io/) template that generates a [Necsora](https://necsora.com)
application: an `application.yaml` with `necsora-identity`, Postgres and a broker, plus a place for
the application's own component. Backend only.

```bash
copier copy gh:necsora-community/application-template my-app
cd my-app
make component   # generates the app's component from component-template
make validate
make up
```

## Develop the template

```bash
./scripts/test-template.sh
```
