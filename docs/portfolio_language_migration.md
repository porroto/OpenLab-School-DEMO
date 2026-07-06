# OpenLab Portfolio — Language Migration

## Summary

Rename onboarding wallet concept from `Digital Wallet Setup` to `OpenLab Portfolio`. Reason: `OpenLab Portfolio` reads as school-friendly and communicates learning, reflection, verified achievements, project evidence, and student ownership without financial/crypto framing.

## Find / Replace applied

| Old Term | New Term |
|---|---|
| Digital Wallet Setup | OpenLab Portfolio |
| digital wallet | OpenLab Portfolio |
| student wallet | student portfolio / badge profile |
| wallet setup | portfolio setup |
| token account | verification key / portfolio record |
| Academic Wallet (student hero) | My OpenLab Portfolio |
| Badge Wallet (student section) | My OpenLab Portfolio |
| Transaction (badge detail) | Verification record |
| IPFS Metadata (badge detail) | Metadata record |

## Where wallet language remains

- Admin/technical views (school-leader dashboard, audit logs).
- Backend field names (`wallet_address`, `tx_hash`, `ipfs_cid`) preserved for the technical layer.

## Commit

```bash
git add metadata/openlab_portfolio_metadata.json docs/openlab_portfolio_badge.md \
        docs/openlab_portfolio_badge_instructions.md docs/portfolio_language_migration.md \
        backend/server.py frontend/src
git commit -m "Rename onboarding wallet badge to OpenLab Portfolio"
```
