import type { User } from "../types";

export type View = "shop" | "cart" | "orders" | "login" | "register";

interface HeaderProps {
  view: View;
  user: User | null;
  cartCount: number;
  onNavigate: (view: View) => void;
  onLogout: () => void;
}

export default function Header({
  view,
  user,
  cartCount,
  onNavigate,
  onLogout
}: HeaderProps) {
  const linkClass = (target: View) =>
    view === target ? "nav__link is-active" : "nav__link";

  const current = (target: View) => (view === target ? "page" : undefined);

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <button className="brand" onClick={() => onNavigate("shop")}>
          ShopSphere
        </button>

        <nav className="nav" aria-label="Main">
          <button
            className={linkClass("shop")}
            aria-current={current("shop")}
            onClick={() => onNavigate("shop")}
          >
            Shop
          </button>

          {user ? (
            <>
              <button
                className={linkClass("orders")}
                aria-current={current("orders")}
                onClick={() => onNavigate("orders")}
              >
                Orders
              </button>
              <button
                className={linkClass("cart")}
                aria-current={current("cart")}
                onClick={() => onNavigate("cart")}
              >
                Cart
                {cartCount > 0 && (
                  <span className="badge" aria-label={`${cartCount} items`}>
                    {cartCount}
                  </span>
                )}
              </button>
              <span className="nav__user">{user.name.split(" ")[0]}</span>
              <button className="nav__link" onClick={onLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                className={linkClass("login")}
                aria-current={current("login")}
                onClick={() => onNavigate("login")}
              >
                Log in
              </button>
              <button
                className={linkClass("register")}
                aria-current={current("register")}
                onClick={() => onNavigate("register")}
              >
                Create account
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
