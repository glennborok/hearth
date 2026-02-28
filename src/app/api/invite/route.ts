import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/server/db";
import { addDays } from "date-fns";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!session.user.householdId) {
    return NextResponse.json({ error: "No household" }, { status: 403 });
  }

  const { email } = await req.json() as { email: string };
  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  const invite = await db.invite.create({
    data: {
      email,
      householdId: session.user.householdId,
      expiresAt: addDays(new Date(), 7),
    },
  });

  const inviteUrl = `${process.env.NEXTAUTH_URL}/invite/${invite.token}`;

  // TODO: Send email via Resend
  // await resend.emails.send({ to: email, subject: "You're invited to Hearth", ... });

  return NextResponse.json({ inviteUrl, token: invite.token });
}
