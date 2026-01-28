# Workout Timer

## Overview

A workout timer application for tracking training sessions with precision timing. Users can create workout sessions, add exercises within sessions, and track sets and rest periods with pause/resume functionality. The app features a polished dark mode UI with vibrant accents.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: Zustand for local workout state with localStorage persistence
- **Data Fetching**: TanStack Query configured but primarily using local storage hooks
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (dark mode focused)
- **Icons**: Lucide React

The frontend uses a dual-hook pattern where `use-sessions-local.ts` and `use-exercises-local.ts` provide Zustand-based local storage, while `use-sessions.ts` and `use-exercises.ts` provide API-based hooks via TanStack Query. The local storage approach is currently active.

### Backend Architecture
- **Framework**: Express 5 with TypeScript
- **Build**: esbuild for server bundling, Vite for client bundling
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas
- **Development**: Vite dev server with HMR integration for the frontend

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains table definitions
- **Tables**: 
  - `sessions` - workout sessions with timing and status
  - `exercises` - exercises within sessions
  - `events` - sets and rest periods within exercises
- **Relations**: Sessions have many exercises, exercises have many events

### Data Model
All timing entities (sessions, exercises, events) share a common timing pattern:
- `startedAt` - timestamp when started
- `finishedAt` - timestamp when finished (nullable)
- `pausedAt` - timestamp when paused (nullable)
- `totalPausedTime` - accumulated pause duration

Sessions have a `status` field: "running", "paused", or "finished".

### Build Configuration
- Development runs Vite dev server with Express backend
- Production builds frontend to `dist/public` and bundles server to `dist/index.cjs`
- TypeScript path aliases: `@/*` for client source, `@shared/*` for shared code

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Database queries and schema management
- **connect-pg-simple**: PostgreSQL session store (available but not actively used)

### UI Libraries
- **Radix UI**: Full suite of accessible component primitives
- **shadcn/ui**: Pre-built component patterns (new-york style)
- **Tailwind CSS**: Utility-first styling with custom theme configuration

### Utilities
- **date-fns**: Date formatting for history view
- **nanoid**: ID generation
- **Zod**: Schema validation for API contracts
- **drizzle-zod**: Integration between Drizzle schemas and Zod validation