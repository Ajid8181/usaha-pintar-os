import { TablePageSkeleton } from "@/components/ui/skeleton";

export default function StockLoading() {
  return <TablePageSkeleton rows={6} cols={5} hasSearch hasSummaryCards={2} actionCount={0} />;
}
