# LUMI Admin Dashboard

React SPA dashboard for LUMI store administration.

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router** - Routing
- **Redux Toolkit** - State management
- **Tailwind CSS** - Styling
- **Axios** - API client
- **Sonner** - Toast notifications

## Getting Started

### Install dependencies

```bash
npm install
```

### Start development server

```bash
npm run dev
```

Server will run on http://localhost:3001

### Build for production

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

## Project Structure

```
admin/
├── src/
│   ├── App.tsx              # Main app component with routing
│   ├── main.tsx             # Entry point
│   ├── index.css            # Global styles
│   ├── layouts/
│   │   └── DashboardLayout.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Settings.tsx
│   │   ├── products/        # Product management pages
│   │   ├── orders/          # Order management pages
│   │   └── users/           # User management pages
│   └── store/
│       ├── store.ts         # Redux store
│       ├── hooks.ts         # Typed hooks
│       └── slices/
│           └── authSlice.ts
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Features

- ✅ Admin authentication
- ✅ Role-based access (ADMIN only)
- ✅ Dashboard layout with sidebar navigation
- ✅ Redux state management
- ✅ Protected routes
- ✅ Toast notifications
- 🚧 Product management (CRUD)
- 🚧 Order management
- 🚧 User management
- 🚧 Settings

## API Integration

Admin app connects to backend API at `http://127.0.0.1:5002/api`

Default admin credentials:
- Email: admin@lumi.com
- Password: (check seed data)

## Deployment

Build optimized bundle:

```bash
npm run build
```

Serve the `dist/` folder with any static file server.
