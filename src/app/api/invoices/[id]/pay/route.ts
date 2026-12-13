import { NextRequest, NextResponse } from "next/server";
import { InvoiceStatus, Role } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.invoice.findUnique({
      where: { id: params.id },
      include: {
        lease: {
          include: {
            property: { select: { landlordId: true } },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const isOwnerTenant = existing.tenantId === user.id;
    const isOwnerLandlord = existing.lease.property.landlordId === user.id;
    const isAdmin = user.role === Role.ADMIN;

    if (!isOwnerTenant && !isOwnerLandlord && !isAdmin) {
      return NextResponse.json(
        { error: "You do not have permission to pay this invoice" },
        { status: 403 }
      );
    }

    if (existing.status === InvoiceStatus.PAID) {
      return NextResponse.json(
        { error: "This invoice is already paid" },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const paymentMethod =
      typeof body.paymentMethod === "string" && body.paymentMethod.trim()
        ? body.paymentMethod.trim()
        : "M-Pesa";

    const compactMonth = existing.billingMonth.replace("-", "");
    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
    const receiptNumber = `RCPT-${compactMonth}-${suffix}`;

    const invoice = await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        status: InvoiceStatus.PAID,
        paidAt: new Date(),
        paymentMethod,
        receiptNumber,
      },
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

    return NextResponse.json({ invoice });
  } catch (err) {
    console.error("PATCH /api/invoices/[id]/pay error:", err);
    return NextResponse.json(
      { error: "Failed to record invoice payment" },
      { status: 500 }
    );
  }
}
