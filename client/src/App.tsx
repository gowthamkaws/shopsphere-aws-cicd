import { useCallback, useEffect, useState } from "react";
import "./App.css";
import Header from "./components/Header";
import type { View } from "./components/Header";
import ProductGrid from "./components/ProductGrid";
import CartView from "./components/CartView";
import Orders from "./components/Orders";
import AuthForm from "./components/AuthForm";
import ProductForm from "./components/ProductForm";
import type {
  Cart,
  Credentials,
  Order,
  Product,
  ProductFormValues,
  User,
  PaymentMethod,
  DemoResult
} from "./types";
import {
  api,
  clearSession,
  errorMessage,
  getStoredUser,
  isUnauthorized,
  saveSession
} from "./services/api";

interface Notice {
  kind: "ok" | "error";
  text: string;
}

export default function App() {
  const [view, setView] = useState<View>("shop");
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [cart, setCart] = useState<Cart>({ items: [] });
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // null = not editing, "new" = adding a product, a Product = editing it
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setCart({ items: [] });
    setOrders([]);
    setEditing(null);
    setView("shop");
  }, []);

  // One place to handle failed requests, including an expired login
  const handleError = useCallback(
    (err: unknown, fallback: string) => {
      if (isUnauthorized(err)) {
        logout();
        setView("login");
        setNotice({ kind: "error", text: "Your session ended. Log in again." });
        return;
      }

      setNotice({ kind: "error", text: errorMessage(err, fallback) });
    },
    [logout]
  );

  const refreshCart = useCallback(async () => {
    try {
      const res = await api.get<Cart>("/cart");
      setCart({ items: res.data.items ?? [] });
    } catch (err) {
      handleError(err, "Could not load your cart.");
    }
  }, [handleError]);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await api.get<Order[]>("/orders");
      setOrders(res.data);
    } catch (err) {
      handleError(err, "Could not load your orders.");
    }
  }, [handleError]);

  // Load (and search) products. The short delay avoids a request on every keystroke.
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(
      async () => {
        try {
          const res = await api.get<Product[]>("/products", {
            params: { search: search.trim() || undefined }
          });
          if (!cancelled) setProducts(res.data);
        } catch (err) {
          if (!cancelled) {
            setNotice({
              kind: "error",
              text: errorMessage(err, "Could not load products. Is the API running?")
            });
          }
        } finally {
          if (!cancelled) setLoadingProducts(false);
        }
      },
      search ? 300 : 0
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, reloadKey]);

  // Load the cart once we know who is logged in
  useEffect(() => {
    if (user) {
      void refreshCart();
    }
  }, [user, refreshCart]);

  // Notices disappear on their own
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  function navigate(target: View) {
    setNotice(null);
    setEditing(null);

    if ((target === "cart" || target === "orders") && !user) {
      setView("login");
      return;
    }

    setView(target);

    if (target === "cart") void refreshCart();
    if (target === "orders") void refreshOrders();
  }

  async function handleLogin({ email, password }: Credentials) {
    setBusy(true);
    try {
      const res = await api.post<{ token: string; user: User }>("/auth/login", {
        email,
        password
      });
      saveSession(res.data.token, res.data.user);
      setUser(res.data.user);
      setView("shop");
      setNotice({ kind: "ok", text: `Welcome back, ${res.data.user.name}.` });
    } catch (err) {
      setNotice({
        kind: "error",
        text: errorMessage(err, "Could not log in. Check your email and password.")
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister({ name, email, password }: Credentials) {
    setBusy(true);
    try {
      await api.post("/auth/register", { name, email, password });
      setView("login");
      setNotice({ kind: "ok", text: "Account created. Log in to continue." });
    } catch (err) {
      setNotice({
        kind: "error",
        text: errorMessage(err, "Could not create the account.")
      });
    } finally {
      setBusy(false);
    }
  }

  async function addToCart(productId: number) {
    if (!user) {
      navigate("login");
      return;
    }

    setAddingId(productId);
    try {
      await api.post("/cart", { productId, quantity: 1 });
      await refreshCart();
      setNotice({ kind: "ok", text: "Added to your cart." });
    } catch (err) {
      handleError(err, "Could not add this item to your cart.");
    } finally {
      setAddingId(null);
    }
  }

  async function removeItem(itemId: number) {
    try {
      await api.delete(`/cart/${itemId}`);
      await refreshCart();
    } catch (err) {
      handleError(err, "Could not remove this item.");
    }
  }

 async function placeOrder(
  paymentMethod: PaymentMethod,
  demoResult?: DemoResult
) {
  setBusy(true);

  try {
    const res = await api.post<{ order: Order }>("/orders", {
      paymentMethod,
      demoResult
    });

    await refreshCart();
    await refreshOrders();
    setReloadKey((key) => key + 1);
    setView("orders");

    setNotice({
      kind: "ok",
      text: `Order ${res.data.order.id} placed successfully.`
    });
  } catch (err) {
    handleError(err, "Could not place the order.");
  } finally {
    setBusy(false);
  }
}

  async function saveProduct(values: ProductFormValues) {
    setBusy(true);
    try {
      if (editing && editing !== "new") {
        await api.put(`/products/${editing.id}`, values);
        setNotice({ kind: "ok", text: "Product updated." });
      } else {
        await api.post("/products", values);
        setNotice({ kind: "ok", text: "Product added." });
      }
      setEditing(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      handleError(err, "Could not save the product.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(productId: number) {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;

    setBusy(true);
    try {
      await api.delete(`/products/${productId}`);
      setEditing(null);
      setReloadKey((key) => key + 1);
      setNotice({ kind: "ok", text: "Product deleted." });
    } catch (err) {
      handleError(err, "Could not delete the product.");
    } finally {
      setBusy(false);
    }
  }

  const isAdmin = user?.role === "ADMIN";
  const editingProduct = editing && editing !== "new" ? editing : null;
  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app">
      <Header
        view={view}
        user={user}
        cartCount={cartCount}
        onNavigate={navigate}
        onLogout={logout}
      />

      <main className="page">
        {notice && (
          <div className={`notice notice--${notice.kind}`} role="status">
            <span>{notice.text}</span>
            <button aria-label="Dismiss message" onClick={() => setNotice(null)}>
              ×
            </button>
          </div>
        )}

        {view === "shop" && editing !== null && (
          <ProductForm
            key={editingProduct ? editingProduct.id : "new"}
            product={editingProduct}
            busy={busy}
            onSubmit={saveProduct}
            onCancel={() => setEditing(null)}
            onDelete={
              editingProduct ? () => deleteProduct(editingProduct.id) : undefined
            }
          />
        )}

        {view === "shop" && editing === null && (
          <>
            <section className="intro">
              <div className="intro__row">
                <div>
                  <h1>Gear for your desk</h1>
                  <p className="muted">
                    Laptops, keyboards, mice and headphones.
                    {user ? "" : " Log in to start a cart."}
                  </p>
                </div>

                {isAdmin && (
                  <button className="btn btn--add" onClick={() => setEditing("new")}>
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </svg>
                    Add product
                  </button>
                )}
              </div>

              <label className="search">
                <span className="sr-only">Search products</span>
                <input
                  type="search"
                  placeholder="Search products"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </section>

            <ProductGrid
              products={products}
              loading={loadingProducts}
              loggedIn={Boolean(user)}
              isAdmin={isAdmin}
              busyId={addingId}
              onAdd={addToCart}
              onEdit={setEditing}
              onLogin={() => navigate("login")}
            />
          </>
        )}

        {view === "cart" && user && (
          <CartView
            cart={cart}
            busy={busy}
            onRemove={removeItem}
            onCheckout={placeOrder}
            onShop={() => navigate("shop")}
          />
        )}

        {view === "orders" && user && (
          <Orders orders={orders} onShop={() => navigate("shop")} />
        )}

        {view === "login" && (
          <AuthForm
            mode="login"
            busy={busy}
            onSubmit={handleLogin}
            onSwitch={() => navigate("register")}
          />
        )}

        {view === "register" && (
          <AuthForm
            mode="register"
            busy={busy}
            onSubmit={handleRegister}
            onSwitch={() => navigate("login")}
          />
        )}
      </main>

      <footer className="footer">Demo store: no real payments or deliveries.</footer>
    </div>
  );
}
