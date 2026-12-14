import { Bone, SectionBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Bone className="-mx-5 -mt-6 aspect-square" />
      <Bone className="relative -mt-6 h-8 w-48 rounded-full" />
      <div className="mt-3 flex gap-2">
        <Bone className="h-6 w-20 rounded-full" />
        <Bone className="h-6 w-24 rounded-full" />
      </div>
      <SectionBone />
      <Bone className="h-28 rounded-3xl" />
      <SectionBone />
      <Bone className="h-48 rounded-3xl" />
    </SkeletonPage>
  );
}
