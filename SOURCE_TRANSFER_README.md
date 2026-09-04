# CBD Property Marketplace source transfer

This archive contains the website source code, assets, database schema and migrations, and build configuration needed to reproduce the current layout and behavior.

It does not contain live marketplace records, profile passwords, private details, or uploaded photos. Download a separate Backup ZIP from the owner-only Backup & Restore screen for that data.

## Moving to another ChatGPT Business workspace

1. Create or open a Site in the destination workspace.
2. Copy this source into that Site project.
3. Replace the placeholder project ID in .openai/hosting.json with the destination Site project ID.
4. Configure the destination database, object storage, runtime access, and owner profile.
5. Build and deploy the source.
6. Restore the separate marketplace Backup ZIP and verify record counts, photos, privacy, and matching.

Never publish secrets in the source archive. Configure runtime credentials in the destination workspace instead.
