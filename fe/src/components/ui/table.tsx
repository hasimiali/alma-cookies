// Adapted from shadcn/ui's MIT-licensed Table registry component.
// https://ui.shadcn.com/docs/components/table
import * as React from "react";

export function Table({
  className = "",
  ...props
}: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="alma-table-container"
      tabIndex={0}
      role="region"
      aria-label={props["aria-label"] ?? "Tabel data"}
    >
      <table
        data-slot="table"
        className={`alma-table ${className}`}
        {...props}
      />
    </div>
  );
}
export function TableHeader(props: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" {...props} />;
}
export function TableBody(props: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" {...props} />;
}
export function TableRow(props: React.ComponentProps<"tr">) {
  return <tr data-slot="table-row" {...props} />;
}
export function TableHead(props: React.ComponentProps<"th">) {
  return <th data-slot="table-head" scope="col" {...props} />;
}
export function TableCell(props: React.ComponentProps<"td">) {
  return <td data-slot="table-cell" {...props} />;
}
export function TableCaption(props: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" {...props} />;
}
