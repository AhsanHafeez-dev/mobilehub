export default function Loading() {
  return (
    <main className="min-h-screen bg-navy px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-8">
        <div className="h-56 w-full rounded-2xl border border-hairline bg-navy-800 sm:h-72" />
        <div className="h-8 w-56 rounded bg-navy-800" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-96 rounded-2xl border border-hairline bg-navy-800/60"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
