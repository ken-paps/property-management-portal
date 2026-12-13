"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bath,
  BedDouble,
  Building2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  MapPin,
  Maximize2,
  Search,
  X,
} from "lucide-react";
import { ListingStatus, PropertyType } from "@prisma/client";
import {
  formatMoney,
  LISTING_STATUS_CLASSES,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/format";

interface PropertyItem {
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
}

export default function PropertiesBoardPage() {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (city.trim()) params.set("city", city.trim());
      if (propertyType) params.set("propertyType", propertyType);
      if (bedrooms) params.set("bedrooms", bedrooms);
      if (maxPrice) params.set("maxPrice", maxPrice);
      params.set("page", String(page));
      params.set("limit", "9");

      const res = await fetch(`/api/properties?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load properties");
      setProperties(data.properties || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load properties"
      );
    } finally {
      setLoading(false);
    }
  }, [q, city, propertyType, bedrooms, maxPrice, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProperties();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchProperties]);

  const resetFilters = () => {
    setQ("");
    setCity("");
    setPropertyType("");
    setBedrooms("");
    setMaxPrice("");
    setPage(1);
  };

  const hasFilters = Boolean(q || city || propertyType || bedrooms || maxPrice);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-emerald-50/70 via-white to-slate-50 py-12 dark:border-slate-800/80 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-950 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Verified rentals &amp;{" "}
              <span className="text-emerald-600 dark:text-emerald-400">
                modern property
              </span>{" "}
              management
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
              Browse available apartments, townhouses, and commercial spaces—with
              transparent leases, maintenance tracking, and automated rent
              receipts.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              fetchProperties();
            }}
            className="mx-auto mt-8 max-w-4xl rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:flex sm:items-center sm:gap-2"
          >
            <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, neighborhood, or street..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>
            <div className="hidden h-7 w-px bg-slate-200 dark:bg-slate-800 sm:block" />
            <div className="flex flex-1 items-center gap-2.5 border-t border-slate-100 px-3 py-2 dark:border-slate-800 sm:border-t-0">
              <MapPin className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPage(1);
                }}
                placeholder="City (e.g. Nairobi, Mombasa)..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="mt-2 w-full rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 sm:mt-0 sm:w-auto"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          <aside className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  <Filter className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Filters
                </h2>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-5">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Property Type
                </label>
                <div className="mt-2 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPropertyType("");
                      setPage(1);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                      propertyType === ""
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    All Types
                  </button>
                  {(
                    [
                      "APARTMENT",
                      "STUDIO",
                      "TOWNHOUSE",
                      "HOUSE",
                      "COMMERCIAL",
                    ] as const
                  ).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setPropertyType(t);
                        setPage(1);
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                        propertyType === t
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      {PROPERTY_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Min Bedrooms
                </label>
                <div className="mt-2 flex gap-2">
                  {["", "1", "2", "3", "4"].map((b) => (
                    <button
                      key={b || "any"}
                      type="button"
                      onClick={() => {
                        setBedrooms(b);
                        setPage(1);
                      }}
                      className={`flex-1 rounded-lg border py-1.5 text-xs font-medium ${
                        bedrooms === b
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {b ? `${b}+` : "Any"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Max Monthly Rent
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 120000"
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          </aside>

          <div className="lg:col-span-3">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Showing{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {pagination.total}
                </span>{" "}
                {pagination.total === 1 ? "property" : "properties"}
              </p>
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
                <Home className="mx-auto h-10 w-10 text-slate-400" />
                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  No matching properties found
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Try clearing your search or price filters.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {properties.map((prop) => (
                    <Link
                      key={prop.id}
                      href={`/properties/${prop.id}`}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              LISTING_STATUS_CLASSES[prop.listingStatus]
                            }`}
                          >
                            {LISTING_STATUS_LABELS[prop.listingStatus]}
                          </span>
                          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                            {formatMoney(prop.monthlyRent, prop.currency)}
                            <span className="text-xs font-normal text-slate-500">
                              /mo
                            </span>
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-semibold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                          {prop.title}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3.5 w-3.5" />
                          {prop.address}, {prop.city}
                        </p>
                        <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                          {prop.description}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-medium dark:bg-slate-800">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {PROPERTY_TYPE_LABELS[prop.propertyType]}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                          {prop.bedrooms} bd
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Bath className="h-3.5 w-3.5 text-slate-400" />
                          {prop.bathrooms} ba
                        </span>
                        {prop.areaSqFt && (
                          <span className="inline-flex items-center gap-1">
                            <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                            {prop.areaSqFt} sq ft
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </button>
                    <span className="px-3 text-sm text-slate-600 dark:text-slate-400">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
