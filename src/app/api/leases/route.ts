import { NextRequest, NextResponse } from "next/server";
import { LeaseStatus, ListingStatus, Role } from "@prisma/client";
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

    const leases = await prisma.lease.findMany({
      where,
      orderBy: { createdAt: "desc" },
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
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({ leases });
  } catch (err) {
    console.error("GET /api/leases error:", err);
    return NextResponse.json(
      { error: "Failed to load leases" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const propertyId =
      typeof body.propertyId === "string" ? body.propertyId : "";
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const notes =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;

    if (
      !propertyId ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return NextResponse.json(
        { error: "Valid propertyId, startDate, and endDate are required" },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });
    if (!property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    let tenantId = user.id;
    let status: LeaseStatus = LeaseStatus.PENDING;

    if (user.role === Role.LANDLORD || user.role === Role.ADMIN) {
      if (user.role === Role.LANDLORD && property.landlordId !== user.id) {
        return NextResponse.json(
          { error: "You can only create leases for your own properties" },
          { status: 403 }
        );
      }
      const tenantEmail =
        typeof body.tenantEmail === "string"
          ? body.tenantEmail.trim().toLowerCase()
          : "";
      if (!tenantEmail) {
        return NextResponse.json(
          { error: "Tenant email is required" },
          { status: 400 }
        );
      }
      const tenant = await prisma.user.findUnique({
        where: { email: tenantEmail },
      });
      if (!tenant) {
        return NextResponse.json(
          { error: `No user found with email ${tenantEmail}` },
          { status: 404 }
        );
      }
      tenantId = tenant.id;
      status =
        body.status === LeaseStatus.ACTIVE
          ? LeaseStatus.ACTIVE
          : LeaseStatus.PENDING;
    }

    const monthlyRent =
      body.monthlyRent && Number(body.monthlyRent) > 0
        ? Number(body.monthlyRent)
        : property.monthlyRent;
    const depositAmount =
      body.depositAmount !== undefined && Number(body.depositAmount) >= 0
        ? Number(body.depositAmount)
        : monthlyRent;

    const lease = await prisma.$transaction(async (tx) => {
      const created = await tx.lease.create({
        data: {
          propertyId: property.id,
          tenantId,
          startDate,
          endDate,
          monthlyRent,
          depositAmount,
          currency: property.currency,
          status,
          notes,
        },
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
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      if (status === LeaseStatus.ACTIVE) {
        await tx.property.update({
          where: { id: property.id },
          data: { listingStatus: ListingStatus.OCCUPIED },
        });
      }

      return created;
    });

    return NextResponse.json({ lease }, { status: 201 });
  } catch (err) {
    console.error("POST /api/leases error:", err);
    return NextResponse.json(
      { error: "Failed to create lease" },
      { status: 500 }
    );
  }
}
