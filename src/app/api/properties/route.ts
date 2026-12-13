import { NextRequest, NextResponse } from "next/server";
import { ListingStatus, Prisma, PropertyType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const q = searchParams.get("q")?.trim() || "";
    const city = searchParams.get("city")?.trim() || "";
    const propertyType = searchParams.get("propertyType")?.trim() || "";
    const bedroomsParam = searchParams.get("bedrooms");
    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");
    const mine = searchParams.get("mine") === "true";

    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1
    );
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "9", 10) || 9)
    );
    const skip = (page - 1) * limit;

    const where: Prisma.PropertyWhereInput = {};

    if (mine) {
      const user = await getCurrentUser();
      if (
        !user ||
        (user.role !== Role.LANDLORD && user.role !== Role.ADMIN)
      ) {
        return NextResponse.json(
          { error: "Landlord or Admin authentication required" },
          { status: 403 }
        );
      }
      if (user.role === Role.LANDLORD) {
        where.landlordId = user.id;
      }
    } else {
      where.listingStatus = {
        in: [ListingStatus.AVAILABLE, ListingStatus.OCCUPIED],
      };
    }

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { address: { contains: q } },
        { city: { contains: q } },
        { description: { contains: q } },
      ];
    }

    if (city) {
      where.city = { contains: city };
    }

    if (
      propertyType &&
      Object.values(PropertyType).includes(propertyType as PropertyType)
    ) {
      where.propertyType = propertyType as PropertyType;
    }

    if (bedroomsParam) {
      const beds = Number.parseInt(bedroomsParam, 10);
      if (!Number.isNaN(beds) && beds > 0) {
        where.bedrooms = { gte: beds };
      }
    }

    if (minPriceParam) {
      const minVal = Number.parseInt(minPriceParam, 10);
      if (!Number.isNaN(minVal) && minVal > 0) {
        where.monthlyRent = {
          ...(typeof where.monthlyRent === "object" ? where.monthlyRent : {}),
          gte: minVal,
        };
      }
    }

    if (maxPriceParam) {
      const maxVal = Number.parseInt(maxPriceParam, 10);
      if (!Number.isNaN(maxVal) && maxVal > 0) {
        where.monthlyRent = {
          ...(typeof where.monthlyRent === "object" ? where.monthlyRent : {}),
          lte: maxVal,
        };
      }
    }

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          landlord: {
            select: {
              id: true,
              name: true,
              companyName: true,
            },
          },
          _count: {
            select: { leases: true, tickets: true },
          },
        },
      }),
      prisma.property.count({ where }),
    ]);

    return NextResponse.json({
      properties,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("GET /api/properties error:", err);
    return NextResponse.json(
      { error: "Failed to load properties" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth([Role.LANDLORD, Role.ADMIN]);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const amenities =
      typeof body.amenities === "string" ? body.amenities.trim() : "";
    const propertyType = Object.values(PropertyType).includes(body.propertyType)
      ? (body.propertyType as PropertyType)
      : PropertyType.APARTMENT;
    const listingStatus = Object.values(ListingStatus).includes(
      body.listingStatus
    )
      ? (body.listingStatus as ListingStatus)
      : ListingStatus.AVAILABLE;
    const bedrooms = Math.max(0, Number.parseInt(String(body.bedrooms ?? 1), 10) || 0);
    const bathrooms = Math.max(1, Number.parseInt(String(body.bathrooms ?? 1), 10) || 1);
    const areaSqFt = body.areaSqFt
      ? Number.parseInt(String(body.areaSqFt), 10)
      : null;
    const monthlyRent = Number.parseInt(String(body.monthlyRent ?? 0), 10);
    const currency =
      typeof body.currency === "string" && body.currency.trim()
        ? body.currency.trim().toUpperCase().slice(0, 6)
        : "KES";

    if (
      !title ||
      !address ||
      !city ||
      !description ||
      !amenities ||
      Number.isNaN(monthlyRent) ||
      monthlyRent <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Title, address, city, description, amenities, and positive monthly rent are required",
        },
        { status: 400 }
      );
    }

    const property = await prisma.property.create({
      data: {
        landlordId: user.id,
        title,
        propertyType,
        listingStatus,
        address,
        city,
        bedrooms,
        bathrooms,
        areaSqFt: areaSqFt && !Number.isNaN(areaSqFt) ? areaSqFt : null,
        monthlyRent,
        currency,
        description,
        amenities,
      },
      include: {
        _count: { select: { leases: true, tickets: true } },
      },
    });

    return NextResponse.json({ property }, { status: 201 });
  } catch (err) {
    console.error("POST /api/properties error:", err);
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
