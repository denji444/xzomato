"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import Link from "next/link";
import MapPicker from "@/components/MapPicker";
import { useCart } from "@/components/CartProvider";
import { restaurants as sampleRestaurants, menuForRestaurant } from "@/lib/seed-data";
import { RestaurantView } from "@/components/RestaurantCard";

type MenuItem = { _id: string; name: string; description: string; category: string; price: number; isVeg: boolean; isBestseller: boolean; image: string; isAvailable?: boolean };
type Detail = { restaurant: RestaurantView; items: MenuItem[] };
const fallbackItems = ["Recommended", "Starters", "Mains", "Combos", "Beverages", "Desserts"];

function MenuPhoto({ src, name, children }: { src: string; name: string; children: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return <div className="menu-item-side" aria-label={`${name} image`}>
    <span className="menu-image-fallback">✿</span>
    {!failed && <Image src={src} alt={name} fill sizes="118px" unoptimized onError={() => setFailed(true)} className="menu-photo" />}
    {children}
  </div>;
}

export default function RestaurantPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { items: cart, add, setQuantity } = useCart();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellers, setBestsellers] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/restaurants/${slug}`).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Restaurant not found.");
      setDetail(data as Detail);
    }).catch((reason: Error) => {
      setError(reason.message);
      const index = sampleRestaurants.findIndex((restaurant) => restaurant.slug === slug);
      if (index >= 0) setDetail({ restaurant: { ...sampleRestaurants[index], _id: `sample-${index}` } as RestaurantView,
        items: menuForRestaurant(index).map((item, itemIndex) => ({ ...item, _id: `local-${index}-${itemIndex}` })) });
    });
  }, [slug]);

  const visibleItems = useMemo(() => detail?.items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())
    && (!vegOnly || item.isVeg) && (!bestsellers || item.isBestseller)) ?? [], [detail, search, vegOnly, bestsellers]);
  if (!detail) return <main className="container page-head"><p>{error || "Finding the menu..."}</p></main>;
  const restaurant = detail.restaurant;
  const cartRestaurantItems = cart.filter((item) => item.restaurantSlug === restaurant.slug);
  const cartCount = cartRestaurantItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartRestaurantItems.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const categories = [...new Set(detail.items.map((item) => item.category))];

  return <>
    <section className="restaurant-hero"><div className="container restaurant-detail-head">
      <div><div className="breadcrumbs"><Link href="/">Home</Link> / {restaurant.location.city} / {restaurant.name}</div>
        <span className="eyebrow">{restaurant.location.area} · {restaurant.location.city}</span><h1>{restaurant.name}</h1>
        <p>{restaurant.cuisines.join(", ")} · {restaurant.location.address}</p><p style={{ marginTop: 6 }}>{restaurant.description}</p>
        <div className="detail-stats"><span className="detail-stat"><strong><span className="rating-pill">{restaurant.rating.toFixed(1)} ★</span></strong>{restaurant.reviewCount.toLocaleString()} ratings</span><span className="detail-stat"><strong>{restaurant.deliveryTimeMins} min</strong>Delivery time</span><span className="detail-stat"><strong>Rs. {restaurant.costForTwo.toLocaleString()}</strong>Cost for two</span><span className="detail-stat"><strong>{restaurant.isOpen ? "Open now" : "Closed"}</strong>{restaurant.offerText}</span></div>
      </div>
      <div className="mini-map"><MapPicker lat={restaurant.location.lat} lng={restaurant.location.lng} onChange={() => {}} label="Restaurant location preview" interactive={false} markers={[{ id: restaurant.slug, lat: restaurant.location.lat, lng: restaurant.location.lng, label: restaurant.name, detail: restaurant.location.area, kind: "restaurant" }]} zoom={14} /></div>
    </div></section>
    <main className="container menu-layout">
      <aside className="menu-sidebar"><h3>MENU</h3>{fallbackItems.map((category) => <a href={`#${category}`} key={category}>{category}</a>)}</aside>
      <section>
        <div className="menu-tools"><input className="input" placeholder="Search in menu" value={search} onChange={(event) => setSearch(event.target.value)} /><label className="toggle-label"><input type="checkbox" checked={vegOnly} onChange={(event) => setVegOnly(event.target.checked)} /> Veg only</label><label className="toggle-label"><input type="checkbox" checked={bestsellers} onChange={(event) => setBestsellers(event.target.checked)} /> Bestseller</label></div>
        {categories.map((category) => {
          const categoryItems = visibleItems.filter((item) => item.category === category);
          if (!categoryItems.length) return null;
          return <div className="menu-section" id={category} key={category}><h2>{category} <span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>({categoryItems.length})</span></h2>
            {categoryItems.map((item) => {
              const quantity = cart.find((entry) => entry.id === item._id)?.quantity ?? 0;
              return <article className="menu-item" key={item._id}><div className="menu-item-copy">
                {item.isBestseller && <span className="bestseller">✦ Bestseller</span>}<h3><span className={`veg-mark ${item.isVeg ? "" : "nonveg"}`} />{item.name}</h3>
                <p>{item.description}</p><span className="menu-price">Rs. {item.price.toLocaleString()}</span>
              </div><MenuPhoto src={item.image} name={item.name}>
                <div className="add-stepper">{quantity > 0 ? <><button aria-label={`Remove one ${item.name}`} onClick={() => setQuantity(item._id, quantity - 1)}>−</button><span>{quantity}</span><button aria-label={`Add one ${item.name}`} onClick={() => setQuantity(item._id, quantity + 1)}>+</button></> : <button onClick={() => add({ id: item._id, restaurantId: restaurant._id || "", restaurantName: restaurant.name, restaurantSlug: restaurant.slug, name: item.name, price: item.price, image: item.image })}>ADD</button>}</div>
              </MenuPhoto>
              </article>;
            })}
          </div>;
        })}
      </section>
    </main>
    {cartCount > 0 && <Link href="/checkout" className="cart-bar"><span>{cartCount} item{cartCount === 1 ? "" : "s"} added<small>Rs. {subtotal.toLocaleString()} subtotal</small></span><span>View cart →</span></Link>}
  </>;
}
