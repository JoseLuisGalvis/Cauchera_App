export function ProductCardSkeleton() {
  return (
    <div className="product-card h-100 d-flex flex-column placeholder-glow" aria-hidden="true">
      <div className="product-thumb-wrap placeholder w-100" />
      <div className="p-3 d-flex flex-column gap-2">
        <span className="placeholder col-4" />
        <span className="placeholder col-9" />
        <span className="placeholder col-6" />
        <span className="placeholder col-5 mt-2 py-2" />
        <span className="placeholder col-12 py-3 rounded" />
      </div>
    </div>
  );
}
