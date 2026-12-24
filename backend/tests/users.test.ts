import { test, expect, beforeAll, afterAll, beforeEach } from "bun:test";
import { startTestServer, resetDb, registerUser } from "./helpers";

let server: ReturnType<typeof startTestServer>;
beforeAll(() => { server = startTestServer(); });
afterAll(() => { server.stop(); });
beforeEach(() => resetDb());

const url = (path: string) => `${server.url}${path}`;

// Register user and then get user via /users/:id. Make sure email doesn't leak
test("Get user by id doesn't leak email", async () => {
  const { id } = await registerUser(server.url, "m@test", "mike");
  const res = await fetch(url(`users/${id}`));
  const body = await res.json() as { id: string; email: string; username: string };
  expect(res.status).toBe(200);
  expect(body.email).toBeUndefined();
  expect(body.username).toBe("mike");
  expect(body.id).toBe(id);
})


// Look up a user by username. This is public, so make sure email doesn't leak here either
test("GET /users/username/:username returns the user without email", async () => {
  const { id } = await registerUser(server.url, "m@test", "mike");
  const res = await fetch(url("users/username/mike"));
  const body = await res.json() as { id: string; email?: string; username: string; created_at: string };
  expect(res.status).toBe(200);
  expect(body.id).toBe(id);
  expect(body.username).toBe("mike");
  expect(body.created_at).toBeDefined();
  expect(body.email).toBeUndefined();
});

test("GET /users/username/:username returns 404 for an unknown username", async () => {
  await registerUser(server.url, "m@test", "mike");
  const res = await fetch(url("users/username/nobody"));
  expect(res.status).toBe(404);
});

test("GET /users/username/:username ignores capitals", async () => {
  await registerUser(server.url, "m@test", "mike");
  const res = await fetch(url("users/username/MIKE"));
  expect(res.status).toBe(200);
});

const register = (email: string, username: string) =>
  fetch(url("auth/register"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, username, password: "password123" }),
  });

test("register saves the username in lowercase", async () => {
  const res = await register("m@test.com", "Mike");
  expect(res.status).toBe(201);
  expect((await res.json() as { username: string }).username).toBe("mike");
});

test("register treats different capitals as the same username", async () => {
  await register("m@test.com", "mike");
  const res = await register("m2@test.com", "MIKE");
  expect(res.status).toBe(409);
});

test("register rejects an invalid username", async () => {
  const res = await register("m@test.com", "mike/c");
  expect(res.status).toBe(400);
});

const patchUser = (id: string, cookie: string, body: object) =>
  fetch(url(`users/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "Cookie": cookie },
    body: JSON.stringify(body),
  });

test("PATCH saves the username in lowercase", async () => {
  const { id, cookie } = await registerUser(server.url, "m@test.com", "mike");
  const res = await patchUser(id, cookie, { username: "NewName" });
  expect(res.status).toBe(200);
  expect((await res.json() as { username: string }).username).toBe("newname");
});

test("PATCH rejects an invalid username", async () => {
  const { id, cookie } = await registerUser(server.url, "m@test.com", "mike");
  const res = await patchUser(id, cookie, { username: "no spaces" });
  expect(res.status).toBe(400);
});

test("PATCH rejects an empty username even when an email is sent", async () => {
  const { id, cookie } = await registerUser(server.url, "m@test.com", "mike");
  const res = await patchUser(id, cookie, { email: "new@test.com", username: "" });
  expect(res.status).toBe(400);
});

test("PATCH with only an email leaves the username alone", async () => {
  const { id, cookie } = await registerUser(server.url, "m@test.com", "mike");
  const res = await patchUser(id, cookie, { email: "new@test.com" });
  expect(res.status).toBe(200);
  const body = await res.json() as { email: string; username: string };
  expect(body.email).toBe("new@test.com");
  expect(body.username).toBe("mike");
});
