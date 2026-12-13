"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Home,
  Receipt,
  Wrench,
} from "lucide-react";
import {
  InvoiceStatus,
  LeaseStatus,
  TicketPriority,
  TicketStatus,
} from "@prisma/client";
import { useAuth } from "@/components/AuthProvider";
import {
  formatDate,
  formatMoney,
  INVOICE_STATUS_CLASSES,
  LEASE_STATUS_CLASSES,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_CLASSES,
} from "@/lib/format";

interface TenantLease {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  currency: string;
  status: LeaseStatus;
  notes: string | null;
  property: {
    id: string;
    title: string;
    address: string;
    city: string;
  };
}

interface TenantTicket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  resolutionNotes: string | null;
  createdAt: string;
  property: {
    id: string;
    title: string;
  };
}

interface TenantInvoice {
  id: string;
  invoiceNumber: string;
  billingMonth: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: InvoiceStatus;
  paidAt: string | null;
  paymentMethod: string | null;
  receiptNumber: string | null;
  lease: {
    property: {
      title: string;
    };
  };
}

export default function TenantDashboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<"leases" | "tickets" | "invoices">("leases");
  const [leases, setLeases] = useState<TenantLease[]>([]);
  const [tickets, setTickets] = useState<TenantTicket[]>([]);
  const [invoices, setInvoices] = useState<TenantInvoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Ticket form
  const [ticketPropertyId, setTicketPropertyId] = useState("");
  const [ticketTitle, setTicketTitle] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");
  const [ticketPriority, setTicketPriority] =
    useState<TicketPriority>("MEDIUM");
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Payment
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState("M-Pesa");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, tRes, iRes] = await Promise.all([
        fetch("/api/leases", { credentials: "include" }),
        fetch("/api/tickets", { credentials: "include" }),
        fetch("/api/invoices", { credentials: "include" }),
      ]);
      const [lData, tData, iData] = await Promise.all([
        lRes.json(),
        tRes.json(),
        iRes.json(),
      ]);
      const loadedLeases: TenantLease[] = lData.leases || [];
      setLeases(loadedLeases);
      setTickets(tData.tickets || []);
      setInvoices(iData.invoices || []);
      const active =
        loadedLeases.find((l) => l.status === "ACTIVE") || loadedLeases[0];
      if (active) setTicketPropertyId(active.property.id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketPropertyId) return;
    setSubmittingTicket(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          propertyId: ticketPropertyId,
          title: ticketTitle,
          description: ticketDesc,
          priority: ticketPriority,
        }),
      });
      if (res.ok) {
        setTicketTitle("");
        setTicketDesc("");
        await loadAll();
      }
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handlePayInvoice = async (invoiceId: string) => {
    setPayingId(invoiceId);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/pay`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ paymentMethod: payMethod }),
      });
      if (res.ok) {
        await loadAll();
      }
    } finally {
      setPayingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  const activeLeases = leases.filter((l) => l.status === "ACTIVE");
  const unpaidInvoices = invoices.filter((i) => i.status !== "PAID");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Tenant Portal</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your lease, submit maintenance requests, and pay rent
            invoices.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Home className="h-4 w-4" />
          Browse Properties
        </Link>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Active Leases
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {activeLeases.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Maintenance Tickets
          </p>
          <p className="mt-2 text-2xl font-bold">{tickets.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Unpaid Invoices
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {unpaidInvoices.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            { id: "leases", label: "My Leases", icon: FileText },
            { id: "tickets", label: "Maintenance Tickets", icon: Wrench },
            { id: "invoices", label: "Rent & Receipts", icon: Receipt },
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

      {/* Leases */}
      {tab === "leases" && (
        <div className="mt-6 space-y-4">
          {leases.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              No leases found. Browse available properties to request a lease.
            </div>
          ) : (
            leases.map((lease) => (
              <div
                key={lease.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/properties/${lease.property.id}`}
                      className="text-lg font-semibold hover:text-emerald-600"
                    >
                      {lease.property.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      {lease.property.address}, {lease.property.city}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      LEASE_STATUS_CLASSES[lease.status]
                    }`}
                  >
                    {lease.status}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  <span>
                    Term: {formatDate(lease.startDate)} &ndash;{" "}
                    {formatDate(lease.endDate)}
                  </span>
                  <span>
                    Monthly Rent:{" "}
                    <strong>
                      {formatMoney(lease.monthlyRent, lease.currency)}
                    </strong>
                  </span>
                  <span>
                    Deposit: {formatMoney(lease.depositAmount, lease.currency)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Maintenance Tickets */}
      {tab === "tickets" && (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-1">
            <h2 className="text-base font-semibold">Submit New Ticket</h2>
            {leases.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                You need an active or pending lease to submit a ticket.
              </p>
            ) : (
              <form onSubmit={handleSubmitTicket} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Property
                  </label>
                  <select
                    value={ticketPropertyId}
                    onChange={(e) => setTicketPropertyId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {leases.map((l) => (
                      <option key={l.id} value={l.property.id}>
                        {l.property.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Issue Title
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketTitle}
                    onChange={(e) => setTicketTitle(e.target.value)}
                    placeholder="e.g. Leaking bathroom pipe"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Priority
                  </label>
                  <select
                    value={ticketPriority}
                    onChange={(e) =>
                      setTicketPriority(e.target.value as TicketPriority)
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {(["LOW", "MEDIUM", "HIGH", "URGENT"] as const).map((p) => (
                      <option key={p} value={p}>
                        {TICKET_PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={ticketDesc}
                    onChange={(e) => setTicketDesc(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingTicket}
                  className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submittingTicket ? "Submitting..." : "Submit Ticket"}
                </button>
              </form>
            )}
          </div>

          <div className="space-y-4 lg:col-span-2">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{t.title}</h3>
                    <p className="text-xs text-slate-500">
                      {t.property.title} &middot; Priority: {t.priority} &middot;{" "}
                      {formatDate(t.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      TICKET_STATUS_CLASSES[t.status]
                    }`}
                  >
                    {t.status.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  {t.description}
                </p>
                {t.resolutionNotes && (
                  <p className="mt-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    Manager note: {t.resolutionNotes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invoices & Receipts */}
      {tab === "invoices" && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-end gap-2">
            <label className="text-xs font-semibold text-slate-500">
              Payment Method:
            </label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="M-Pesa">M-Pesa</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                <tr>
                  <th className="px-6 py-4">Invoice</th>
                  <th className="px-6 py-4">Property</th>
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
                    <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-300">
                      {inv.lease.property.title}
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
                        <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          {inv.receiptNumber} ({inv.paymentMethod})
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {inv.status === "PAID" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" />
                          Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={payingId === inv.id}
                          onClick={() => handlePayInvoice(inv.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          {payingId === inv.id ? "Paying..." : "Pay Now"}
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
    </div>
  );
}
