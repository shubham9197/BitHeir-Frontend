export function WarningBanner({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
      <div className="mb-2 font-semibold">Assumptions and data warnings</div>
      <ul className="list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
