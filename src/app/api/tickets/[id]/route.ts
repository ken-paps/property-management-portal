import { NextRequest, NextResponse } from "next/server";
import { Role, TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.LANDLORD, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.maintenanceTicket.findUnique({
      where: { id: params.id },
      include: { property: { select: { landlordId: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }
    if (user.role !== Role.ADMIN && existing.property.landlordId !== user.id) {
      return NextResponse.json(
        { error: "You can only update tickets for your own properties" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data: { status?: TicketStatus; resolutionNotes?: string | null } = {};

    if (body.status !== undefined) {
      if (!Object.values(TicketStatus).includes(body.status)) {
        return NextResponse.json(
          { error: "Invalid ticket status" },
          { status: 400 }
        );
      }
      data.status = body.status as TicketStatus;
    }

    if (body.resolutionNotes !== undefined) {
      data.resolutionNotes =
        typeof body.resolutionNotes === "string" &&
        body.resolutionNotes.trim()
          ? body.resolutionNotes.trim()
          : null;
    }

    const ticket = await prisma.maintenanceTicket.update({
      where: { id: existing.id },
      data,
      include: {
        property: {
          select: { id: true, title: true, address: true, city: true },
        },
        tenant: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ ticket });
  } catch (err) {
    console.error("PATCH /api/tickets/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update ticket" },
      { status: 500 }
    );
  }
}
