import { createTRPCRouter, householdProcedure, protectedProcedure } from "@/server/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { plaidClient } from "@/lib/plaid";
import { encrypt, decrypt } from "@/lib/encryption";
import { Products, CountryCode } from "plaid";

export const financesRouter = createTRPCRouter({
  // Create Plaid link token for current user
  createLinkToken: protectedProcedure.mutation(async ({ ctx }) => {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: ctx.session.user.id },
      client_name: "Hearth",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
    });
    return { linkToken: response.data.link_token };
  }),

  // Exchange public token for access token
  exchangeToken: protectedProcedure
    .input(
      z.object({
        publicToken: z.string(),
        institutionName: z.string().optional(),
        institutionId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const response = await plaidClient.itemPublicTokenExchange({
        public_token: input.publicToken,
      });

      const encryptedToken = encrypt(response.data.access_token);

      const plaidItem = await ctx.db.plaidItem.create({
        data: {
          userId: ctx.session.user.id,
          accessToken: encryptedToken,
          itemId: response.data.item_id,
          institutionName: input.institutionName,
          institutionId: input.institutionId,
        },
      });

      return { itemId: plaidItem.id };
    }),

  // Get all accounts for the household
  getAccounts: householdProcedure.query(async ({ ctx }) => {
    const members = await ctx.db.user.findMany({
      where: { householdId: ctx.session.user.householdId! },
      select: { id: true, name: true },
    });

    const memberIds = members.map((m) => m.id);

    const items = await ctx.db.plaidItem.findMany({
      where: { userId: { in: memberIds } },
      include: { accounts: true },
    });

    return items.map((item) => ({
      ...item,
      accessToken: undefined, // never expose
      owner: members.find((m) => m.id === item.userId),
    }));
  }),

  // Sync accounts and balances for a Plaid item
  syncAccounts: protectedProcedure
    .input(z.object({ plaidItemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.plaidItem.findFirst({
        where: { id: input.plaidItemId, userId: ctx.session.user.id },
      });

      if (!item) throw new TRPCError({ code: "NOT_FOUND" });

      const accessToken = decrypt(item.accessToken);
      const response = await plaidClient.accountsGet({ access_token: accessToken });

      const upserts = response.data.accounts.map((account) =>
        ctx.db.plaidAccount.upsert({
          where: { accountId: account.account_id },
          update: {
            currentBalance: account.balances.current ?? undefined,
            availableBalance: account.balances.available ?? undefined,
            limitBalance: account.balances.limit ?? undefined,
          },
          create: {
            plaidItemId: item.id,
            accountId: account.account_id,
            name: account.name,
            officialName: account.official_name ?? undefined,
            type: account.type,
            subtype: account.subtype ?? undefined,
            mask: account.mask ?? undefined,
            currentBalance: account.balances.current ?? undefined,
            availableBalance: account.balances.available ?? undefined,
            limitBalance: account.balances.limit ?? undefined,
            isoCurrencyCode: account.balances.iso_currency_code ?? undefined,
          },
        })
      );

      await ctx.db.$transaction(upserts);

      await ctx.db.plaidItem.update({
        where: { id: item.id },
        data: { lastSynced: new Date() },
      });

      return { synced: response.data.accounts.length };
    }),

  // Get net worth for the household
  getNetWorth: householdProcedure.query(async ({ ctx }) => {
    const members = await ctx.db.user.findMany({
      where: { householdId: ctx.session.user.householdId! },
      select: { id: true },
    });

    const memberIds = members.map((m) => m.id);

    const accounts = await ctx.db.plaidAccount.findMany({
      where: { plaidItem: { userId: { in: memberIds } } },
    });

    const assets = accounts
      .filter((a) => ["depository", "investment"].includes(a.type))
      .reduce((sum, a) => sum + (a.currentBalance ?? 0), 0);

    const liabilities = accounts
      .filter((a) => ["credit", "loan"].includes(a.type))
      .reduce((sum, a) => sum + (a.currentBalance ?? 0), 0);

    return {
      assets,
      liabilities,
      netWorth: assets - liabilities,
      accounts,
    };
  }),

  // Get recent transactions
  getTransactions: householdProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const members = await ctx.db.user.findMany({
        where: { householdId: ctx.session.user.householdId! },
        select: { id: true },
      });

      const memberIds = members.map((m) => m.id);

      const transactions = await ctx.db.transaction.findMany({
        where: { plaidAccount: { plaidItem: { userId: { in: memberIds } } } },
        orderBy: { date: "desc" },
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        include: { plaidAccount: { include: { plaidItem: true } } },
      });

      let nextCursor: string | undefined;
      if (transactions.length > input.limit) {
        const next = transactions.pop();
        nextCursor = next?.id;
      }

      return { transactions, nextCursor };
    }),
});
