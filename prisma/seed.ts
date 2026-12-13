import {
  InvoiceStatus,
  LeaseStatus,
  ListingStatus,
  PrismaClient,
  PropertyType,
  Role,
  TicketPriority,
  TicketStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Property Management Portal...");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      name: "Wambui Njoroge",
      email: "admin@demo.com",
      phone: "+254700111222",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const landlord = await prisma.user.upsert({
    where: { email: "landlord@demo.com" },
    update: {},
    create: {
      name: "Daniel Kiprop",
      email: "landlord@demo.com",
      phone: "+254722334455",
      passwordHash,
      role: Role.LANDLORD,
      companyName: "Acacia Ridge Properties",
    },
  });

  const tenant = await prisma.user.upsert({
    where: { email: "tenant@demo.com" },
    update: {},
    create: {
      name: "Faith Muthoni",
      email: "tenant@demo.com",
      phone: "+254711998877",
      passwordHash,
      role: Role.TENANT,
    },
  });

  const tenant2 = await prisma.user.upsert({
    where: { email: "kevin.odero@demo.com" },
    update: {},
    create: {
      name: "Kevin Odero",
      email: "kevin.odero@demo.com",
      phone: "+254733556677",
      passwordHash,
      role: Role.TENANT,
    },
  });

  // Reset transactional tables for clean re-seed
  await prisma.invoice.deleteMany({});
  await prisma.maintenanceTicket.deleteMany({});
  await prisma.lease.deleteMany({});
  await prisma.property.deleteMany({});

  const prop1 = await prisma.property.create({
    data: {
      landlordId: landlord.id,
      title: "The Courtyard 2BR Apartment — Westlands",
      propertyType: PropertyType.APARTMENT,
      listingStatus: ListingStatus.OCCUPIED,
      address: "Rhapta Road, Westlands",
      city: "Nairobi",
      bedrooms: 2,
      bathrooms: 2,
      areaSqFt: 1250,
      monthlyRent: 85000,
      currency: "KES",
      description:
        "Bright, modern 2-bedroom apartment with floor-to-ceiling windows, DSQ, backup generator, and 24/7 manned security.",
      amenities: "High-speed fiber, Backup generator, Borehole water, Gym, 2 parking bays",
    },
  });

  const prop2 = await prisma.property.create({
    data: {
      landlordId: landlord.id,
      title: "Kilimani Executive Studio Loft",
      propertyType: PropertyType.STUDIO,
      listingStatus: ListingStatus.AVAILABLE,
      address: "Denis Pritt Road, Kilimani",
      city: "Nairobi",
      bedrooms: 1,
      bathrooms: 1,
      areaSqFt: 620,
      monthlyRent: 48000,
      currency: "KES",
      description:
        "Walkable studio loft ideal for remote professionals, featuring an open-plan kitchen, balcony, and rooftop coworking lounge.",
      amenities: "Rooftop lounge, Fiber internet, CCTV, Elevator, Solar water heating",
    },
  });

  const prop3 = await prisma.property.create({
    data: {
      landlordId: landlord.id,
      title: "Lavington 4BR Garden Townhouse",
      propertyType: PropertyType.TOWNHOUSE,
      listingStatus: ListingStatus.AVAILABLE,
      address: "James Gichuru Road, Lavington",
      city: "Nairobi",
      bedrooms: 4,
      bathrooms: 4,
      areaSqFt: 2800,
      monthlyRent: 165000,
      currency: "KES",
      description:
        "Spacious family townhouse in a gated compound of 8 units with private garden, fitted kitchen, and inverter backup.",
      amenities: "Private garden, DSQ, Electric fence, Inverter backup, 3 parking bays",
    },
  });

  const prop4 = await prisma.property.create({
    data: {
      landlordId: landlord.id,
      title: "Upper Hill Grade-A Office Suite (1,800 sq ft)",
      propertyType: PropertyType.COMMERCIAL,
      listingStatus: ListingStatus.OCCUPIED,
      address: "Hospital Road, Upper Hill",
      city: "Nairobi",
      bedrooms: 0,
      bathrooms: 2,
      areaSqFt: 1800,
      monthlyRent: 210000,
      currency: "KES",
      description:
        "Turnkey commercial office suite with glass boardroom, reception area, and dedicated server closet.",
      amenities: "Backup generator, High-speed lifts, 4 basement parking slots, 24/7 access",
    },
  });

  const prop5 = await prisma.property.create({
    data: {
      landlordId: landlord.id,
      title: "Nyali Coastal 3BR Residence",
      propertyType: PropertyType.HOUSE,
      listingStatus: ListingStatus.AVAILABLE,
      address: "Links Road, Nyali",
      city: "Mombasa",
      bedrooms: 3,
      bathrooms: 3,
      areaSqFt: 2100,
      monthlyRent: 110000,
      currency: "KES",
      description:
        "Airy coastal residence 5 minutes from the beach with shaded verandah, AC in all bedrooms, and swimming pool.",
      amenities: "Swimming pool, Air conditioning, Borehole, Perimeter wall, Parking",
    },
  });

  // Active & Pending Leases
  const activeLease = await prisma.lease.create({
    data: {
      propertyId: prop1.id,
      tenantId: tenant.id,
      startDate: new Date("2026-06-01"),
      endDate: new Date("2027-05-31"),
      monthlyRent: 85000,
      depositAmount: 85000,
      currency: "KES",
      status: LeaseStatus.ACTIVE,
      notes: "12-month standard residential lease. Rent due on the 5th of each month.",
    },
  });

  const commercialLease = await prisma.lease.create({
    data: {
      propertyId: prop4.id,
      tenantId: tenant2.id,
      startDate: new Date("2026-08-01"),
      endDate: new Date("2028-07-31"),
      monthlyRent: 210000,
      depositAmount: 420000,
      currency: "KES",
      status: LeaseStatus.ACTIVE,
      notes: "24-month commercial suite lease.",
    },
  });

  await prisma.lease.create({
    data: {
      propertyId: prop2.id,
      tenantId: tenant.id,
      startDate: new Date("2027-01-01"),
      endDate: new Date("2027-12-31"),
      monthlyRent: 48000,
      depositAmount: 48000,
      currency: "KES",
      status: LeaseStatus.PENDING,
      notes: "Inquiry submitted for January move-in.",
    },
  });

  // Maintenance Tickets
  await prisma.maintenanceTicket.createMany({
    data: [
      {
        propertyId: prop1.id,
        tenantId: tenant.id,
        title: "Kitchen sink mixer tap dripping",
        description:
          "The hot water valve on the kitchen mixer tap drips continuously even when closed tightly.",
        priority: TicketPriority.MEDIUM,
        status: TicketStatus.IN_PROGRESS,
        resolutionNotes: "Plumber scheduled for tomorrow at 10:00 AM.",
      },
      {
        propertyId: prop1.id,
        tenantId: tenant.id,
        title: "Master bedroom balcony lock stiff",
        description: "Sliding door latch needs lubrication or alignment.",
        priority: TicketPriority.LOW,
        status: TicketStatus.RESOLVED,
        resolutionNotes: "Technician adjusted track alignment and lubricated latch.",
      },
      {
        propertyId: prop4.id,
        tenantId: tenant2.id,
        title: "Boardroom AC unit thermostat unresponsive",
        description: "Wall thermostat screen is blank after power changeover.",
        priority: TicketPriority.HIGH,
        status: TicketStatus.OPEN,
        resolutionNotes: null,
      },
    ],
  });

  // Rent Invoices & Receipts
  await prisma.invoice.createMany({
    data: [
      {
        invoiceNumber: "INV-202611-001",
        leaseId: activeLease.id,
        tenantId: tenant.id,
        billingMonth: "2026-11",
        amount: 85000,
        currency: "KES",
        dueDate: new Date("2026-11-05"),
        status: InvoiceStatus.PAID,
        paidAt: new Date("2026-11-03"),
        paymentMethod: "M-Pesa",
        receiptNumber: "RCPT-202611-8421",
      },
      {
        invoiceNumber: "INV-202612-001",
        leaseId: activeLease.id,
        tenantId: tenant.id,
        billingMonth: "2026-12",
        amount: 85000,
        currency: "KES",
        dueDate: new Date("2026-12-05"),
        status: InvoiceStatus.UNPAID,
      },
      {
        invoiceNumber: "INV-202612-002",
        leaseId: commercialLease.id,
        tenantId: tenant2.id,
        billingMonth: "2026-12",
        amount: 210000,
        currency: "KES",
        dueDate: new Date("2026-12-05"),
        status: InvoiceStatus.OVERDUE,
      },
    ],
  });

  console.log("Seed complete:", {
    users: [admin.email, landlord.email, tenant.email, tenant2.email],
    propertiesCount: 5,
  });
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
