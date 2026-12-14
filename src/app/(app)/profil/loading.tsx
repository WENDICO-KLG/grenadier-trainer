import { Bone, HeaderBone, SectionBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBone />
      <Bone className="h-40 rounded-3xl" />
      <SectionBone />
      <Bone className="h-20 rounded-3xl" />
      <SectionBone />
      <Bone className="h-24 rounded-3xl" />
      <SectionBone />
      <Bone className="h-20 rounded-3xl" />
    </SkeletonPage>
  );
}
