import { createServer } from "node:http";
import next from "next";

const dev = process.argv.includes("--dev") || process.env.NODE_ENV === "development";
const hostname = process.env.HOSTNAME || "localhost";
const port = Number(process.env.PORT || 3000);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    // Node 27+ creates null-prototype req.headers; Next 16 calls req.headers.hasOwnProperty()
    if (req.headers && Object.getPrototypeOf(req.headers) === null) {
      Object.setPrototypeOf(req.headers, Object.prototype);
    }
    handle(req, res);
  }).listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port} (${dev ? "dev" : "prod"})`);
  });
});
