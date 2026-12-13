"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CheckCircle2,
  MapPin,
  Maximize2,
  X,
} from "lucide-react";
import { ListingStatus, PropertyType } from "@prisma/client";
import { useAuth } from "@/components/AuthProvider";
import {
  formatMoney,
  LISTING_STATUS_CLASSES,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/format";

interface PropertyDetail {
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
  landlord: {
    id: string;
    name: string;
    email: string;
    phone: string;
    companyName: string | null;
  };
}

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [startDate, setStartDate] = useState("2027-01-01");
  const [endDate, setEndDate] = useState("2027-12-31");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/properties/${params.id}`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Property not found");
        setProperty(data.property);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load property"
        );
      } finally {
        setLoading(false);
      }
    }
    if (params.id) load();
  }, [params.id]);

  const handleRequestLease = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/leases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          propertyId: property?.id,
          startDate,
          endDate,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit inquiry");
      setSubmitted(true);
      setModalOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit inquiry"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">{error || "Not found"}</h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Properties
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all properties
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    LISTING_STATUS_CLASSES[property.listingStatus]
                  }`}
                >
                  {LISTING_STATUS_LABELS[property.listingStatus]}
                </span>
                <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                  {property.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  {property.address}, {property.city}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(property.monthlyRent, property.currency)}
                </p>
                <p className="text-xs text-slate-500">per month</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium dark:bg-slate-800">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                {PROPERTY_TYPE_LABELS[property.propertyType]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium dark:bg-slate-800">
                <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                {property.bedrooms} Bedrooms
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium dark:bg-slate-800">
                <Bath className="h-3.5 w-3.5 text-slate-400" />
                {property.bathrooms} Bathrooms
              </span>
              {property.areaSqFt && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 font-medium dark:bg-slate-800">
                  <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                  {property.areaSqFt} sq ft
                </span>
              )}
            </div>

            <div className="mt-8 space-y-6 border-t border-slate-100 pt-6 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Overview
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {property.description}
                </p>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Amenities &amp; Features
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {property.amenities}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Interested in this property?
            </h2>

            {submitted ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-5 w-5" />
                  Lease Inquiry Sent
                </div>
                <Link
                  href="/dashboard/tenant"
                  className="mt-3 block text-xs font-semibold underline"
                >
                  View in Tenant Portal &rarr;
                </Link>
              </div>
            ) : property.listingStatus !== "AVAILABLE" ? (
              <p className="mt-3 text-sm text-slate-500">
                This unit is currently{" "}
                {LISTING_STATUS_LABELS[property.listingStatus].toLowerCase()}.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Request a lease with your preferred move-in dates.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      router.push(`/login?redirect=/properties/${property.id}`);
                      return;
                    }
                    setModalOpen(true);
                  }}
                  className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {user ? "Request Lease" : "Sign in to Request Lease"}
                </button>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Property Manager
            </h3>
            <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
              {property.landlord.companyName || property.landlord.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {property.landlord.name} &middot; {property.landlord.phone}
            </p>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Request Lease</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRequestLease} className="mt-4 space-y-4">
              {submitError && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {submitError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">
                  Move-in Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">
                  Lease End Date
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">
                  Notes (optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred viewing time or questions..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Submit Lease Request"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
