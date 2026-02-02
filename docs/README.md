# 📚 Documentation Structure

## Overview

This folder contains all project documentation organized by category.

## Structure

```
docs/
├── ARCHITECTURE.md           # System architecture & design
├── PROJECT_OVERVIEW.md       # Project documentation & overview
│
├── features/                 # Feature-specific documentation
│   ├── minio/               # MinIO/S3 storage
│   ├── reviews/             # Review photos feature
│   ├── redis/               # Redis caching
│   └── checkout/            # Checkout UX
│
├── history/                  # Migration & legacy docs
│   ├── BACKEND_ONLY_MIGRATION.md
│   ├── CART_API_COMPLETE.md
│   ├── FRONTEND_BACKEND_INTEGRATION.md
│   ├── SHOPIFY_REMOVAL_COMPLETE.md
│   ├── DATABASE_MIGRATION.md
│   ├── REDUX_MIGRATION.md
│   ├── HYDRATION_FIX.md
│   ├── NESTJS_MIGRATION.md
│   └── SHOPIFY_ANALYSIS.md
│
└── archive/                  # Archived summaries
    ├── IMPLEMENTATION_COMPLETE.md
    ├── IMPLEMENTATION_SUMMARY.md
    ├── NEW_FEATURES_SUMMARY.md
    ├── FRONTEND_IMPLEMENTATION_COMPLETE.md
    ├── FRONTEND_INTEGRATION.md
    ├── ADMIN_IMPLEMENTATION_COMPLETE.md
    └── INTEGRATION_COMPLETE.md
```

## Quick Links

### Core Documentation
- [Architecture](ARCHITECTURE.md) - System design
- [Project Overview](PROJECT_OVERVIEW.md) - Project info

### Features
- [MinIO Storage](features/minio/SUMMARY.md) - S3-compatible storage
- [Review Photos](features/reviews/QUICKSTART.md) - Photo reviews
- [Redis Integration](features/redis/INTEGRATION.md) - Caching layer
- [Checkout UX](features/checkout/UX_IMPROVEMENTS.md) - Checkout improvements

### Migration History
- [Shopify Removal](history/SHOPIFY_REMOVAL_COMPLETE.md)
- [Backend Migration](history/BACKEND_ONLY_MIGRATION.md)
- [Database Migration](history/DATABASE_MIGRATION.md)

### Root-Level Docs
- `../README.md` - Project overview
- `../GIT_SETUP.md` - Git workflow
- `../SECURITY_AUDIT.md` - Security checklist
- `../DEPLOYMENT_MODES.md` - Development vs Production
- `../PRODUCTION_DEPLOYMENT.md` - Production deployment

### Module-Specific
- `../backend/README.md` - Backend documentation
- `../frontend/README.md` - Frontend documentation
- `../admin/README.md` - Admin panel documentation

## Guidelines

### When to Add New Docs

**Features Folder** - For new features:
- Create subfolder: `features/<feature-name>/`
- Include: QUICKSTART.md, API.md, IMPLEMENTATION.md

**History Folder** - For completed migrations:
- Document the migration process
- Include before/after comparisons
- Tag with completion date

**Archive Folder** - For outdated summaries:
- Implementation completion docs
- Temporary analysis documents

### Documentation Standards

1. **Use Markdown** - All docs in `.md` format
2. **Clear Titles** - Descriptive H1 headers
3. **Table of Contents** - For docs > 50 lines
4. **Code Examples** - Include practical examples
5. **Update Date** - Include last updated date

### Cleanup Policy

- Archive implementation summaries after 3 months
- Remove outdated migration docs after 1 year
- Keep feature docs up-to-date with code changes
- Delete one-time analysis docs after actions completed

---

**Last Updated:** January 27, 2026
