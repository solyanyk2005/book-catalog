const { createServer } = require("node:http");

let BOOKS = [{ id: 1, title: "Kobzar", author: "Shevchenko", year: 1840 }];

const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || "localhost";

const server = createServer((req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (method === "GET" && pathname === "/books") {
    const author = parsedUrl.searchParams.get("author");
    let results = [...BOOKS];
    if (author) results = results.filter(b => b.author.toLowerCase() === author.toLowerCase());
    res.statusCode = 200;
    return res.end(JSON.stringify({ count: results.length, items: results }));
  }

  if (method === "POST" && pathname === "/books") {
    let body = "";
    req.on("data", chunk => body += chunk.toString());
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data.title || !data.author || !data.year) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ error: "Title, Author and Year are required" }));
        }
        const nextId = BOOKS.length > 0 ? BOOKS[BOOKS.length - 1].id + 1 : 1;
        const newBook = { id: nextId, ...data };
        BOOKS.push(newBook);
        res.statusCode = 201;
        res.end(JSON.stringify({ message: "Created", book: newBook }));
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
    return;
  }

  if (method === "PATCH" && pathname.startsWith("/books/")) {
    const id = parseInt(pathname.split("/")[2]);
    let body = "";
    req.on("data", chunk => body += chunk.toString());
    req.on("end", () => {
      const index = BOOKS.findIndex(b => b.id === id);
      if (index === -1) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ error: "Not Found" }));
      }
      try {
        const updates = JSON.parse(body);
        if (updates.id) delete updates.id;
        BOOKS[index] = { ...BOOKS[index], ...updates };
        res.statusCode = 200;
        res.end(JSON.stringify({ message: "Updated", book: BOOKS[index] }));
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
    return;
  }

  if (method === "DELETE" && pathname.startsWith("/books/")) {
    const id = parseInt(pathname.split("/")[2]);
    const originalLength = BOOKS.length;
    BOOKS = BOOKS.filter(b => b.id !== id);
    if (BOOKS.length < originalLength) {
      res.statusCode = 200;
      res.end(JSON.stringify({ message: "Deleted" }));
    } else {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: "Not Found" }));
    }
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Route not found" }));
});

server.listen(PORT, HOSTNAME, () => {
  console.log(`Server running at http://${HOSTNAME}:${PORT}/`);
});