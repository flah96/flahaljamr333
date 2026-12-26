# Sudnoya Security Specification

## 1. Data Invariants
- Only verified Google/Email accounts with exact email `flahaljamry2@gmail.com` (`request.auth.token.email_verified == true && request.auth.token.email == 'flahaljamry2@gmail.com'`) OR verified phone authentication with exact number `+249967455555` (`request.auth.token.firebase.sign_in_provider == 'phone' && request.auth.token.phone_number == '+249967455555'`) can write, update, delete, or read draft content.
- Public visitors can ONLY read `settings/public`, `brands`, and documents in `phones`, `articles`, and `apps` where `status == 'published'`.
- Public visitors can ONLY read `phones/{phoneId}/priceHistory` when the parent phone document exists and has `status == 'published'`.
- `priceHistory` entries are immutable (no updates allowed).
- Every document ID matches `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
- Every `create` enforces exact required and allowed keys (`hasAll` + `hasOnly`). Every `update` invokes `isValid[Entity]`, enforces `affectedKeys().hasOnly(...)`, preserves immutable `createdAt`, and enforces `updatedAt == request.time`.
- All image/external URLs must be empty or start with `https://` and stay within length limits.
- All arrays are bounded (`usageTags <= 5`, `images <= 6`, `pros <= 10`, `cons <= 10`, `alternativePhoneIds <= 6`).

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/phones/test-1`.
2. Signed-in non-admin user (`other@gmail.com`, `email_verified: true`) creating a brand.
3. Email spoof attack (`flahaljamry2@gmail.com` with `email_verified: false`) updating `/settings/public`.
4. Public visitor reading a `draft` phone directly via `get /phones/draft-phone`.
5. Public visitor listing `/phones` without `where('status', '==', 'published')`.
6. Public visitor reading `/phones/draft-phone/priceHistory/h1`.
7. Shadow field injection: admin creating a phone with extra field `isAdmin: true`.
8. Value poisoning: admin updating phone `name` with a 5000-character string.
9. ID poisoning: admin creating `/brands/` with a 200-character or invalid-char ID.
10. Temporal forgery: admin creating an article with a past `createdAt` instead of `request.time`.
11. XSS URL injection: admin adding `javascript:alert(1)` in `images` or `logoUrl`.
12. Mutating immutable `priceHistory` entry via `update`.
