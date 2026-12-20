import "dotenv/config";
import pg from "pg";
import { createApp } from "./app.js";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const port = process.env.PORT || 3000;

createApp(db).listen(port, () => console.log(`Server running on http://localhost:${port}`));
