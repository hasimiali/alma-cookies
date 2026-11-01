"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type OnChangeFn,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";

export type DataColumn<T> = {
  id: string;
  label: string;
  value: (row: T) => string | number;
  cell?: (row: T) => ReactNode;
  numeric?: boolean;
  sortable?: boolean;
};
export function DataTable<T>({
  label,
  rows,
  columns,
  sorting,
  onSortingChange,
}: {
  label: string;
  rows: T[];
  columns: DataColumn<T>[];
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
}) {
  "use no memo";
  const definitions: ColumnDef<T>[] = columns.map((column) => ({
    id: column.id,
    accessorFn: column.value,
    header: column.label,
    enableSorting: column.sortable !== false,
    cell: (context) =>
      column.cell
        ? column.cell(context.row.original)
        : column.value(context.row.original),
  }));
  // Sorting happens before pagination in DataList (or in PostgreSQL).
  // This component explicitly opts out of React Compiler memoization above.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns: definitions,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    state: { sorting },
    onSortingChange,
    enableSortingRemoval: true,
  });
  return (
    <Table aria-label={label}>
      <TableCaption>{label}</TableCaption>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => {
              const column = columns.find((c) => c.id === header.column.id)!;
              const order = header.column.getIsSorted();
              return (
                <TableHead
                  key={header.id}
                  className={column.numeric ? "alma-cell-number" : undefined}
                  aria-sort={
                    order === "asc"
                      ? "ascending"
                      : order === "desc"
                        ? "descending"
                        : undefined
                  }
                >
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="alma-table-sort"
                      onClick={header.column.getToggleSortingHandler()}
                      aria-label={`Urutkan ${column.label}`}
                    >
                      {column.label}
                      <span aria-hidden="true">
                        {order === "asc" ? "↑" : order === "desc" ? "↓" : "↕"}
                      </span>
                    </button>
                  ) : (
                    flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={
                  columns.find((c) => c.id === cell.column.id)?.numeric
                    ? "alma-cell-number"
                    : undefined
                }
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
