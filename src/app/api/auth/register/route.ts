import { z } from "zod";
import { ok, fail, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

const schema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    fullName: z.string().min(2).max(60).optional(),
    phone: z.string().optional(),
    ageConfirmed: z.literal(true, {
      errorMap: () => ({ message: "You must confirm you are 18 or older" }),
    }),
    referralCode: z.string().optional(),
  })
  .strict();

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());

    const email = body.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ApiError(409, "An account with this email exists");

    let referredById: string | undefined;
    if (body.referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: body.referralCode.trim() },
      });
      if (referrer) referredById = referrer.id;
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(body.password),
        role: "USER",
        ageConfirmedAt: new Date(), // §56 18+ gate enforced here
        referredById,
        profile: {
          create: {
            fullName: body.fullName,
            ...(body.phone ? {} : {}),
          },
        },
        pref: { create: {} },
      },
    });

    await createSession({ sub: user.id, email: user.email, role: "USER" });
    return ok(
      { user: { id: user.id, email: user.email, role: user.role } },
      { status: 201 }
    );
  } catch (e) {
    return fail(e);
  }
}
