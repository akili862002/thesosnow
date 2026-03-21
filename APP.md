# SOSNOW

**SOSNOW** is an emergency/disaster response application designed for Vietnam. It tracks victims and their locations on an interactive map, leverages AI-powered voice and text SOS calls via ElevenLabs, and provides real-time updates to all connected clients.

## Tech Stack

| Layer         | Technology                                      |
| ------------- | ----------------------------------------------- |
| **Monorepo**  | Bun, Turborepo, pnpm workspaces                 |
| **Backend**   | Bun runtime, tRPC 11, Drizzle ORM, PostgreSQL   |
| **Real-time** | Socket.IO                                        |
| **Frontend**  | React 19, Vite 7, TailwindCSS 4, React Router 7 |
| **State**     | TanStack Query (React Query)                     |
| **Forms**     | React Hook Form + Zod                            |
| **Maps**      | Leaflet, react-leaflet, Goong Maps               |
| **AI / Voice**| ElevenLabs Conversational AI (WebRTC + WebSocket) |
| **Geocoding** | Goong Maps API                                   |

## Project Structure

```
thesosnow/
├── apps/
│   ├── api/          # Backend API (Bun + tRPC + Socket.IO)
│   └── web/          # Frontend SPA (React + Vite)
├── packages/
│   ├── api/          # Shared tRPC routers, types, services
│   ├── db/           # Drizzle ORM schemas & DB config
│   └── typescript-config/
```

## Key Features

### Interactive Map

- Leaflet-based map with clustered markers for emergency locations.
- Polygon/area drawing for defining affected zones.
- Multiple tile providers (Carto Light, MapTiler Satellite).
- Province presets for quick navigation (Phú Yên, Lâm Đồng, Kon Tum, Quảng Ngãi, Dak Lak, Gia Lai).

### Victim Management

- Full CRUD for victims (name, phone, email, age, gender, address, notes, Facebook URL).
- Tagging system with custom colors and icons.
- Search by name or phone number.
- Each victim can be linked to an emergency location.

### Location Management

- CRUD for emergency locations with lat/lng, address, notes, and emergency level.
- Three emergency levels: Cực kỳ nguy cấp (Critical), Cao (High), Trung bình (Medium).
- Labels with custom colors and icons.
- Sorting by newest, oldest, alphabetical, or priority.

### SOS Voice Call

- AI-powered voice calls via ElevenLabs Conversational AI over WebRTC.
- The AI agent collects victim information during the call (name, address, gender, medical needs, emergency level).

### SOS Text Chat

- Text-based SOS chat via ElevenLabs WebSocket.
- Same AI agent collects structured information through conversation.

### Webhook-Driven Data Pipeline

- ElevenLabs webhook automatically processes completed calls.
- Extracts structured data (name, address, gender, medical needs, emergency level).
- Geocodes addresses via Goong Maps API.
- Creates or updates victim and location records.
- Emits Socket.IO events for real-time map updates.

### Real-Time Updates

- Socket.IO broadcasts `location:modified`, `victim:modified`, and `marker:modified` events.
- All connected clients see new locations and markers appear on the map instantly.

### Conversations Log

- Browse past ElevenLabs conversations with date, duration, and status.

## Database Models

| Table          | Purpose                                                      |
| -------------- | ------------------------------------------------------------ |
| **victim**     | People in need — name, phone, email, age, gender, address, linked location, ElevenLabs conversation IDs |
| **victim_tag** | Categorization tags for victims (name, color, icon)          |
| **location**   | Emergency locations — lat/lng, address, emergency level, label |
| **label**      | Labels for locations (name, color, icon)                     |
| **marker**     | Map markers and polygon areas — lat/lng, type, paths, color  |

### Relations

- `victim` → `location` (many-to-one)
- `victim` → `victim_tag` (one-to-many)
- `location` → `label` (many-to-one)

## Frontend Routes

| Path              | Page                | Purpose                       |
| ----------------- | ------------------- | ----------------------------- |
| `/`               | HomePage            | Map with sidebar              |
| `/victims`        | VictimsPage         | Victim table, search, CRUD    |
| `/call`           | CallPage            | Voice SOS call via WebRTC     |
| `/chat`           | ChatPage            | Text SOS chat via WebSocket   |
| `/conversations`  | ConversationsPage   | ElevenLabs conversation list  |

## API Endpoints (tRPC)

- **victim** — `findMany`, `findById`, `create`, `update`, `delete`
- **location** — `findMany`, `findById`, `create`, `update`, `delete`
- **marker** — `findMany`, `findById`, `create`, `update`, `delete`
- **conversation** — `findMany`, `findById`
- **webhook** — `POST /webhook/elevenlabs` (HTTP)

## Notes

- No authentication layer — all tRPC procedures are public.
- Vietnamese locale used for emergency levels and some UI text.
- Docker support for the API image build.
- Drizzle Studio available via `bun run db:studio` for database inspection.
