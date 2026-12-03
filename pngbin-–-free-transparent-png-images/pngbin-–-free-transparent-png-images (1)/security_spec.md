# Security Specification & Hardened Rules Plan

## 1. Data Invariants
1. **Admin Authority**: Only verified Super Admins (`islamicpngworld@gmail.com` with `email_verified == true` or active `super_admin` in `/admins/{uid}`) can manage admin roles, site settings, ad codes, and delete activity logs.
2. **Editor Scope**: Active Editors in `/admins/{uid}` can create, update, publish, and feature PNG images and categories, and read contact messages, but cannot alter admin roles or site settings.
3. **Public Catalog Isolation**: Visitors can read categories, public site settings, and `published` images and CDR/vector files only. `draft` and future `scheduled` items are hidden from non-admin queries.
4. **Download Counter Integrity**: Public visitors can increment `images/{id}.downloads` or `vectors/{id}.downloads` by strictly `+1` only when creating a matching `/downloads/{downloadId}` event atomically (or via validated +1 counter update without modifying any other field).
5. **PII Isolation**: `/admins` (contains admin emails) and `/contactMessages` (contains visitor emails) are never readable by public visitors or non-admin users.
6. **Upload Integrity**: Every image must specify valid `imagePath`, `thumbnailPath`, positive numeric `width`/`height`/`fileSize`, bounded `tags` array (`<= 20` strings), and server timestamps (`request.time`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Image Upload**: Anonymous user attempts `create` on `/images/img_1` -> `PERMISSION_DENIED`.
2. **Self-Assigned Super Admin**: Signed-in non-admin creates `/admins/{uid}` with `role: 'super_admin'` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed-in user with `email: 'islamicpngworld@gmail.com'` and `email_verified: false` attempts write on `/categories/islamic` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Update)**: Admin creates image with extra `isVerifiedBySystem: true` key -> `PERMISSION_DENIED`.
5. **Malicious ID Poisoning**: Admin creates `/images/../../etc/passwd` or 500-char ID -> `PERMISSION_DENIED`.
6. **Download Counter Hijack**: Visitor updates `/images/img_1` setting `downloads: 999999` or modifying `title` -> `PERMISSION_DENIED`.
7. **Draft Leak via List Query**: Public visitor executes `list` on `/images` without `status == 'published'` filter -> `PERMISSION_DENIED`.
8. **PII Scraping**: Public visitor reads `/admins` or `/contactMessages` -> `PERMISSION_DENIED`.
9. **Oversized Tag Array / Type Poisoning**: Admin writes `tags` with 50 items or `tags[0] = 123` -> `PERMISSION_DENIED`.
10. **Immutable Timestamp Tampering**: Admin updates `/images/img_1` altering `createdAt` -> `PERMISSION_DENIED`.
11. **Editor Privilege Escalation**: Editor attempts to update `/siteSettings/adsense_header` or `/admins/other_uid` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creation payload supplies fake past `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
