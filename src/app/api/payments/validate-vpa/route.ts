import { NextResponse } from "next/server";
import { z } from "zod";
import { validateUpiVpaWithProvider } from "@/lib/payments/upi-gateway";

const vpaSchema = z.object({
  vpa: z.string().min(3).max(120),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = vpaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { validFormat: false, verified: false, reason: "Please enter your UPI ID." },
        { status: 400 }
      );
    }

    const result = await validateUpiVpaWithProvider(parsed.data.vpa);
    return NextResponse.json(result, { status: result.validFormat ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { validFormat: false, verified: false, reason: "VPA validation service error." },
      { status: 500 }
    );
  }
}
