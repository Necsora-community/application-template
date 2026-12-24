# Changelog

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
