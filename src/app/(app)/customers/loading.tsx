import { TablePageSkeleton } from "@/components/ui/skeleton";

export default function CustomersLoading() {
  return <TablePageSkeleton rows={6} cols={5} hasSearch actionCount={1} />;
}
