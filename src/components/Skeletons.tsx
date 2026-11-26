export function HomeCategoriesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6" aria-hidden="true">
      {[1, 2, 3, 4].map((idx) => (
        <div
          key={idx}
          className="bg-[#FAF4E9] border border-[#B88A3D]/25 rounded-[10px] overflow-hidden animate-pulse"
        >
          <div className="aspect-[16/10] bg-[#E8DCC6]" />
          <div className="p-3 sm:p-5 space-y-2">
            <div className="h-5 w-2/3 rounded bg-[#E4D5BA]" />
            <div className="h-3 w-full rounded bg-[#EDE2CE]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[#FAF4E9] border border-[#B88A3D]/25 rounded-[10px] overflow-hidden flex flex-col animate-pulse"
        >
          <div className="aspect-[4/3] bg-[#E8DCC6]" />
          <div className="p-3 sm:p-5 space-y-3">
            <div className="h-5 w-3/4 rounded bg-[#E4D5BA]" />
            <div className="h-3 w-1/2 rounded bg-[#EDE2CE]" />
            <div className="pt-2 flex justify-between items-center">
              <div className="h-6 w-24 rounded bg-[#E4D5BA]" />
              <div className="h-8 w-20 rounded-[8px] bg-[#E4D5BA]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AssortmentBuilderSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-pulse" aria-hidden="true">
      <div className="h-36 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/25" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="h-32 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/25" />
          <div className="h-56 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/25" />
        </div>
        <div className="lg:col-span-4 h-80 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/25" />
      </div>
    </div>
  );
}

export function PageRouteSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-pulse" aria-hidden="true">
      <div className="h-32 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/25" />
      <CatalogGridSkeleton count={4} />
    </div>
  );
}
