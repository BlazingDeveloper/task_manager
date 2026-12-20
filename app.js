import express from "express";

const MAX_TITLE_LENGTH = 100; // matches VARCHAR(100) in queries.sql

const parseTitle = (value) => {
  const title = typeof value === "string" ? value.trim() : "";
  return title && title.length <= MAX_TITLE_LENGTH ? title : null;
};

const parseId = (value) => (/^[1-9]\d{0,8}$/.test(value ?? "") ? Number(value) : null);

// `db` is anything with a pg-style query(text, params), so tests can pass a fake.
export function createApp(db) {
  const app = express();
  app.set("view engine", "ejs");
  app.use(express.urlencoded({ extended: false }));
  app.use(express.static("public"));

  const route = (handler) => (req, res, next) => handler(req, res).catch(next);

  app.get("/", route(async (req, res) => {
    const { rows } = await db.query("SELECT id, title FROM items ORDER BY id ASC");
    res.render("index.ejs", { listTitle: "Today", listItems: rows });
  }));

  app.post("/add", route(async (req, res) => {
    const title = parseTitle(req.body.newItem);
    if (!title) return res.status(400).send("A task needs a title of 1 to 100 characters.");
    await db.query("INSERT INTO items (title) VALUES ($1)", [title]);
    res.redirect("/");
  }));

  app.post("/edit", route(async (req, res) => {
    const id = parseId(req.body.updatedItemId);
    const title = parseTitle(req.body.updatedItemTitle);
    if (!id || !title) return res.status(400).send("A task needs a valid id and a title of 1 to 100 characters.");
    const { rowCount } = await db.query("UPDATE items SET title = $1 WHERE id = $2", [title, id]);
    if (!rowCount) return res.status(404).send("Task not found.");
    res.redirect("/");
  }));

  app.post("/delete", route(async (req, res) => {
    const id = parseId(req.body.deleteItemId);
    if (!id) return res.status(400).send("Invalid task id.");
    await db.query("DELETE FROM items WHERE id = $1", [id]);
    res.redirect("/");
  }));

  app.use((err, req, res, next) => {
    console.error(err.message);
    res.status(500).send("Something went wrong. Please try again.");
  });

  return app;
}
