import { NextRequest, NextResponse } from "next/server";
import { LeaseStatus, ListingStatus, Role } from "@prisma/client";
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

    const existing = await prisma.lease.findUnique({
      where: { id: params.id },
      include: { property: { select: { landlordId: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Lease not found" }, { status: 404 });
    }
    if (user.role !== Role.ADMIN && existing.property.landlordId !== user.id) {
      return NextResponse.json(
        { error: "You can only update leases for your own properties" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const nextStatus = body.status as LeaseStatus;
    if (!Object.values(LeaseStatus).includes(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid lease status" },
        { status: 400 }
      );
    }

    const lease = await prisma.$transaction(async (tx) => {
      const updated = await tx.lease.update({
        where: { id: existing.id },
        data: { status: nextStatus },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              address: true,
              city: true,
              propertyType: true,
              listingStatus: true,
            },
          },
          tenant: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });

      if (nextStatus === LeaseStatus.ACTIVE) {
        await tx.property.update({
          where: { id: existing.propertyId },
          data: { listingStatus: ListingStatus.OCCUPIED },
        });
      } else if (
        nextStatus === LeaseStatus.ENDED ||
        nextStatus === LeaseStatus.CANCELLED
      ) {
        await tx.property.update({
          where: { id: existing.propertyId },
          data: { listingStatus: ListingStatus.AVAILABLE },
        });
      }

      return updated;
    });

    return NextResponse.json({ lease });
  } catch (err) {
    console.error("PATCH /api/leases/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update lease" },
      { status: 500 }
    );
  }
}
