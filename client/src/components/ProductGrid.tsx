import type { Product } from "../types";
import { rupees } from "../format";

interface ProductGridProps {
  products: Product[];
  loading: boolean;
  loggedIn: boolean;
  isAdmin: boolean;
  busyId: number | null;
  onAdd: (productId: number) => void;
  onEdit: (product: Product) => void;
  onLogin: () => void;
}

export default function ProductGrid({
  products,
  loading,
  loggedIn,
  isAdmin,
  busyId,
  onAdd,
  onEdit,
  onLogin
}: ProductGridProps) {
  if (loading) {
    return <p className="muted">Loading products…</p>;
  }

  if (products.length === 0) {
    return <p className="muted">No products match your search.</p>;
  }

  return (
    <ul className="grid">
      {products.map((product) => {
        const soldOut = product.stock < 1;

        return (
          <li key={product.id} className="card">
            <figure className="card__media">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} loading="lazy" />
              ) : (
                <div className="card__fallback" aria-hidden="true">
                  {product.name.charAt(0)}
                </div>
              )}
              <figcaption className="price-tag">{rupees(product.price)}</figcaption>
            </figure>

            <div className="card__body">
              <h3>{product.name}</h3>
              <p className="muted">{product.description}</p>
              <p className={soldOut ? "stock stock--out" : "stock"}>
                {soldOut ? "Out of stock" : `${product.stock} in stock`}
              </p>

              <div className="card__actions">
                {loggedIn ? (
                  <button
                    className="btn"
                    disabled={soldOut || busyId === product.id}
                    onClick={() => onAdd(product.id)}
                  >
                    {busyId === product.id ? "Adding…" : "Add to cart"}
                  </button>
                ) : (
                  <button className="btn btn--ghost" onClick={onLogin}>
                    Log in to buy
                  </button>
                )}

                {isAdmin && (
                  <button
                    className="btn btn--ghost btn--edit"
                    onClick={() => onEdit(product)}
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
