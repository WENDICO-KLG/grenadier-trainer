import { HeaderBone, RowsBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBone />
      <RowsBone count={5} media="h-20 w-20 rounded-2xl" />
    </SkeletonPage>
  );
}
