import { createTRPCRouter, householdProcedure } from "@/server/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { db as prismaDb } from "@/server/db";

type PrismaDb = typeof prismaDb;

async function getOrCreateWeddingData(db: PrismaDb, householdId: string) {
  const existing = await db.weddingData.findUnique({ where: { householdId } });
  if (existing) return existing;

  return db.weddingData.create({
    data: {
      householdId,
      weddingDate: new Date("2026-05-24"),
      totalBudget: 100000,
    },
  });
}

export const weddingRouter = createTRPCRouter({
  // ─── Overview ────────────────────────────────────────────────
  getOverview: householdProcedure.query(async ({ ctx }) => {
    const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
    const [todos, budgetItems, vendors, guests] = await Promise.all([
      ctx.db.todoItem.count({ where: { weddingId: data.id } }),
      ctx.db.budgetItem.findMany({ where: { weddingId: data.id } }),
      ctx.db.vendor.count({ where: { weddingId: data.id } }),
      ctx.db.guest.findMany({ where: { weddingId: data.id }, select: { rsvpStatus: true } }),
    ]);

    const completedTodos = await ctx.db.todoItem.count({
      where: { weddingId: data.id, completedAt: { not: null } },
    });

    const totalSpent = budgetItems.reduce((sum, b) => sum + b.actualAmount, 0);
    const totalPlanned = budgetItems.reduce((sum, b) => sum + b.plannedAmount, 0);

    const rsvpSummary = {
      attending: guests.filter((g) => g.rsvpStatus === "attending").length,
      declined: guests.filter((g) => g.rsvpStatus === "declined").length,
      pending: guests.filter((g) => g.rsvpStatus === "pending").length,
      total: guests.length,
    };

    return {
      weddingDate: data.weddingDate,
      totalBudget: data.totalBudget,
      totalSpent,
      totalPlanned,
      todoProgress: { completed: completedTodos, total: todos },
      vendorCount: vendors,
      rsvpSummary,
    };
  }),

  updateWeddingData: householdProcedure
    .input(z.object({
      weddingDate: z.date().optional(),
      totalBudget: z.number().positive().optional(),
      venue: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
      return ctx.db.weddingData.update({ where: { id: data.id }, data: input });
    }),

  // ─── Todos ───────────────────────────────────────────────────
  getTodos: householdProcedure.query(async ({ ctx }) => {
    const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
    return ctx.db.todoItem.findMany({
      where: { weddingId: data.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { completedUser: { select: { name: true, image: true } } },
    });
  }),

  createTodo: householdProcedure
    .input(z.object({
      title: z.string().min(1),
      category: z.string().default("general"),
      dueDate: z.date().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
      const count = await ctx.db.todoItem.count({ where: { weddingId: data.id } });
      return ctx.db.todoItem.create({
        data: { ...input, weddingId: data.id, sortOrder: count },
      });
    }),

  toggleTodo: householdProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const todo = await ctx.db.todoItem.findUnique({ where: { id: input.id } });
      if (!todo) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.todoItem.update({
        where: { id: input.id },
        data: {
          completedAt: todo.completedAt ? null : new Date(),
          completedBy: todo.completedAt ? null : ctx.session.user.id,
        },
      });
    }),

  deleteTodo: householdProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.todoItem.delete({ where: { id: input.id } });
    }),

  // ─── Budget ──────────────────────────────────────────────────
  getBudgetItems: householdProcedure.query(async ({ ctx }) => {
    const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
    return ctx.db.budgetItem.findMany({
      where: { weddingId: data.id },
      orderBy: { category: "asc" },
    });
  }),

  createBudgetItem: householdProcedure
    .input(z.object({
      category: z.string().min(1),
      description: z.string().optional(),
      plannedAmount: z.number().min(0),
      actualAmount: z.number().min(0).default(0),
    }))
    .mutation(async ({ ctx, input }) => {
      const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
      return ctx.db.budgetItem.create({ data: { ...input, weddingId: data.id } });
    }),

  updateBudgetItem: householdProcedure
    .input(z.object({
      id: z.string(),
      plannedAmount: z.number().min(0).optional(),
      actualAmount: z.number().min(0).optional(),
      isPaid: z.boolean().optional(),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      return ctx.db.budgetItem.update({ where: { id }, data });
    }),

  deleteBudgetItem: householdProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.budgetItem.delete({ where: { id: input.id } });
    }),

  // ─── Vendors ─────────────────────────────────────────────────
  getVendors: householdProcedure.query(async ({ ctx }) => {
    const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
    return ctx.db.vendor.findMany({
      where: { weddingId: data.id },
      orderBy: { category: "asc" },
    });
  }),

  createVendor: householdProcedure
    .input(z.object({
      name: z.string().min(1),
      category: z.string().min(1),
      contactName: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      website: z.string().optional(),
      totalAmount: z.number().min(0).optional(),
      depositAmount: z.number().min(0).optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
      return ctx.db.vendor.create({ data: { ...input, weddingId: data.id } });
    }),

  updateVendor: householdProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().optional(),
      category: z.string().optional(),
      contactName: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      website: z.string().optional(),
      contractSigned: z.boolean().optional(),
      depositPaid: z.boolean().optional(),
      totalAmount: z.number().min(0).optional(),
      depositAmount: z.number().min(0).optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      return ctx.db.vendor.update({ where: { id }, data });
    }),

  deleteVendor: householdProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.vendor.delete({ where: { id: input.id } });
    }),

  // ─── Guests ──────────────────────────────────────────────────
  getGuests: householdProcedure.query(async ({ ctx }) => {
    const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
    return ctx.db.guest.findMany({
      where: { weddingId: data.id },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    });
  }),

  createGuest: householdProcedure
    .input(z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      side: z.enum(["partner1", "partner2", "both"]).default("both"),
      rsvpStatus: z.enum(["pending", "attending", "declined", "maybe"]).default("pending"),
      plusOne: z.boolean().default(false),
      plusOneName: z.string().optional(),
      dietary: z.string().optional(),
      tableNumber: z.number().int().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const data = await getOrCreateWeddingData(ctx.db, ctx.session.user.householdId!);
      return ctx.db.guest.create({ data: { ...input, weddingId: data.id } });
    }),

  updateGuest: householdProcedure
    .input(z.object({
      id: z.string(),
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      side: z.enum(["partner1", "partner2", "both"]).optional(),
      rsvpStatus: z.enum(["pending", "attending", "declined", "maybe"]).optional(),
      plusOne: z.boolean().optional(),
      plusOneName: z.string().optional(),
      dietary: z.string().optional(),
      tableNumber: z.number().int().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      return ctx.db.guest.update({ where: { id }, data });
    }),

  deleteGuest: householdProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.guest.delete({ where: { id: input.id } });
    }),
});
