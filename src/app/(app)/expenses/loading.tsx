import { TablePageSkeleton } from "@/components/ui/skeleton";

export default function ExpensesLoading() {
  return <TablePageSkeleton rows={6} cols={5} hasSearch={false} hasSummaryCards={2} actionCount={0} />;
}
