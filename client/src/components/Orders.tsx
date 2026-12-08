import type { Order } from "../types";
import { rupees, shortDate } from "../format";

interface OrdersProps {
  orders: Order[];
  onShop: () => void;
}

export default function Orders({ orders, onShop }: OrdersProps) {
  if (orders.length === 0) {
    return (
      <section className="panel">
        <h1>No orders yet</h1>
        <p className="muted">
          Your orders will be listed here after you check out.
        </p>
        <button className="btn" onClick={onShop}>
          Browse products
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <h1>Your orders</h1>

      <ul className="orders">
        {orders.map((order) => {
          const paymentMethod =
            order.paymentMethod === "UPI_DEMO"
              ? "UPI Demo"
              : order.paymentMethod === "CARD_DEMO"
                ? "Card Demo"
                : order.paymentMethod === "COD"
                  ? "Cash on Delivery"
                  : "Not recorded";

          const paymentStatus =
            order.paymentStatus === "SUCCESS"
              ? "Success"
              : order.paymentStatus === "PENDING"
                ? "Pending"
                : "Not recorded";

          return (
            <li key={order.id} className="order">
              <div className="order__head">
                <strong>Order {order.id}</strong>
                <span className="muted">{shortDate(order.createdAt)}</span>
                <span className="chip">{order.status.toLowerCase()}</span>
                <strong className="order__total">
                  {rupees(order.total)}
                </strong>
              </div>

              <p>
                <strong>Payment Method:</strong> {paymentMethod}
              </p>

              <p>
                <strong>Payment Status:</strong> {paymentStatus}
              </p>

              <ul className="order__items">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.quantity} × {item.product.name}
                    <span className="muted">
                      {" "}at {rupees(item.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}