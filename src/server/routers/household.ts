import { createTRPCRouter, protectedProcedure, householdProcedure, publicProcedure } from "@/server/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { addDays } from "date-fns";

export const householdRouter = createTRPCRouter({
  // Get current household info + members
  get: householdProcedure.query(async ({ ctx }) => {
    const household = await ctx.db.household.findUnique({
      where: { id: ctx.session.user.householdId! },
      include: {
        members: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });
    if (!household) throw new TRPCError({ code: "NOT_FOUND" });
    return household;
  }),

  // Create a new household (for first user)
  create: protectedProcedure
    .input(z.object({ name: z.string().min(1).default("Our Home") }))
    .mutation(async ({ ctx, input }) => {
      const household = await ctx.db.household.create({
        data: { name: input.name },
      });
      await ctx.db.user.update({
        where: { id: ctx.session.user.id },
        data: { householdId: household.id },
      });
      return household;
    }),

  // Create invite link
  invite: householdProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.invite.findFirst({
        where: {
          email: input.email,
          householdId: ctx.session.user.householdId!,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
      });

      if (existing) return existing;

      const invite = await ctx.db.invite.create({
        data: {
          email: input.email,
          householdId: ctx.session.user.householdId!,
          expiresAt: addDays(new Date(), 7),
        },
      });

      return invite;
    }),

  // Validate invite token
  validateInvite: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      const invite = await ctx.db.invite.findUnique({
        where: { token: input.token },
        include: { household: { select: { name: true } } },
      });

      if (!invite) throw new TRPCError({ code: "NOT_FOUND", message: "Invite not found" });
      if (invite.usedAt) throw new TRPCError({ code: "BAD_REQUEST", message: "Invite already used" });
      if (invite.expiresAt < new Date()) throw new TRPCError({ code: "BAD_REQUEST", message: "Invite expired" });

      return { email: invite.email, householdName: invite.household.name, token: invite.token };
    }),
});

