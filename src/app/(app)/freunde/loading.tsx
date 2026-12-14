import { Bone, HeaderBone, RowsBone, SectionBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBone />
      <SectionBone />
      <RowsBone count={4} media="h-11 w-11 rounded-full" />
      <SectionBone />
      <Bone className="h-28 rounded-3xl" />
    </SkeletonPage>
  );
}
