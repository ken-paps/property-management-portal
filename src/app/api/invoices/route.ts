import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const where =
      user.role === Role.TENANT
        ? { tenantId: user.id }
        : user.role === Role.LANDLORD
        ? { lease: { property: { landlordId: user.id } } }
        : {};

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: [{ billingMonth: "desc" }, { createdAt: "desc" }],
      include: {
        lease: {
          include: {
            property: {
              select: { id: true, title: true, address: true, city: true },
            },
          },
        },
        tenant: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ invoices });
  } catch (err) {
    console.error("GET /api/invoices error:", err);
    return NextResponse.json(
      { error: "Failed to load invoices" },
      { status: 500 }
    );
  }
}
