import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// Google OAuth redirect
router.get("/google", (req, res): void => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get("host")}/api/auth/google/callback`;
  const scope = "openid email profile";
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}`;
  res.redirect(authUrl);
});

router.get("/google/callback", async (req, res): Promise<void> => {
  const { code } = req.query;
  const frontendBase = process.env.FRONTEND_URL || "/";

  if (!code || typeof code !== "string") {
    res.redirect(`${frontendBase}?error=no_code`);
    return;
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get("host")}/api/auth/google/callback`;

    // Exchange code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId!,
        client_secret: clientSecret!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokens = await tokenRes.json() as { access_token?: string; id_token?: string; error?: string };

    if (!tokens.access_token) {
      req.log.error({ tokens }, "Failed to get access token");
      res.redirect(`${frontendBase}?error=token_failed`);
      return;
    }

    // Get user info
    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    const googleUser = await userRes.json() as { id?: string; email?: string; name?: string; picture?: string };

    if (!googleUser.id || !googleUser.email || !googleUser.name) {
      res.redirect(`${frontendBase}?error=user_info_failed`);
      return;
    }

    // Upsert user
    const existing = await db.select().from(usersTable).where(eq(usersTable.googleId, googleUser.id)).limit(1);
    let user;
    if (existing.length > 0) {
      user = existing[0];
    } else {
      const inserted = await db.insert(usersTable).values({
        googleId: googleUser.id,
        email: googleUser.email,
        name: googleUser.name,
        picture: googleUser.picture ?? null,
      }).returning();
      user = inserted[0];
    }

    // Set session cookie
    (req.session as Record<string, unknown>).userId = user.id;
    res.redirect(frontendBase);
  } catch (err) {
    req.log.error({ err }, "OAuth error");
    res.redirect(`${frontendBase}?error=oauth_failed`);
  }
});

router.get("/me", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;

  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (users.length === 0) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const u = users[0];
  res.json({
    id: u.id,
    googleId: u.googleId,
    email: u.email,
    name: u.name,
    picture: u.picture,
    createdAt: u.createdAt.toISOString(),
  });
});

router.post("/logout", (req, res): void => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

export default router;
