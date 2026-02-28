import { createTRPCRouter, householdProcedure, protectedProcedure } from "@/server/trpc";
import { z } from "zod";
import { encrypt, decrypt } from "@/lib/encryption";
import { google } from "googleapis";
import { TRPCError } from "@trpc/server";

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  `${process.env.NEXTAUTH_URL}/api/calendar/google/callback`
);

export const calendarRouter = createTRPCRouter({
  // Get Google OAuth URL
  getGoogleAuthUrl: protectedProcedure.query(() => {
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: [
        "https://www.googleapis.com/auth/calendar.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
      prompt: "consent",
    });
    return { url };
  }),

  // Exchange Google code for tokens
  connectGoogle: protectedProcedure
    .input(z.object({ code: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { tokens } = await oauth2Client.getToken(input.code);

      await ctx.db.calendarToken.upsert({
        where: {
          userId_provider: {
            userId: ctx.session.user.id,
            provider: "google",
          },
        },
        update: {
          accessToken: encrypt(tokens.access_token!),
          refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
          expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
          scope: tokens.scope ?? undefined,
        },
        create: {
          userId: ctx.session.user.id,
          provider: "google",
          accessToken: encrypt(tokens.access_token!),
          refreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
          expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
          scope: tokens.scope ?? undefined,
        },
      });

      return { success: true };
    }),

  // Get connected providers for current user
  getConnectedProviders: protectedProcedure.query(async ({ ctx }) => {
    const tokens = await ctx.db.calendarToken.findMany({
      where: { userId: ctx.session.user.id },
      select: { provider: true, createdAt: true },
    });
    return tokens;
  }),

  // Sync Google calendar events
  syncGoogle: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.session.user.householdId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "No household" });
    }

    const tokenRecord = await ctx.db.calendarToken.findUnique({
      where: {
        userId_provider: { userId: ctx.session.user.id, provider: "google" },
      },
    });

    if (!tokenRecord) throw new TRPCError({ code: "NOT_FOUND", message: "Google not connected" });

    oauth2Client.setCredentials({
      access_token: decrypt(tokenRecord.accessToken),
      refresh_token: tokenRecord.refreshToken ? decrypt(tokenRecord.refreshToken) : undefined,
    });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });
    const now = new Date();
    const threeMonthsLater = new Date(now);
    threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

    const response = await calendar.events.list({
      calendarId: "primary",
      timeMin: now.toISOString(),
      timeMax: threeMonthsLater.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 250,
    });

    const events = response.data.items ?? [];
    let synced = 0;

    for (const event of events) {
      if (!event.id || !event.start || !event.summary) continue;

      const start = event.start.dateTime
        ? new Date(event.start.dateTime)
        : new Date(event.start.date!);
      const end = event.end?.dateTime
        ? new Date(event.end.dateTime)
        : new Date(event.end?.date ?? event.start.date!);

      await ctx.db.calendarEvent.upsert({
        where: {
          externalId_provider_userId: {
            externalId: event.id,
            provider: "google",
            userId: ctx.session.user.id,
          },
        },
        update: {
          title: event.summary,
          description: event.description ?? undefined,
          location: event.location ?? undefined,
          start,
          end,
          allDay: !!event.start.date,
          htmlLink: event.htmlLink ?? undefined,
        },
        create: {
          householdId: ctx.session.user.householdId!,
          externalId: event.id,
          provider: "google",
          userId: ctx.session.user.id,
          title: event.summary,
          description: event.description ?? undefined,
          location: event.location ?? undefined,
          start,
          end,
          allDay: !!event.start.date,
          htmlLink: event.htmlLink ?? undefined,
        },
      });
      synced++;
    }

    return { synced };
  }),

  // Get all calendar events for the household
  getEvents: householdProcedure
    .input(
      z.object({
        start: z.date(),
        end: z.date(),
      })
    )
    .query(async ({ ctx, input }) => {
      const events = await ctx.db.calendarEvent.findMany({
        where: {
          householdId: ctx.session.user.householdId!,
          start: { gte: input.start },
          end: { lte: input.end },
        },
        orderBy: { start: "asc" },
        include: {
          // include user info for color coding
        },
      });

      return events;
    }),
});
