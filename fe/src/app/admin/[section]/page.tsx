import { notFound } from "next/navigation";
export default async function AdminSection({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (
    ![
      "persediaan",
      "penerimaan",
      "bahan",
      "supplier",
      "satuan",
      "audit",
    ].includes(section)
  )
    notFound();
  return null;
}
