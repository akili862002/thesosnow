# SOSNOW Monorepo Source Code

A monorepo project built with Bun, Turborepo, and PostgreSQL.

## Project Structure

```
sosnow/
├── apps/
│   ├── api/          # Backend API server (Bun + tRPC + Socket.IO)
│   └── web/          # Frontend web app (React + Vite + TailwindCSS)
├── packages/
│   ├── api/          # Shared API types and tRPC router definitions
│   ├── db/           # Database schema and Drizzle ORM configuration
│   └── typescript-config/  # Shared TypeScript configurations
```

## Prerequisites

- [Bun](https://bun.sh/) v1.3.6 or higher
- [PostgreSQL](https://www.postgresql.org/) 16+
- Node.js 22+ (for some tooling compatibility)

## Getting Started

### 1. Install Bun

```bash
curl -fsSL https://bun.sh/install | bash
```

### 2. Clone and Install Dependencies

```bash
git clone https://github.com/akili862002/sosnow
cd sosnow
bun install
```

### 3. Set Up PostgreSQL Database

Create a PostgreSQL database for the project:

```bash
createdb sosnow
```

Or using psql:

```sql
CREATE DATABASE sosnow;
```

### 4. Configure Environment Variables

Copy the example environment file and update it with your settings:

```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env` with your database credentials:

```env
NODE_ENV=development
PORT=8000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sosnow
ADMIN_HOST_URL=http://localhost:3010
```

### 5. Run Database Migrations

Generate and run database migrations:

```bash
bun run db:migrate:dev
```

### 6. Start Development Servers

Run all apps in development mode:

```bash
bun run dev
```

This will start:

- **API server** at `http://localhost:8000`
- **Web app** at `http://localhost:3000`

## Available Scripts

| Command                  | Description                        |
| ------------------------ | ---------------------------------- |
| `bun run dev`            | Start all apps in development mode |
| `bun run build`          | Build all apps for production      |
| `bun run lint`           | Run linting across all packages    |
| `bun run format`         | Format code with Prettier          |
| `bun run check-types`    | Run TypeScript type checking       |
| `bun run db:generate`    | Generate Drizzle migration files   |
| `bun run db:migrate`     | Run database migrations            |
| `bun run db:migrate:dev` | Generate and run migrations (dev)  |
| `bun run db:studio`      | Open Drizzle Studio (database GUI) |

## Tech Stack

### Backend (`apps/api`)

- **Runtime**: Bun
- **API**: tRPC
- **Real-time**: Socket.IO with Redis adapter
- **Database**: PostgreSQL with Drizzle ORM

### Frontend (`apps/web`)

- **Framework**: React 19
- **Build Tool**: Vite
- **Styling**: TailwindCSS 4
- **Routing**: React Router 7
- **State Management**: TanStack Query
- **Maps**: Leaflet / Goong Maps
- **Forms**: React Hook Form + Zod

### Shared Packages

- **@repo/api**: Shared tRPC router and type definitions
- **@repo/db**: Drizzle ORM schemas and database utilities

## Development Tips

### Working with the Database

View and edit data using Drizzle Studio:

```bash
bun run db:studio
```

After modifying schemas in `packages/db/schemas/`, generate new migrations:

```bash
bun run db:generate
bun run db:migrate
```

### Running Individual Apps

To run only the API:

```bash
cd apps/api
bun run dev
```

To run only the web app:

```bash
cd apps/web
bun run dev
```

## Docker

Build and run the API server with Docker:

```bash
docker build -t sosnow-api .
docker run -p 8000:8000 sosnow-api
```

## Troubleshooting

### Database Connection Issues

- Ensure PostgreSQL is running
- Verify `DATABASE_URL` in your `.env` file matches your database configuration
- Check that the database exists: `psql -l | grep sosnow`

### Port Already in Use

- API default port: 8000
- Web default port: 3000
- Kill existing processes or change ports in the respective configs

### Bun Version Mismatch

If you encounter issues, ensure you're using the correct Bun version:

```bash
bun --version  # Should be 1.3.6+
```
