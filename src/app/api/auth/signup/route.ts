import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

const signupSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  inviteToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, inviteToken } = signupSchema.parse(body);

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let householdId: string | undefined;

    if (inviteToken) {
      const invite = await db.invite.findUnique({
        where: { token: inviteToken },
      });

      if (invite && !invite.usedAt && invite.expiresAt > new Date()) {
        householdId = invite.householdId;
      }
    }

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        householdId,
      },
    });

    // If joining via invite, mark it used
    if (inviteToken && householdId) {
      await db.invite.updateMany({
        where: { token: inviteToken },
        data: { usedAt: new Date() },
      });
    }

    // If first user (no household), create one
    if (!householdId) {
      const household = await db.household.create({
        data: { name: "Our Home" },
      });
      await db.user.update({
        where: { id: user.id },
        data: { householdId: household.id },
      });

      // Seed wedding data for new household
      await db.weddingData.create({
        data: {
          householdId: household.id,
          weddingDate: new Date("2026-05-24"),
          totalBudget: 100000,
        },
      });
    }

    return NextResponse.json({ id: user.id, email: user.email });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
