# Task Manager

A server-rendered task list built with Express, EJS and PostgreSQL.

- Create, edit and delete tasks
- Parameterised SQL and escaped output
- Input checks, with clear errors instead of hanging requests
- Tests that run the real routes against an in-memory PostgreSQL

## Run it

You need Node.js 20+ and PostgreSQL.

```bash
createdb permalist
psql -d permalist -f queries.sql
cp .env.example .env   # then set DATABASE_URL
npm install
npm start
```

Open http://localhost:3000.

## Test it

```bash
npm test
```

The tests don't need a database.

## Structure

| File | Purpose |
|---|---|
| `app.js` | Routes and input checks |
| `index.js` | Reads settings, connects to PostgreSQL and starts the server |
| `queries.sql` | Table and sample data |
| `views/` | EJS templates |
