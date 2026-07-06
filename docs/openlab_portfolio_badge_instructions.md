# OpenLab Portfolio — Implementation Instructions (applied)

This document tracks how the OpenLab codebase implements the OpenLab Portfolio badge and the associated portfolio language migration.

## What was done in this repo

- Backend seed template renamed from **Digital Wallet Setup** to **OpenLab Portfolio** (`/app/backend/server.py`).
- Idempotent DB migration on startup: any existing `badge_templates` or `issued_badges` documents named "Digital Wallet Setup" are auto-renamed to `OpenLab Portfolio` with an updated icon (`FolderHeart`).
- Student UI copy updated:
  - Profile hero label `Academic Wallet` → `My OpenLab Portfolio`.
  - Badge wallet section `Badge Wallet` → `My OpenLab Portfolio`.
  - Empty state `Wallet is empty` → `Portfolio is empty`.
  - Wallet address chip replaced with `Verified Learning Record` chip.
  - Badge detail dialog `Transaction` → `Verification record`; `IPFS Metadata` → `Metadata record`.
- Landing page S.A.T. Protocol section: `Digital Wallet` card renamed to `OpenLab Portfolio`.
- Backend field `wallet_address` is retained and exposed only through Admin views under the `Connected wallet address` label semantics.

## MVP behavior

Award the OpenLab Portfolio badge when a student profile / portfolio record is created and their verification key is linked. Status labels: `Not Started`, `Portfolio Started`, `Portfolio Created`, `Verified`, `Needs Review`.

## Files touched

- `/app/backend/server.py`
- `/app/frontend/src/pages/Landing.jsx`
- `/app/frontend/src/components/StudentView.jsx`
- `/app/frontend/src/components/BadgeIcon.jsx`
- `/app/metadata/openlab_portfolio_metadata.json`
- `/app/docs/openlab_portfolio_badge.md`
- `/app/docs/portfolio_language_migration.md`
