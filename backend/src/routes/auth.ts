import { db } from '../db.ts';
import { createSession, buildSessionCookie, buildClearCookie, getUserId } from "../lib/auth.ts";
import { isUniqueViolation } from "../lib/db-errors.ts";
import { parseUsername } from '../lib/validation.ts';

export const authRoutes = {
  "/auth/register": {
    POST: async (req: Bun.BunRequest) => {
      try {
        const { email, username, password } = await req.json() as { email?: string, username?: string, password?: string }
        if (!email || !username || !password) {
          return Response.json({ error: "Missing email, username, or password" }, { status: 400 });
        }
        if (typeof email === "string" && !email.includes("@")) {
          return Response.json({ error: "Invalid email" }, { status: 400 });
        }
        if (password.length < 8) return Response.json({ error: "Password must be at least 8 characters" }, { status: 400 });
        const cleanUsername = parseUsername(username);
        if (!cleanUsername) {
          return Response.json(
            { error: "Username must be 3-20 characters: letters, numbers, _ or -" },
            { status: 400 }
          )
        }

        const hashedPassword = await Bun.password.hash(password);

        const user = await db.begin(async (tx) => {
          const [user] = await tx`
            INSERT INTO users (email, username)
            VALUES (${email}, ${cleanUsername})
            RETURNING id, email, username
          `;
          await tx`
            INSERT INTO accounts (user_id, provider, password_hash)
            VALUES (${user.id}, 'password', ${hashedPassword})
          `;
          return user;
        });

        const session = await createSession(user.id);

        return Response.json(user, {
          status: 201,
          headers: { "Set-Cookie": buildSessionCookie(session.id) }
        });
      } catch (err: any) {
        if (isUniqueViolation(err)) {
          return Response.json({ error: "User already exists" }, { status: 409 });
        }
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    },
  },

  "/auth/login": {
    POST: async (req: Bun.BunRequest) => {
      try {
        const invalid = () => Response.json({ error: "Invalid email or password" }, { status: 401 });

        const { email, password } = await req.json() as { email?: string, password?: string }
        if (!email || !password) {
          return Response.json({ error: "Missing email or password" }, { status: 400 });
        }
        if (typeof email === "string" && !email.includes("@")) {
          return Response.json({ error: "Invalid email" }, { status: 400 });
        }

        const [user] = await db`
          SELECT id, email, username FROM users
          WHERE email = ${email}
        `;
        if (!user) return invalid();
        const [account] = await db`
          SELECT id, user_id, password_hash FROM accounts
          WHERE user_id = ${user.id} AND provider = 'password'
        `;
        if (!account) return invalid();

        const verified = await Bun.password.verify(password, account.password_hash);
        if (!verified) return invalid();

        const session = await createSession(user.id);

        return Response.json(user, {
          status: 200,
          headers: { "Set-Cookie": buildSessionCookie(session.id) }
        });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    },
  },

  "/auth/logout": {
    POST: async (req: Bun.BunRequest) => {
      try {
        const cookies = req.cookies;
        const sessionCookie = cookies.get("session");

        if (sessionCookie) {
          await db`DELETE FROM sessions WHERE id = ${sessionCookie}`
        }
        return new Response(null, { status: 204, headers: { "Set-Cookie": buildClearCookie() } });

      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    },
  },

  "/auth/me": {
    GET: async (req: Bun.BunRequest) => {
      try {
        const userId = await getUserId(req);
        if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

        const [user] = await db`
          SELECT id, email, username FROM users WHERE id = ${userId}
        `
        if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

        return Response.json(user, { status: 200 });
      } catch (err: any) {
        console.error(err);
        return Response.json({ error: "Internal server error" }, { status: 500 });
      }
    }
  }
};
