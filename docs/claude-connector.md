# Claude connector (read-only listings)

`/api/mcp` is a read-only MCP server so Claude Code can search and read
marketplace listings. It cannot add, edit or delete anything.

## What it can see

The connector acts as **one profile** (set by `MCP_PROFILE_NAME`) with the
following read-only visibility rules. Website editor/admin permissions do not
broaden the connector's access:

- all unlocked listings, plus that profile's own locked listings;
- owner contact, commission and internal notes only where the uploader shared
  them, or where the connector's profile is the uploader;
- never `privateNotes`, and no photo or video links (those need a website sign-in).

The privacy rules live in `lib/listing-view.ts` and are shared with the
website's own listings API, so the two can't drift apart.

## Tools

- `search_listings`: free-text `query` plus filters (`location`, `projectName`,
  `transaction`, `category`, `type`, `status`, `minPrice`/`maxPrice`,
  `minArea`/`maxArea`, `addedSince` as YYYY-MM-DD, `includeSamples`,
  `limit` up to 50, `offset`). Newest first.
- `get_listing`: full details for one listing `id`.

## Switching it on

Website-only access is separately configured using `LISTING_EDITOR_PROFILE_IDS`
(comma-separated existing profile IDs) and `ADMIN_PROFILE_IDS` (additional admin
profile IDs). `LISTING_UPLOADER_LABELS` maps profile IDs to public uploader labels
as a JSON object. These runtime settings do not change record ownership or the
connector's read-only tools. Other uploaders' private fields, listing deletion,
and privacy controls retain their owner checks. Admin backup/restore retains its
existing passphrase checks.

It stays off (HTTP 503) until both runtime secrets are set in the Sites project.
They must not be put in the source:

| Secret | Value |
|---|---|
| `MCP_ACCESS_TOKEN` | A random token of at least 32 characters, e.g. from `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `MCP_PROFILE_NAME` | Name of an existing profile, e.g. a dedicated "Claude" profile. Its view decides what Claude sees. |

Then connect Claude Code, typing the token yourself:

```bash
claude mcp add --transport http cbd-marketplace https://<site-address>/api/mcp --header "Authorization: Bearer <token>"
```

To revoke access, change or delete `MCP_ACCESS_TOKEN`.

## Local testing

Put both values in an ignored `.env` file in the project root and run
`npx vite`. The Cloudflare plugin loads them as secrets
("Using secrets defined in .env"). The connector is then at
`http://localhost:5173/api/mcp`.

## Note on hosting access

If the Sites project puts a workspace sign-in in front of the whole site,
requests from Claude Code won't reach `/api/mcp`. In that case, `/api/mcp`
needs to be allowed through the hosting access policy. It has its own token
check.
