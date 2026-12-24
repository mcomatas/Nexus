import { db } from '../db.ts'
import { getUserId } from '../lib/auth.ts'
import { isUniqueViolation } from '../lib/db-errors.ts'
import { parseUsername } from '../lib/validation.ts'

export const userRoutes = {
  // This endpoint gets all users, probably don't want people getting users
  /*"/users": {
    GET: async () => {
      const users = await db`SELECT id, email, username, created_at FROM users;`;
      return Response.json(users);
    },*/
    /* Retired endpoint with addition of /routes/auth.ts
    POST: async (req: Bun.BunRequest) => {
      try {
        const { email, username } = await req.json() as { email?: string; username?: string };
        if (!email || !username) return Response.json({ error: "email and username required" }, { status: 400 });
        if (typeof email === "string" && !email.includes("@")) {
          return Response.json({ error: "Invalid email" }, { status: 400 });
        }

        const [user] = await db`
          INSERT INTO users (email, username)
          VALUES (${email}, ${username})
          RETURNING id, email, username, created_at
        `;

        return Response.json(user, { status: 201 });
      } catch (err: any) {
        if (err.code === "23505") {
          return Response.json({ error: "User already exists" }, { status: 409 });
        }
        return Response.json({ error: "Bad request" }, { status: 400 });
      }
    }
  },*/
  "/users/:id": {
    GET: async (req: Bun.BunRequest) => {
      try {
        const { id } = req.params;
        const [user] = await db`SELECT id, username, created_at FROM users WHERE id = ${id};`;
        if (!user) return Response.json({ error: "User not found" }, { status: 404 });
        return Response.json(user, { status: 200 });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    },
    PATCH: async (req: Bun.BunRequest) => {
      try {
        const { id } = req.params;
        const userId = await getUserId(req);
        if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
        if (id !== userId) return Response.json({ error: "Forbidden" }, { status: 403 });

        const { email, username } = await req.json() as { email?: string; username?: string };
        if (!email && !username) return Response.json({ error: "email or username required"}, { status: 400 });
        if (typeof email === "string" && !email.includes("@")) {
          return Response.json({ error: "Invalid email" }, { status: 400 });
        }
        let cleanUsername: string | null = null;
        if (username !== undefined) {
          cleanUsername = parseUsername(username);
          if (!cleanUsername) {
            return Response.json(
              { error: "Username must be 3-20 characters: letters, numbers, _ or -" },
              { status: 400 }
            )
          }
        }

        const [user] = await db`
          UPDATE users
          SET email      = COALESCE(${email ?? null}, email),
              username   = COALESCE(${cleanUsername ?? null}, username),
              updated_at = NOW()
          WHERE id = ${id}
          RETURNING id, email, username, created_at, updated_at
        `;
        if (!user) return Response.json({ error: "User not found" }, { status: 404 });
        return Response.json(user);
      } catch (err: any) {
        if (isUniqueViolation(err)) {
          return Response.json({ error: "User already exists" }, { status: 409 });
        }
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    },
    DELETE: async (req: Bun.BunRequest) => {
      try {
        const { id } = req.params;
        const userId = await getUserId(req);
        if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
        if (id !== userId) return Response.json({ error: "Forbidden" }, { status: 403 });

        const [user] = await db`
          DELETE FROM users WHERE id = ${id} RETURNING id
        `
        if (!user) return Response.json({ error: "User not found" }, { status: 404 });
        return new Response(null, { status: 204 });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    }
  },
  "/users/username/:username": {
    GET: async (req: Bun.BunRequest) => {
      try {
        const username = req.params.username?.toLowerCase();
        const [user] = await db`SELECT id, username, created_at FROM users WHERE username = ${username}`
        if (!user) return Response.json({ error: "User not found" }, { status: 404 });
        return Response.json(user, { status: 200 });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    }
  }
};
