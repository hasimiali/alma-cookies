"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { DataTable, type DataColumn } from "./data-table";
import type { SortingState } from "@tanstack/react-table";

type Page<T> = { items: T[]; total: number; page: number; pages: number };
export function DataList<T>({
  label,
  items = [],
  searchText,
  endpoint,
  revision,
  onUnauthorized,
  hideSearch = false,
  children,
  columns,
}: {
  label: string;
  items?: T[];
  searchText?: (item: T) => string;
  endpoint?: string;
  revision?: unknown;
  onUnauthorized?: () => void;
  hideSearch?: boolean;
  children?: (items: T[]) => ReactNode;
  columns?: DataColumn<T>[];
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [remote, setRemote] = useState<Page<T> | null>(null);
  const [loading, setLoading] = useState(Boolean(endpoint));
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [sorting, setSorting] = useState<SortingState>([]);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      setRemote(null);
      try {
        const params = new URLSearchParams({
          q,
          page: String(page),
          pageSize: String(size),
          sort: sorting[0]?.id ?? "createdAt",
          direction: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : "desc",
        });
        const res = await fetch(
          `${endpoint}${endpoint.includes("?") ? "&" : "?"}${params}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (res.status === 401) onUnauthorized?.();
        if (!res.ok) throw new Error("Daftar gagal dimuat. Silakan coba lagi.");
        const data = await res.json();
        if (!Array.isArray(data.items))
          throw new Error("Format daftar tidak valid. Perbarui backend.");
        if (!controller.signal.aborted) setRemote(data);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Permintaan gagal");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // Callback identity must not restart an in-flight request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, q, page, size, revision, retry, sorting]);
  const filtered = endpoint
    ? []
    : items.filter((item) =>
        (searchText?.(item) ?? JSON.stringify(item))
          .toLocaleLowerCase()
          .includes(q.trim().toLocaleLowerCase()),
      );
  const total = endpoint ? (remote?.total ?? 0) : filtered.length;
  const sort = sorting[0];
  const column = columns?.find((c) => c.id === sort?.id);
  if (!endpoint && sort && column)
    filtered.sort((a, b) => {
      const av = column.value(a),
        bv = column.value(b);
      const result =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), "id", {
              numeric: true,
              sensitivity: "base",
            });
      return sort.desc ? -result : result;
    });
  const pages = endpoint
    ? (remote?.pages ?? 1)
    : Math.max(1, Math.ceil(total / size));
  const current = endpoint ? (remote?.page ?? page) : Math.min(page, pages);
  const visible = endpoint
    ? (remote?.items ?? [])
    : filtered.slice((current - 1) * size, current * size);
  return (
    <div className="admin-data-list" aria-label={label}>
      <div className="admin-filters">
        {!hideSearch && (
          <label>
            Cari {label}
            <input
              type="search"
              maxLength={160}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
                setRemote(null);
              }}
            />
          </label>
        )}
        <label>
          Baris per halaman
          <Dropdown
            label={`Baris per halaman ${label}`}
            value={String(size)}
            onValueChange={(v) => {
              setSize(Number(v));
              setPage(1);
              setRemote(null);
            }}
            options={[10, 20, 50].map((n) => ({
              value: String(n),
              label: String(n),
            }))}
          />
        </label>
      </div>
      {endpoint && loading ? (
        <p role="status">Memuat daftar…</p>
      ) : error ? (
        <p role="alert">
          {error}{" "}
          <button onClick={() => setRetry((n) => n + 1)}>Coba lagi</button>
        </p>
      ) : (
        <>
          <p className="admin-list-count" aria-live="polite">
            {total} hasil · {total ? (current - 1) * size + 1 : 0}–
            {Math.min(current * size, total)}
          </p>
          {visible.length ? (
            columns ? (
              <DataTable
                label={label}
                rows={visible}
                columns={columns}
                sorting={sorting}
                onSortingChange={(next) => {
                  setSorting(next);
                  setPage(1);
                  setRemote(null);
                }}
              />
            ) : (
              children?.(visible)
            )
          ) : (
            <p className="admin-empty">Tidak ada data yang cocok.</p>
          )}
        </>
      )}
      <nav className="admin-pagination" aria-label={`Halaman ${label}`}>
        <button
          disabled={loading || current <= 1}
          onClick={() => {
            setPage(current - 1);
            setRemote(null);
          }}
        >
          Sebelumnya
        </button>
        <span>
          Halaman {current} dari {pages}
        </span>
        <button
          disabled={loading || current >= pages}
          onClick={() => {
            setPage(current + 1);
            setRemote(null);
          }}
        >
          Berikutnya
        </button>
      </nav>
    </div>
  );
}
