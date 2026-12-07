import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync("public/index.html", "utf8");
const css = readFileSync("public/style.css", "utf8");
const client = readFileSync("public/client.js", "utf8");
const worker = readFileSync("worker.js", "utf8");

test("menu and HUD elements used by the client exist", () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const used = [...client.matchAll(/getElementById\("([^"]+)"\)/g)].map(match => match[1]);
  assert.deepEqual([...new Set(used.filter(id => !ids.has(id)))], []);
  for (const id of ["stageSelect", "carSelect", "stagePreview", "carPreview", "coinCount", "ping", "game"]) assert.ok(ids.has(id), id);
});

test("all referenced game PNG assets exist", () => {
  for (const file of ["cars.png", "coin.png", "surface.png", "car.png", "wheel.png"]) assert.ok(existsSync("public/" + file), file);
});

test("garage preview and mobile styles are present", () => {
  assert.match(css, /stage-preview/);
  assert.match(css, /@media\s*\(max-width:\s*520px\)/);
  assert.match(client, /updateGaragePreview/);
});

test("client and Worker share stage selection and ping messages", () => {
  assert.match(client, /type:\s*"ping"/);
  assert.match(client, /type === "pong"/);
  assert.match(worker, /msg\.type === "ping"/);
  assert.match(client, /stageIndex/);
  assert.match(worker, /stageIndex/);
});

test("client asset paths and WebSocket endpoint are wired", () => {
  assert.match(html, /href="style\.css(?:\?[^"]*)?"/);
  assert.match(html, /src="client\.js(?:\?[^"]*)?"/);
  assert.match(client, /location\.host}\/ws/);
});
