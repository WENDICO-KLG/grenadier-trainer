import { Bone, HeaderBone, SkeletonPage } from "@/components/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBone />
      <div className="mb-8 grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="h-24 rounded-3xl" />
        ))}
      </div>
      <Bone className="mb-3 h-3 w-24 rounded-full" />
      <Bone className="h-64 rounded-3xl" />
    </SkeletonPage>
  );
}
