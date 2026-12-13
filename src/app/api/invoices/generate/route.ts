import { NextRequest, NextResponse } from "next/server";
import { InvoiceStatus, LeaseStatus, Role } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth([Role.LANDLORD, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const billingMonth =
      typeof body.billingMonth === "string" ? body.billingMonth.trim() : "";

    if (!/^\d{4}-\d{2}$/.test(billingMonth)) {
      return NextResponse.json(
        { error: "billingMonth must be in YYYY-MM format (e.g. 2026-12)" },
        { status: 400 }
      );
    }

    const activeLeases = await prisma.lease.findMany({
      where: {
        status: LeaseStatus.ACTIVE,
        ...(user.role === Role.LANDLORD
          ? { property: { landlordId: user.id } }
          : {}),
      },
      include: {
        invoices: {
          where: { billingMonth },
          select: { id: true },
        },
      },
    });

    const [yearStr, monthStr] = billingMonth.split("-");
    const dueDate = new Date(
      Number.parseInt(yearStr, 10),
      Number.parseInt(monthStr, 10) - 1,
      5
    );

    const createdInvoices = [];
    for (const lease of activeLeases) {
      if (lease.invoices.length > 0) continue;

      const compactMonth = billingMonth.replace("-", "");
      const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
      const invoiceNumber = `INV-${compactMonth}-${suffix}`;

      const inv = await prisma.invoice.create({
        data: {
          invoiceNumber,
          leaseId: lease.id,
          tenantId: lease.tenantId,
          billingMonth,
          amount: lease.monthlyRent,
          currency: lease.currency,
          dueDate,
          status: InvoiceStatus.UNPAID,
        },
      });
      createdInvoices.push(inv);
    }

    return NextResponse.json(
      {
        createdCount: createdInvoices.length,
        billingMonth,
        invoices: createdInvoices,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/invoices/generate error:", err);
    return NextResponse.json(
      { error: "Failed to generate monthly rent invoices" },
      { status: 500 }
    );
  }
}
