import { useEffect, useRef } from "react";
import { createProductCard } from "../../product-card.js";

export default function ProductCard({ product, onAddToCart, onRequestRestock, onToggleWishlist, isWishlisted }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const card = createProductCard(product, { onAddToCart, onRequestRestock, onToggleWishlist, isWishlisted });
    mount.replaceChildren(card);

    return () => mount.replaceChildren();
  }, [product, onAddToCart, onRequestRestock, onToggleWishlist, isWishlisted]);

  return <div className="product-card-mount" ref={mountRef} />;
}
