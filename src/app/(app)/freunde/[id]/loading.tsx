import { Bone, RowsBone, SectionBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <Bone className="mb-4 h-11 w-11 rounded-full" />
      <div className="flex flex-col items-center">
        <Bone className="h-[104px] w-[104px] rounded-full" />
        <Bone className="mt-4 h-8 w-40 rounded-full" />
      </div>
      <Bone className="mt-6 h-20 rounded-3xl" />
      <SectionBone />
      <RowsBone count={5} media="h-12 w-12 rounded-xl" />
    </SkeletonPage>
  );
}
