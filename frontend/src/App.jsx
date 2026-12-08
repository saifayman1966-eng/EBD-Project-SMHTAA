
import { useCallback, useEffect, useState } from "react";
import ProductList from "./components/ProductList.jsx";
import PerfumeFinder from "./components/PerfumeFinder.jsx";
import ShoppingBag from "./components/ShoppingBag.jsx";
import ProductReviews from "./components/ProductReviews.jsx";
import Wishlist from "./components/Wishlist.jsx";
import Orders from "./components/Orders.jsx";
import "./auth.css";

const AUTH_API = "http://localhost:3000/api/auth";
const CART_API = "http://localhost:3000/api/cart";
const WISHLIST_API = "http://localhost:3000/api/wishlist";
const RESTOCK_API = "http://localhost:3000/api/restock-requests";

async function requestCart(token, path = "", method = "GET", body) {
  const response = await fetch(`${CART_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Shopping bag request failed.");
  return data;
}

async function requestWishlist(token, path = "", method = "GET", body) {
  const response = await fetch(`${WISHLIST_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Wishlist request failed.");
  return data;
}

export default function App() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [token, setToken] = useState(
    () => localStorage.getItem("mystaToken") || ""
  );

  const [latestOrderId, setLatestOrderId] = useState("");
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [cartLoading, setCartLoading] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState(false);

  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState("");
  const [wishlistError, setWishlistError] = useState(false);

  useEffect(() => {
    if (!token) {
      setCart({ items: [], subtotal: 0 });
      setCartLoading(false);
      return undefined;
    }

    let cancelled = false;
    setCartLoading(true);

    requestCart(token)
      .then((data) => {
        if (!cancelled) setCart(data.cart);
      })
      .catch((error) => {
        if (!cancelled) {
          setCartMessage(error.message || "Could not load your shopping bag.");
          setCartError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setCartLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) {
      setWishlist([]);
      setWishlistLoading(false);
      return undefined;
    }

    let cancelled = false;
    setWishlistLoading(true);

    requestWishlist(token)
      .then((data) => {
        if (!cancelled) setWishlist(data.products || []);
      })
      .catch((error) => {
        if (!cancelled) {
          setWishlistMessage(error.message || "Could not load your wishlist.");
          setWishlistError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setWishlistLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const runCartAction = useCallback(async (path, method, body, successMessage) => {
    if (!token) {
      setCartError(true);
      setCartMessage("Log in to add perfumes to your bag.");
      return null;
    }

    setCartBusy(true);
    setCartError(false);
    setCartMessage("");

    try {
      const data = await requestCart(token, path, method, body);
      setCart(data.cart);
      setCartMessage(data.message || successMessage);
      return data.order || null;
    } catch (error) {
      setCartError(true);
      setCartMessage(error.message || "Shopping bag request failed.");
      return null;
    } finally {
      setCartBusy(false);
    }
  }, [token]);

  const handleAddToCart = useCallback((productId) => {
    return runCartAction(
      "/items",
      "POST",
      { productId, quantity: 1 },
      "Perfume added to your bag."
    );
  }, [runCartAction]);

  const handleQuantityChange = useCallback((productId, quantity) => {
    return runCartAction(
      `/items/${productId}`,
      "PATCH",
      { quantity },
      "Bag quantity updated."
    );
  }, [runCartAction]);

  const handleRemoveFromCart = useCallback((productId) => {
    return runCartAction(
      `/items/${productId}`,
      "DELETE",
      undefined,
      "Perfume removed from your bag."
    );
  }, [runCartAction]);

  const handleCheckout = useCallback(async (deliveryDetails) => {
    const order = await runCartAction(
      "/checkout",
      "POST",
      deliveryDetails,
      "Your order has been placed."
    );
    if (order) setLatestOrderId(order.id);
    return order;
  }, [runCartAction]);

  const handleToggleWishlist = useCallback(async (productId) => {
    if (!token) {
      setWishlistError(true);
      setWishlistMessage("Log in to save perfumes to your wishlist.");
      return;
    }

    const isSaved = wishlist.some(
      (product) => String(product.id) === String(productId)
    );

    setWishlistError(false);
    setWishlistMessage("");

    try {
      const data = await requestWishlist(
        token,
        isSaved ? `/items/${productId}` : "/items",
        isSaved ? "DELETE" : "POST",
        isSaved ? undefined : { productId }
      );

      setWishlist(data.products || []);
      setWishlistMessage(
        isSaved
          ? "Perfume removed from your wishlist."
          : "Perfume saved to your wishlist."
      );
    } catch (error) {
      setWishlistError(true);
      setWishlistMessage(error.message || "Wishlist request failed.");
    }
  }, [token, wishlist]);

  const handleRemoveFromWishlist = useCallback(async (productId) => {
    if (!token) return;

    setWishlistError(false);
    setWishlistMessage("");

    try {
      const data = await requestWishlist(
        token,
        `/items/${productId}`,
        "DELETE"
      );

      setWishlist(data.products || []);
      setWishlistMessage("Perfume removed from your wishlist.");
    } catch (error) {
      setWishlistError(true);
      setWishlistMessage(error.message || "Could not remove this perfume.");
    }
  }, [token]);

  // Submit a restock notification request
  const handleRequestRestock = useCallback(async (productId) => {
    const customerEmail = window.prompt(
      "Enter your email to be notified when this perfume is back in stock:"
    );

    if (!customerEmail || !customerEmail.trim()) return;

    try {
      const response = await fetch(RESTOCK_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          email: customerEmail.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your request.");
      }

      window.alert(
        data.message || "Your restock notification request has been saved."
      );
    } catch (error) {
      window.alert(error.message || "Could not submit your restock request.");
    }
  }, []);

  const cartCount = cart.items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    const endpoint = mode === "register" ? "register" : "login";

    const details =
      mode === "register"
        ? { name, email, password }
        : { email, password };

    try {
      const response = await fetch(`${AUTH_API}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "The request failed.");
      }

      localStorage.setItem("mystaToken", data.token);
      setToken(data.token);

      setMessage(
        mode === "register"
          ? "Your account was created."
          : "You are logged in."
      );
    } catch (error) {
      setIsError(true);
      setMessage(error.message || "Could not connect to the server.");
    }
  }

  function logOut() {
    localStorage.removeItem("mystaToken");
    setToken("");
    setMessage("");
    setPassword("");
  }

  return (
    <>
      <section className="auth-section">
        <h2>My Mysta Account</h2>

        {token ? (
          <>
            <p>You are logged in.</p>

            <a className="account-bag-link" href="#shopping-bag">
              Shopping bag ({cartCount})
            </a>

            <a className="account-bag-link" href="#wishlist">
              Wishlist ({wishlist.length})
            </a>

            <button type="button" onClick={logOut}>
              Log out
            </button>
          </>
        ) : (
          <>
            <h3>{mode === "register" ? "Create an account" : "Log in"}</h3>

            <form onSubmit={handleSubmit}>
              {mode === "register" && (
                <label>
                  Name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
              )}

              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>

              <button type="submit">
                {mode === "register" ? "Create account" : "Log in"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setMessage("");
              }}
            >
              {mode === "register"
                ? "Already have an account? Log in"
                : "New to Mysta? Create an account"}
            </button>
          </>
        )}

        {message && (
          <p role="status" style={{ color: isError ? "red" : "green" }}>
            {message}
          </p>
        )}
      </section>

      {token ? (
        <PerfumeFinder token={token} onAddToCart={handleAddToCart} />
      ) : (
        <section className="auth-section">
          <h2>Find your fragrance</h2>
          <p>
            Log in to take the scent questionnaire and save your preferences.
          </p>
        </section>
      )}

      <ProductList
        onAddToCart={handleAddToCart}
        onRequestRestock={handleRequestRestock}
        onToggleWishlist={handleToggleWishlist}
        wishlistIds={wishlist.map((product) => String(product.id))}
      />

      <ProductReviews token={token} />

      <Wishlist
        token={token}
        products={wishlist}
        loading={wishlistLoading}
        message={wishlistMessage}
        isError={wishlistError}
        onRemove={handleRemoveFromWishlist}
      />

      <ShoppingBag
        token={token}
        cart={cart}
        loading={cartLoading}
        busy={cartBusy}
        message={cartMessage}
        isError={cartError}
        onQuantityChange={handleQuantityChange}
        onRemove={handleRemoveFromCart}
        onCheckout={handleCheckout}
      />
      {token && <Orders key={token} token={token} latestOrderId={latestOrderId} />}
    </>
  );
}
