import { TablePageSkeleton } from "@/components/ui/skeleton";

export default function ProductsLoading() {
  return <TablePageSkeleton rows={7} cols={6} hasSearch actionCount={1} />;
}
