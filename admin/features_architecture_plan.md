# LUMIweb Admin Feature-Based Architecture Plan

This document outlines the architectural plan for transitioning the LUMIweb Admin codebase from a flat directory structure (separate `pages`, `components`, and `hooks` folders) into a domain-driven **Feature-Based Architecture**.

---

## 🏗️ Proposed Feature Directory Structure

Instead of placing all page components inside `src/pages` and common elements inside `src/components`, we partition the application into **independent domain-level modules (features)** inside `src/features/`.

Each feature folder is self-contained and exposes a clean public API through an `index.ts` file.

```
src/
├── features/
│   └── [feature-name]/             # e.g., products, users, orders
│       ├── api/                    # (Optional) Feature-specific API requests/schemas
│       ├── components/             # Feature-specific reusable components
│       ├── hooks/                  # Feature-specific custom React / TanStack Query hooks
│       ├── pages/                  # Page entry points for routing
│       ├── store/                  # (Optional) Feature-specific state managers (Zustand)
│       └── index.ts                # Public API (exports components, pages, hooks, etc.)
```

---

## ⚡ Core Design Principles

1. **Self-Containment**: A feature should contain everything it needs to function. If we delete a feature folder, it should not break other features (except for core global layouts or libraries).
2. **Explicit Public Interface (`index.ts`)**: Components or hooks from a feature should only be imported through the root `index.ts` of that feature (e.g. `import { ProductsList } from '@/features/products'`).
3. **Centralized Global API remains in `src/lib/api.ts`**: The central API client will be kept to avoid redundant base URLs and authentication interceptors.
4. **Centralized Routes**: `src/routes.tsx` remains the entry point for routing, importing page components from their respective features.

---

## 🗺️ Migration Roadmap (Step-by-Step)

```mermaid
graph TD
    A[Create src/features] --> B[Move Products to src/features/products]
    B --> C[Extract TanStack Query Custom Hooks]
    C --> D[Update src/routes.tsx Imports]
    D --> E[Check Compilation Build]
    E --> F[Migrate Next Domain - Users]
```

### ✅ 1. Products Feature Migration (Completed & Verified)
We have successfully restructured and modernized the products module into a feature:
- **Directory**: `src/features/products/`
- **Pages**: `pages/ProductsList.tsx`, `pages/ProductCreate.tsx`, `pages/ProductEdit.tsx`.
- **Components**: `components/VariantsManager.tsx`.
- **Custom Hooks**: `hooks/useProducts.ts` (Containing `useProductsQuery`, `useArchiveProduct`, `useRestoreProduct`, and `useHardDeleteProduct`).
- **Clean Interface**: `index.ts` exposes pages.
- **Routing**: `src/routes.tsx` and `src/App.tsx` updated to import cleanly.
- **Validation**: Compiled successfully with `npm run build` (Exit code: 0).
