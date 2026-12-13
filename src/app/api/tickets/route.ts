import { NextRequest, NextResponse } from "next/server";
import { Role, TicketPriority } from "@prisma/client";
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
        ? { property: { landlordId: user.id } }
        : {};

    const tickets = await prisma.maintenanceTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        property: {
          select: { id: true, title: true, address: true, city: true },
        },
        tenant: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ tickets });
  } catch (err) {
    console.error("GET /api/tickets error:", err);
    return NextResponse.json(
      { error: "Failed to load maintenance tickets" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth([Role.TENANT, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const propertyId =
      typeof body.propertyId === "string" ? body.propertyId : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const priority = Object.values(TicketPriority).includes(body.priority)
      ? (body.priority as TicketPriority)
      : TicketPriority.MEDIUM;

    if (!propertyId || !title || !description) {
      return NextResponse.json(
        { error: "Property, title, and description are required" },
        { status: 400 }
      );
    }

    const ticket = await prisma.maintenanceTicket.create({
      data: {
        propertyId,
        tenantId: user.id,
        title,
        description,
        priority,
      },
      include: {
        property: {
          select: { id: true, title: true, address: true, city: true },
        },
        tenant: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/tickets error:", err);
    return NextResponse.json(
      { error: "Failed to submit maintenance ticket" },
      { status: 500 }
    );
  }
}
