"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  FileText,
  Plus,
  Receipt,
  Save,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  InvoiceStatus,
  LeaseStatus,
  ListingStatus,
  PropertyType,
  TicketPriority,
  TicketStatus,
} from "@prisma/client";
import { useAuth } from "@/components/AuthProvider";
import {
  formatDate,
  formatMoney,
  INVOICE_STATUS_CLASSES,
  LEASE_STATUS_CLASSES,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  TICKET_STATUS_CLASSES,
} from "@/lib/format";

interface LandlordProperty {
  id: string;
  title: string;
  propertyType: PropertyType;
  listingStatus: ListingStatus;
  address: string;
  city: string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number | null;
  monthlyRent: number;
  currency: string;
  description: string;
  amenities: string;
}

interface LandlordLease {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  currency: string;
  status: LeaseStatus;
  property: { id: string; title: string };
  tenant: { name: string; email: string; phone: string };
}

interface LandlordTicket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  resolutionNotes: string | null;
  createdAt: string;
  property: { title: string };
  tenant: { name: string; email: string };
}

interface LandlordInvoice {
  id: string;
  invoiceNumber: string;
  billingMonth: string;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  paymentMethod: string | null;
  receiptNumber: string | null;
  lease: { property: { title: string } };
  tenant: { name: string; email: string };
}

