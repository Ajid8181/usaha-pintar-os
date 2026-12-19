import { TablePageSkeleton } from "@/components/ui/skeleton";

export default function SalesLoading() {
  return <TablePageSkeleton rows={7} cols={6} hasSearch actionCount={0} />;
}
