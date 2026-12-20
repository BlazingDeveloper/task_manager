import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { newDb } from "pg-mem";
import { createApp } from "../app.js";

let server, base, pool;

before(() => {
  const mem = newDb();
  mem.public.none(readFileSync("queries.sql", "utf8"));
  pool = new (mem.adapters.createPg().Pool)();
  server = createApp(pool).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => pool.query("DELETE FROM items"));

const post = (path, data) =>
  fetch(base + path, { method: "POST", body: new URLSearchParams(data), redirect: "manual" });
const items = async () => (await pool.query("SELECT id, title FROM items ORDER BY id")).rows;

test("adds, edits and deletes a task", async () => {
  assert.equal((await post("/add", { newItem: "  Write tests " })).status, 302);
  const [{ id, title }] = await items();
  assert.equal(title, "Write tests");
  assert.match(await (await fetch(base)).text(), /Write tests/);

  await post("/edit", { updatedItemId: id, updatedItemTitle: "Ship it" });
  assert.equal((await items())[0].title, "Ship it");

  await post("/delete", { deleteItemId: id });
  assert.deepEqual(await items(), []);
});

test("rejects empty and overlong titles", async () => {
  for (const newItem of ["", "   ", "x".repeat(101)])
    assert.equal((await post("/add", { newItem })).status, 400);
  assert.deepEqual(await items(), []);
});

test("rejects bad ids and reports missing tasks", async () => {
  assert.equal((await post("/delete", { deleteItemId: "1 OR 1=1" })).status, 400);
  assert.equal((await post("/edit", { updatedItemId: "9999", updatedItemTitle: "x" })).status, 404);
});

test("escapes HTML in titles", async () => {
  await post("/add", { newItem: "<script>alert(1)</script>" });
  assert.doesNotMatch(await (await fetch(base)).text(), /<script>alert/);
});

test("returns 500 instead of hanging when the database fails", async () => {
  const broken = createApp({ query: async () => { throw new Error("db down"); } }).listen(0);
  const res = await fetch(`http://127.0.0.1:${broken.address().port}/`);
  broken.close();
  assert.equal(res.status, 500);
});
