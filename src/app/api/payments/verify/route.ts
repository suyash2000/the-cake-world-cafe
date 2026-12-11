import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndCaptureWithGateway } from "@/lib/payments/upi-gateway";

const verifySchema = z.object({
  gatewayOrderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1),
  signature: z.string().min(10),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { verified: false, error: "Missing payment signature verification parameters." },
        { status: 400 }
      );
    }

    const result = await verifyAndCaptureWithGateway(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment verification failed.";
    return NextResponse.json({ verified: false, error: message }, { status: 400 });
  }
}
