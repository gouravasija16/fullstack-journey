# Dice & Draw: MongoDB backend

app is about where user can choose a game and reserved that game for a particular date.
## Tech
Node.js, Express (coming), MongoDB Atlas, Mongoose

## Prerequisites
- Node.js 18 or newer
- A free MongoDB Atlas cluster:
  1. Create a database user (Database Access)
  2. Add your IP address (Network Access)
  3. Copy the connection string (Connect, then Drivers)

## Setup
```bash
npm install
```
Create a `.env` file from the template:
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Open `.env` and set `MONGODB_URI` to your Atlas connection string
(replace the username and password). Never commit `.env`.

## Seed the database
```bash
npm run seed
```
This deletes and reloads the games, users, and reservations in the database
named by `DB_NAME`. Expected output:
```
Database: dicedraw
Games: 15 | Users: 3 | Reservations: 5
```

## Run the tests
```bash
npm run test:validation    # model rules
npm run test:queries       # game filters and pagination (22 checks)
```

## Data model
| Collection | Key fields | Notes |

| games | title, category, minPlayers, maxPlayers, playTime, copies, tags | tags are embedded |
| users | name, email (unique), passwordHash, role | email is lowercased |
| reservations | user, game, startDate, endDate | references to users and games |

**Why reservations are a separate collection:** they are queried on their own
("my bookings") and grow without limit, so embedding them would break the
"no unbounded arrays" rule. I index `user + startDate` and `game + startDate`.

## Game filters
`findGames()` supports `category`, `search`, `players`, `maxTime`, `page`, and `limit`
(max 50). Inputs are validated, and search text is escaped.

## Project structure
```
models/        Game.js, User.js, Reservation.js
queries/       gameQueries.js
data/          games.js (seed data)
seed.js        loads sample data
db.js          Mongoose connection
```

## Troubleshooting
| Problem | Fix |
|---|---|
| `MongooseServerSelectionError` | Add your IP in Atlas, Network Access |
| `Authentication failed` | Check the username and password in `.env` |
| `uri ... undefined` | `.env` is missing or in the wrong folder |
| `Cannot find module` | Run `npm install`, and run commands from the project folder |

## Status
Models and queries done, next I will work on Express API and auth next