# LUMI Web - Git Setup & Deployment Guide

## 🔐 Security Pre-Checklist (CRITICAL)

**Status:** ✅ Security issues have been fixed

### ✅ Completed Security Fixes

1. ✅ Root `.gitignore` created
2. ✅ `backend/.gitignore` fixed - `.env.example` will be committed
3. ✅ `frontend/.gitignore` fixed - `.env.local.example` will be committed
4. ✅ All `.env` files are properly ignored

### ⚠️ IMPORTANT: Change Real Passwords

Before first commit, update these files to use placeholder values:
- `backend/.env` - Contains your real database password
- Change to example values or add to `.gitignore` completely

---

## 📝 Initial Git Setup

### Step 1: Initialize Git Repository

```bash
# At project root (LUMIweb/)
git init

# Verify .gitignore is working
git status
# Should NOT show any .env files
```

### Step 2: Verify No Secrets Will Be Committed

```bash
# Check what will be added
git add -n .

# Verify no .env files
git ls-files --others --exclude-standard | grep "\.env$"
# Should return NOTHING

# If you see any .env files, DO NOT PROCEED
```

### Step 3: First Commit

```bash
# Add all files
git add .

# Double-check staged files
git status

# Look for any .env files (should see NONE)
git diff --cached --name-only | grep "\.env"

# If all good, commit
git commit -m "Initial commit - LUMI Web E-commerce Platform"
```

---

## 🚀 GitHub Setup

### Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `lumi-web` or your preferred name
3. **Keep it Private** (recommended for now)
4. **DO NOT** initialize with README (we already have one)
5. Click "Create repository"

### Link Local to GitHub

```bash
# Add GitHub remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Verify remote
git remote -v

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## 🔒 GitHub Security Settings (After First Push)

### 1. Enable Branch Protection

**Repository Settings → Branches → Add Rule**

- Branch name pattern: `main`
- ✅ Require pull request reviews before merging
- ✅ Require status checks to pass before merging
- ✅ Require branches to be up to date before merging
- ✅ Include administrators

### 2. Add GitHub Secrets

**Repository Settings → Secrets and variables → Actions**

Add these secrets for CI/CD:

```
DATABASE_URL=postgresql://...
JWT_SECRET=your-production-secret
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
SMTP_PASS=...
```

### 3. Enable Dependabot

Create `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/backend"
    schedule:
      interval: "weekly"
    
  - package-ecosystem: "npm"
    directory: "/frontend"
    schedule:
      interval: "weekly"
    
  - package-ecosystem: "npm"
    directory: "/admin"
    schedule:
      interval: "weekly"
```

### 4. Add Secret Scanning (Optional)

Create `.github/workflows/secret-scan.yml`:

```yaml
name: Secret Scanner

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
        with:
          fetch-depth: 0
      
      - name: Run Gitleaks
        uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

---

## 📦 Repository Structure

```
lumi-web/
├── .gitignore                  # Root gitignore
├── README.md                   # Project overview
├── SECURITY_AUDIT.md          # Security checklist
├── GIT_SETUP.md              # This file
│
├── docs/                      # Documentation
│   ├── ARCHITECTURE.md
│   ├── PROJECT_OVERVIEW.md
│   └── history/
│
├── backend/                   # Express API
│   ├── .env.example          # ✅ Will be committed (safe)
│   ├── .env                  # ❌ Ignored (has secrets)
│   └── ...
│
├── frontend/                  # Next.js App
│   ├── .env.local.example    # ✅ Will be committed (safe)
│   ├── .env.local            # ❌ Ignored (has secrets)
│   └── ...
│
└── admin/                     # React SPA
    └── ...
```

---

## 🔧 Recommended Git Workflow

### Daily Development

```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Make changes
git add .
git commit -m "feat: add new feature"

# Push to GitHub
git push origin feature/your-feature-name

# Create Pull Request on GitHub
```

### Branch Naming Convention

- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Test additions/updates

### Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add user authentication
fix: resolve cart calculation bug
docs: update API documentation
refactor: improve product service
test: add unit tests for cart
chore: update dependencies
```

---

## 🚨 Emergency: If You Committed Secrets

If you accidentally committed `.env` files with real secrets:

### 1. Immediately Rotate ALL Credentials

- Change database password
- Generate new JWT secret
- Rotate API keys
- Update SMTP credentials

### 2. Remove from Git History

**Option A: Using git-filter-repo (Recommended)**

```bash
# Install
pip install git-filter-repo

# Remove file from all history
git filter-repo --path backend/.env --invert-paths
git filter-repo --path frontend/.env.local --invert-paths

# Force push
git push --force --all
git push --force --tags
```

**Option B: Using BFG Repo-Cleaner**

```bash
# Download BFG
# https://rtyley.github.io/bfg-repo-cleaner/

# Remove files
java -jar bfg.jar --delete-files .env

# Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push --force
```

### 3. Notify Team

If working in a team, notify everyone to:
```bash
git fetch --all
git reset --hard origin/main
```

---

## 📊 GitHub Actions CI/CD (Future)

Create `.github/workflows/ci.yml`:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  test-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd backend && npm ci
      - name: Run tests
        run: cd backend && npm test
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          JWT_SECRET: ${{ secrets.JWT_SECRET }}

  test-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd frontend && npm ci
      - name: Build
        run: cd frontend && npm run build
        env:
          NEXT_PUBLIC_BACKEND_API_URL: ${{ secrets.API_URL }}

  test-admin:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd admin && npm ci
      - name: Build
        run: cd admin && npm run build
```

---

## ✅ Final Checklist Before Push

- [ ] `.gitignore` files are correct
- [ ] No `.env` files in `git status`
- [ ] `.env.example` files have placeholder values only
- [ ] Real passwords are NOT in any committed file
- [ ] README.md is updated
- [ ] Documentation is clean
- [ ] Run `git status` one more time
- [ ] Run `git diff --cached` to review all changes
- [ ] Ready to `git push`

---

## 🔗 Quick Commands Reference

```bash
# Check status
git status

# See what will be committed
git diff --cached

# Verify no secrets
git ls-files | grep "\.env$"

# Commit
git add .
git commit -m "your message"

# Push
git push origin main

# Create branch
git checkout -b feature/name

# Pull latest
git pull origin main
```

---

**Last Updated:** 22/01/2026  
**Ready for Git:** ✅ YES (after verifying no secrets)
