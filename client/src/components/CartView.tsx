import { useState } from "react";
import type { Cart, PaymentMethod, DemoResult } from "../types";
import { rupees } from "../format";

interface CartViewProps {
  cart: Cart;
  busy: boolean;
  onRemove: (itemId: number) => void;
  onCheckout: (paymentMethod: PaymentMethod, demoResult?: DemoResult) => void;
  onShop: () => void;
}

export default function CartView({
  cart,
  busy,
  onRemove,
  onCheckout,
  onShop
}: CartViewProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI_DEMO");
  const [demoResult, setDemoResult] = useState<DemoResult>("SUCCESS");

  const total = cart.items.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );

  if (cart.items.length === 0) {
    return (
      <section className="panel">
        <h1>Your cart is empty</h1>
        <p className="muted">Pick something from the shop and it will show up here.</p>
        <button className="btn" onClick={onShop}>
          Browse products
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <h1>Your cart</h1>

      <ul className="lines">
        {cart.items.map((item) => (
          <li key={item.id} className="line">
            <div className="line__info">
              <strong>{item.product.name}</strong>
              <span className="muted">
                {item.quantity} × {rupees(item.product.price)}
              </span>
            </div>
            <span className="line__total">
              {rupees(Number(item.product.price) * item.quantity)}
            </span>
            <button
              className="btn btn--quiet"
              disabled={busy}
              onClick={() => onRemove(item.id)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="summary">
        <span>Total</span>
        <strong>{rupees(total)}</strong>
      </div>

      <h2>Choose Payment Method</h2>

      <label>
        <input
          type="radio"
          name="payment"
          value="UPI_DEMO"
          checked={paymentMethod === "UPI_DEMO"}
          onChange={() => setPaymentMethod("UPI_DEMO")}
        />
        UPI Demo
      </label>

      <br />

      <label>
        <input
          type="radio"
          name="payment"
          value="CARD_DEMO"
          checked={paymentMethod === "CARD_DEMO"}
          onChange={() => setPaymentMethod("CARD_DEMO")}
        />
        Card Demo
      </label>

      <br />

      <label>
        <input
          type="radio"
          name="payment"
          value="COD"
          checked={paymentMethod === "COD"}
          onChange={() => setPaymentMethod("COD")}
        />
        Cash on Delivery
      </label>

      {paymentMethod !== "COD" && (
        <div>
          <h3>Demo Payment Result</h3>

          <label>
            <input
              type="radio"
              name="demoResult"
              checked={demoResult === "SUCCESS"}
              onChange={() => setDemoResult("SUCCESS")}
            />
            Simulate Success
          </label>

          <br />

          <label>
            <input
              type="radio"
              name="demoResult"
              checked={demoResult === "FAILURE"}
              onChange={() => setDemoResult("FAILURE")}
            />
            Simulate Failure
          </label>
        </div>
      )}

      <br />

      <button
        className="btn"
        disabled={busy}
        onClick={() =>
          onCheckout(
            paymentMethod,
            paymentMethod === "COD" ? undefined : demoResult
          )
        }
      >
        {busy ? "Processing..." : "Confirm Order"}
      </button>
    </section>
  );
}