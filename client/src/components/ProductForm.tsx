import { useState } from "react";
import type { Product, ProductFormValues } from "../types";

interface ProductFormProps {
  product: Product | null; // null means a new product
  busy: boolean;
  onSubmit: (values: ProductFormValues) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export default function ProductForm({
  product,
  busy,
  onSubmit,
  onCancel,
  onDelete
}: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(Number(product.price)) : "");
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [previewFailed, setPreviewFailed] = useState(false);

  const link = imageUrl.trim();

  return (
    <section className="panel panel--form">
      <h1>{product ? "Edit product" : "Add a product"}</h1>

      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({ name, description, price, stock, imageUrl });
        }}
      >
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={190}
            required
          />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </label>

        <div className="form__row">
          <label>
            Price in rupees
            <input
              type="number"
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>

          <label>
            Stock
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </label>
        </div>

        <label>
          Image link
          <input
            value={imageUrl}
            onChange={(e) => {
              setImageUrl(e.target.value);
              setPreviewFailed(false);
            }}
            maxLength={190}
            placeholder="https://… or /products/laptop.jpg"
          />
          <span className="hint">
            Paste a link to a photo, or a file path such as /products/laptop.jpg.
          </span>
        </label>

        {link && !previewFailed && (
          <img
            className="preview"
            src={link}
            alt="Product preview"
            onError={() => setPreviewFailed(true)}
          />
        )}
        {link && previewFailed && (
          <p className="hint">That image could not be loaded. Check the link.</p>
        )}

        <div className="form__actions">
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save product"}
          </button>
          <button className="btn btn--ghost" type="button" onClick={onCancel}>
            Cancel
          </button>
          {onDelete && (
            <button
              className="btn btn--quiet"
              type="button"
              disabled={busy}
              onClick={onDelete}
            >
              Delete product
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