export default function LandlordDashboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<
    "properties" | "leases" | "tickets" | "invoices"
  >("properties");
  const [properties, setProperties] = useState<LandlordProperty[]>([]);
  const [leases, setLeases] = useState<LandlordLease[]>([]);
  const [tickets, setTickets] = useState<LandlordTicket[]>([]);
  const [invoices, setInvoices] = useState<LandlordInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Property Modal
  const [propModal, setPropModal] = useState(false);
  const [propForm, setPropForm] = useState({
    title: "",
    propertyType: "APARTMENT" as PropertyType,
    address: "",
    city: "Nairobi",
    bedrooms: "2",
    bathrooms: "2",
    areaSqFt: "1100",
    monthlyRent: "",
    currency: "KES",
    description: "",
    amenities: "",
  });

  // Add Lease Modal
  const [leaseModal, setLeaseModal] = useState(false);
  const [leaseForm, setLeaseForm] = useState({
    propertyId: "",
    tenantEmail: "tenant@demo.com",
    startDate: "2027-01-01",
    endDate: "2027-12-31",
    monthlyRent: "",
    status: "ACTIVE" as LeaseStatus,
  });

  // Ticket notes draft
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savedTicketId, setSavedTicketId] = useState<string | null>(null);

  // Invoice generation
  const [billingMonth, setBillingMonth] = useState("2027-01");
  const [genMessage, setGenMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, lRes, tRes, iRes] = await Promise.all([
        fetch("/api/properties?mine=true&limit=50", { credentials: "include" }),
        fetch("/api/leases", { credentials: "include" }),
        fetch("/api/tickets", { credentials: "include" }),
        fetch("/api/invoices", { credentials: "include" }),
      ]);
      const [pData, lData, tData, iData] = await Promise.all([
        pRes.json(),
        lRes.json(),
        tRes.json(),
        iRes.json(),
      ]);
      const props: LandlordProperty[] = pData.properties || [];
      setProperties(props);
      setLeases(lData.leases || []);
      const tks: LandlordTicket[] = tData.tickets || [];
      setTickets(tks);
      const draft: Record<string, string> = {};
      for (const t of tks) draft[t.id] = t.resolutionNotes || "";
      setNotesDraft(draft);
      setInvoices(iData.invoices || []);
      if (props[0]) {
        setLeaseForm((f) => ({
          ...f,
          propertyId: f.propertyId || props[0].id,
          monthlyRent: f.monthlyRent || String(props[0].monthlyRent),
        }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(propForm),
    });
    if (res.ok) {
      setPropModal(false);
      await loadAll();
    }
  };

  const handlePropertyStatus = async (id: string, listingStatus: ListingStatus) => {
    await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ listingStatus }),
    });
    setProperties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, listingStatus } : p))
    );
  };

  const handleDeleteProperty = async (id: string) => {
    if (!window.confirm("Delete this property and its associated records?")) return;
    const res = await fetch(`/api/properties/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) await loadAll();
  };

  const handleCreateLease = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/leases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(leaseForm),
    });
    if (res.ok) {
      setLeaseModal(false);
      await loadAll();
    }
  };

  const handleLeaseStatus = async (id: string, status: LeaseStatus) => {
    await fetch(`/api/leases/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const handleUpdateTicket = async (id: string, status?: TicketStatus) => {
    const res = await fetch(`/api/tickets/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...(status ? { status } : {}),
        resolutionNotes: notesDraft[id] ?? "",
      }),
    });
    if (res.ok) {
      setSavedTicketId(id);
      setTimeout(() => setSavedTicketId(null), 2000);
      await loadAll();
    }
  };

  const handleGenerateInvoices = async () => {
    setGenMessage(null);
    const res = await fetch("/api/invoices/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ billingMonth }),
    });
    const data = await res.json();
    if (res.ok) {
      setGenMessage(
        `Generated ${data.createdCount} invoice(s) for ${data.billingMonth}.`
      );
      await loadAll();
    } else {
      setGenMessage(data.error || "Failed to generate invoices");
    }
  };

  const handleMarkInvoicePaid = async (id: string) => {
    const res = await fetch(`/api/invoices/${id}/pay`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ paymentMethod: "Bank Transfer" }),
    });
    if (res.ok) await loadAll();
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  const occupiedCount = properties.filter(
    (p) => p.listingStatus === "OCCUPIED"
  ).length;
  const occupancyRate = properties.length
    ? Math.round((occupiedCount / properties.length) * 100)
    : 0;
  const openTicketsCount = tickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS"
  ).length;
  const collectedRent = invoices
    .filter((i) => i.status === "PAID")
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Landlord &amp; Property Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage properties, occupancy, leases, maintenance, and monthly rent
            billing.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setLeaseModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
          >
            <FileText className="h-4 w-4" />
            New Lease
          </button>
          <button
            type="button"
            onClick={() => setPropModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add Property
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Properties
          </p>
          <p className="mt-2 text-2xl font-bold">{properties.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Occupancy Rate
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {occupancyRate}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Open Tickets
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {openTicketsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Rent Collected
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {formatMoney(collectedRent, "KES")}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            { id: "properties", label: "Properties", icon: Building2 },
            { id: "leases", label: "Leases", icon: FileText },
            { id: "tickets", label: "Maintenance", icon: Wrench },
            { id: "invoices", label: "Invoices & Receipts", icon: Receipt },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
                active
                  ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Properties Tab */}
      {tab === "properties" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
              <tr>
                <th className="px-6 py-4">Property</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Monthly Rent</th>
                <th className="px-6 py-4">Occupancy Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {properties.map((p) => (
                <tr key={p.id}>
                  <td className="px-6 py-4">
                    <Link
                      href={`/properties/${p.id}`}
                      className="font-semibold hover:text-emerald-600"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {p.address}, {p.city}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-xs">
                    {PROPERTY_TYPE_LABELS[p.propertyType]}
                  </td>
                  <td className="px-6 py-4 font-semibold text-emerald-600">
                    {formatMoney(p.monthlyRent, p.currency)}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={p.listingStatus}
                      onChange={(e) =>
                        handlePropertyStatus(
                          p.id,
                          e.target.value as ListingStatus
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                    >
                      {(
                        ["AVAILABLE", "OCCUPIED", "MAINTENANCE", "DRAFT"] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {LISTING_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteProperty(p.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Leases Tab */}
      {tab === "leases" && (
        <div className="mt-6 space-y-4">
          {leases.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <h3 className="font-semibold">{l.property.title}</h3>
                <p className="text-xs text-slate-500">
                  Tenant: {l.tenant.name} ({l.tenant.email}) &middot;{" "}
                  {formatDate(l.startDate)} &ndash; {formatDate(l.endDate)}{" "}
                  &middot; {formatMoney(l.monthlyRent, l.currency)}/mo
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    LEASE_STATUS_CLASSES[l.status]
                  }`}
                >
                  {l.status}
                </span>
                <select
                  value={l.status}
                  onChange={(e) =>
                    handleLeaseStatus(l.id, e.target.value as LeaseStatus)
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                >
                  {(["PENDING", "ACTIVE", "ENDED", "CANCELLED"] as const).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Maintenance Tab */}
      {tab === "tickets" && (
        <div className="mt-6 space-y-4">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{t.title}</h3>
                  <p className="text-xs text-slate-500">
                    {t.property.title} &middot; Tenant: {t.tenant.name} &middot;
                    Priority: {t.priority}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      TICKET_STATUS_CLASSES[t.status]
                    }`}
                  >
                    {t.status.replace("_", " ")}
                  </span>
                  <select
                    value={t.status}
                    onChange={(e) =>
                      handleUpdateTicket(t.id, e.target.value as TicketStatus)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                  >
                    {(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const).map(
                      (st) => (
                        <option key={st} value={st}>
                          {st.replace("_", " ")}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {t.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={notesDraft[t.id] ?? ""}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({
                      ...prev,
                      [t.id]: e.target.value,
                    }))
                  }
                  placeholder="Add resolution notes..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => handleUpdateTicket(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-emerald-600"
                >
                  {savedTicketId === t.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      Save Note
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Invoices Tab */}
      {tab === "invoices" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-semibold">Billing Month:</label>
              <input
                type="month"
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={handleGenerateInvoices}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Generate Monthly Invoices
              </button>
            </div>
            {genMessage && (
              <span className="text-xs font-semibold text-emerald-600">
                {genMessage}
              </span>
            )}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                <tr>
                  <th className="px-6 py-4">Invoice</th>
                  <th className="px-6 py-4">Tenant / Property</th>
                  <th className="px-6 py-4">Month</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status / Receipt</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-4 font-semibold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <p className="font-semibold">{inv.tenant.name}</p>
                      <p className="text-slate-500">
                        {inv.lease.property.title}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs">{inv.billingMonth}</td>
                    <td className="px-6 py-4 font-semibold">
                      {formatMoney(inv.amount, inv.currency)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          INVOICE_STATUS_CLASSES[inv.status]
                        }`}
                      >
                        {inv.status}
                      </span>
                      {inv.receiptNumber && (
                        <p className="mt-1 text-[11px] text-emerald-600">
                          {inv.receiptNumber}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {inv.status !== "PAID" && (
                        <button
                          type="button"
                          onClick={() => handleMarkInvoicePaid(inv.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Property Modal */}
      {propModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-lg font-bold">Add New Property</h2>
              <button type="button" onClick={() => setPropModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateProperty} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Property Title"
                value={propForm.title}
                onChange={(e) =>
                  setPropForm((f) => ({ ...f, title: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={propForm.propertyType}
                  onChange={(e) =>
                    setPropForm((f) => ({
                      ...f,
                      propertyType: e.target.value as PropertyType,
                    }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {(
                    [
                      "APARTMENT",
                      "STUDIO",
                      "TOWNHOUSE",
                      "HOUSE",
                      "COMMERCIAL",
                    ] as const
                  ).map((t) => (
                    <option key={t} value={t}>
                      {PROPERTY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  placeholder="Monthly Rent (KES)"
                  value={propForm.monthlyRent}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, monthlyRent: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Street Address"
                  value={propForm.address}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, address: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={propForm.city}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, city: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  placeholder="Bedrooms"
                  value={propForm.bedrooms}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, bedrooms: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="number"
                  placeholder="Bathrooms"
                  value={propForm.bathrooms}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, bathrooms: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="number"
                  placeholder="Area (sq ft)"
                  value={propForm.areaSqFt}
                  onChange={(e) =>
                    setPropForm((f) => ({ ...f, areaSqFt: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Description"
                value={propForm.description}
                onChange={(e) =>
                  setPropForm((f) => ({ ...f, description: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                required
                placeholder="Amenities (comma separated)"
                value={propForm.amenities}
                onChange={(e) =>
                  setPropForm((f) => ({ ...f, amenities: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Publish Property
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Lease Modal */}
      {leaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-lg font-bold">Create Lease</h2>
              <button type="button" onClick={() => setLeaseModal(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateLease} className="space-y-3">
              <select
                value={leaseForm.propertyId}
                onChange={(e) =>
                  setLeaseForm((f) => ({ ...f, propertyId: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <input
                type="email"
                required
                placeholder="Tenant Email (e.g. tenant@demo.com)"
                value={leaseForm.tenantEmail}
                onChange={(e) =>
                  setLeaseForm((f) => ({ ...f, tenantEmail: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={leaseForm.startDate}
                  onChange={(e) =>
                    setLeaseForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="date"
                  required
                  value={leaseForm.endDate}
                  onChange={(e) =>
                    setLeaseForm((f) => ({ ...f, endDate: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <input
                type="number"
                required
                placeholder="Monthly Rent"
                value={leaseForm.monthlyRent}
                onChange={(e) =>
                  setLeaseForm((f) => ({ ...f, monthlyRent: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Create Active Lease
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
