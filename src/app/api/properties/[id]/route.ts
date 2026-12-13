import { NextRequest, NextResponse } from "next/server";
import { ListingStatus, PropertyType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const property = await prisma.property.findUnique({
      where: { id: params.id },
      include: {
        landlord: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            companyName: true,
          },
        },
      },
    });

    if (!property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    const user = await getCurrentUser();
    if (
      property.listingStatus === ListingStatus.DRAFT &&
      (!user ||
        (user.role !== Role.ADMIN && user.id !== property.landlordId))
    ) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ property });
  } catch (err) {
    console.error("GET /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load property" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.LANDLORD, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.property.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }
    if (user.role !== Role.ADMIN && existing.landlordId !== user.id) {
      return NextResponse.json(
        { error: "You can only edit your own properties" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body.address === "string" && body.address.trim()) {
      data.address = body.address.trim();
    }
    if (typeof body.city === "string" && body.city.trim()) {
      data.city = body.city.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (typeof body.amenities === "string" && body.amenities.trim()) {
      data.amenities = body.amenities.trim();
    }
    if (Object.values(PropertyType).includes(body.propertyType)) {
      data.propertyType = body.propertyType;
    }
    if (Object.values(ListingStatus).includes(body.listingStatus)) {
      data.listingStatus = body.listingStatus;
    }
    if (body.bedrooms !== undefined) {
      data.bedrooms = Math.max(0, Number.parseInt(String(body.bedrooms), 10) || 0);
    }
    if (body.bathrooms !== undefined) {
      data.bathrooms = Math.max(1, Number.parseInt(String(body.bathrooms), 10) || 1);
    }
    if (body.monthlyRent !== undefined) {
      const rent = Number.parseInt(String(body.monthlyRent), 10);
      if (!Number.isNaN(rent) && rent > 0) data.monthlyRent = rent;
    }

    const property = await prisma.property.update({
      where: { id: params.id },
      data,
      include: {
        _count: { select: { leases: true, tickets: true } },
      },
    });

    return NextResponse.json({ property });
  } catch (err) {
    console.error("PATCH /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update property" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth([Role.LANDLORD, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const existing = await prisma.property.findUnique({
      where: { id: params.id },
      select: { id: true, landlordId: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }
    if (user.role !== Role.ADMIN && existing.landlordId !== user.id) {
      return NextResponse.json(
        { error: "You can only delete your own properties" },
        { status: 403 }
      );
    }

    await prisma.property.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Property deleted" });
  } catch (err) {
    console.error("DELETE /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete property" },
      { status: 500 }
    );
  }
}
