# Apartment Party Server

## Overview
This is a Next.js-based party game server running on a Raspberry Pi at the apartment.

## Location
- **Root Directory**: `/opt/apt-server`
- **URL**: `http://party.local` (previously raspberrypi.local)
- **Service Name**: `apt-server` (systemd)

## Tech Stack
- Next.js 16.1.6 with Turbopack
- TypeScript
- SQLite database (`party.db`)
- Systemd service for process management

## Build & Deploy
```bash
# Build the application (must run from /opt/apt-server)
cd /opt/apt-server
npm run build

# Restart the service to apply changes
sudo systemctl restart apt-server
```

## Project Structure
- `/app` - Next.js app router pages
  - `/page.tsx` - Landing/join page
  - `/party/page.tsx` - Main party hub with Kill Word game
  - `/stacker/page.tsx` - Stacker game
  - `/admin/page.tsx` - Admin dashboard
  - `/api/` - API routes for game logic
- `/components` - React components
- `/lib` - Utility libraries
- `party.db` - SQLite database

## Features
- **Party Central** - Main social hub with online users and leaderboards
- **Kill Word** - Social deduction game where players get others to say secret words
- **Stacker** - Arcade-style stacking game
- **Device Fingerprinting** - Users identified by browser fingerprint stored in localStorage
- **Real-time Features** - Heartbeats for online status, live leaderboards

## Development Notes
- Always build after making changes to source files
- The service must be restarted after building to apply changes
- Database is SQLite (`party.db`) - be careful with schema changes
- Static export is configured in `next.config.js`

## Service Management
```bash
# Check service status
sudo systemctl status apt-server

# View logs
sudo journalctl -u apt-server -f

# Restart service
sudo systemctl restart apt-server
```
