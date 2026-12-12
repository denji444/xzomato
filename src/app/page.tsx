"use client";

import { useEffect, useMemo, useState } from "react";
import { LocateFixed, MapPin, Search } from "lucide-react";
import RestaurantCard, { RestaurantView } from "@/components/RestaurantCard";
import { restaurants as sampleRestaurants, menuForRestaurant } from "@/lib/seed-data";
import MapPicker from "@/components/MapPicker";

const categories = [["🍛", "Biryani"], ["🍔", "Burgers"], ["🍕", "Pizza"], ["🔥", "Karahi / BBQ"], ["🥡", "Chinese"], ["🍰", "Desserts"], ["🥗", "Healthy"]];
const zones = [
  { label: "Gulberg, Lahore", lat: 31.52, lng: 74.358 },
  { label: "DHA Phase 5, Lahore", lat: 31.4696, lng: 74.4083 },
  { label: "Johar Town, Lahore", lat: 31.4697, lng: 74.2728 },
  { label: "Model Town, Lahore", lat: 31.4826, lng: 74.3255 },
  { label: "Cavalry Ground, Lahore", lat: 31.5072, lng: 74.3701 },
];

function RestaurantMap({ restaurants }: { restaurants: RestaurantView[] }) {
  const center = restaurants[0]?.location || { lat: 31.52, lng: 74.358 };
  const markers = restaurants.map((restaurant) => ({
    id: restaurant.slug,
    lat: restaurant.location.lat,
    lng: restaurant.location.lng,
    label: restaurant.name,
    detail: `${restaurant.rating.toFixed(1)} ★ · ${restaurant.deliveryTimeMins} min · ${restaurant.cuisines.slice(0, 2).join(", ")}`,
    href: `/restaurant/${restaurant.slug}`,
    kind: "restaurant" as const,
  }));
  return <div className="restaurant-map"><MapPicker lat={center.lat} lng={center.lng} onChange={() => {}} label="Nearby restaurant map" interactive={false} markers={markers} zoom={12} /></div>;
}

export default function Home() {
  const [restaurants, setRestaurants] = useState<RestaurantView[]>(sampleRestaurants as RestaurantView[]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [sort, setSort] = useState("recommended");
  const [view, setView] = useState<"list" | "map">("list");
  const [location, setLocation] = useState(zones[0].label);
  const [coordinates, setCoordinates] = useState({ lat: 31.52, lng: 74.358 });
  const [showPinMap, setShowPinMap] = useState(false);

  useEffect(() => { fetch("/api/restaurants").then((response) => response.json()).then((data: RestaurantView[]) => setRestaurants(data)).catch((error) => console.error("Could not load restaurants:", error)); }, []);

  const visible = useMemo(() => {
    let result = restaurants.filter((restaurant, index) => {
      const dishes = menuForRestaurant(index).map((item) => item.name).join(" ");
      const matchesQuery = !query || `${restaurant.name} ${restaurant.cuisines.join(" ")} ${dishes}`.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = !category || restaurant.cuisines.some((cuisine) => cuisine.toLowerCase().includes(category.toLowerCase().split(" ")[0]));
      return matchesQuery && matchesCategory
        && (!activeFilters.includes("Rating 4.0+") || restaurant.rating >= 4)
        && (!activeFilters.includes("Pure Veg") || restaurant.isPureVeg)
        && (!activeFilters.includes("Fast Delivery < 30 min") || restaurant.deliveryTimeMins < 30)
        && (!activeFilters.includes("Offers / Free Delivery") || Boolean(restaurant.offerText));
    });
    if (sort === "rating") result = [...result].sort((a, b) => b.rating - a.rating);
    if (sort === "delivery") result = [...result].sort((a, b) => a.deliveryTimeMins - b.deliveryTimeMins);
    if (sort === "cost") result = [...result].sort((a, b) => a.costForTwo - b.costForTwo);
    return result;
  }, [restaurants, query, category, activeFilters, sort]);

  function useLocation() {
    if (!navigator.geolocation) { setShowPinMap(true); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      setCoordinates({ lat: position.coords.latitude, lng: position.coords.longitude });
      setLocation("My current location");
    }, () => setShowPinMap(true), { timeout: 8000 });
  }

  function toggleFilter(filter: string) {
    setActiveFilters((current) => current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter]);
  }

  return <>
    <section className="home-hero">
      <div className="container hero-grid">
        <div className="hero-copy"><span className="eyebrow">Good food. Right around the corner.</span>
          <h1>Find your next<br /><em>great meal.</em></h1>
          <p>Discover local favourites, explore new flavours, and get the good stuff delivered to your door.</p>
          <div className="search-panel">
            <MapPin size={17} color="#e23744" />
            <select aria-label="Delivery location" value={location === "My current location" || location === "Pinned location" ? zones[0].label : location} onChange={(event) => { const zone = zones.find((item) => item.label === event.target.value); setLocation(event.target.value); if (zone) setCoordinates({ lat: zone.lat, lng: zone.lng }); }}>{zones.map((zone) => <option key={zone.label}>{zone.label}</option>)}</select>
            <span className="search-divider" />
            <input id="restaurant-search" aria-label="Search restaurants and dishes" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Restaurant, cuisine, or dish..." />
            <button className="search-locate" onClick={useLocation}><LocateFixed size={15} /><span>My location</span></button>
            <button className="search-submit" aria-label="Search" onClick={() => document.getElementById("restaurant-search")?.focus()}><Search size={18} /></button>
          </div>
          <button className="pin-drop-link" onClick={() => setShowPinMap((show) => !show)}>⌖ &nbsp;Pin-drop a delivery location</button>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="hero-plate">🍲</div><div className="hero-note"><b>4.8 out of 5</b>Local food, loved locally</div><div className="hero-stat"><b>Fast delivery</b><span className="hero-down">to your doorstep in 30 mins</span></div></div>
      </div>
      {showPinMap && <div className="container hero-pin-map"><div className="hero-map-title"><b>Drop a pin</b><span>{coordinates.lat.toFixed(4)}, {coordinates.lng.toFixed(4)}</span><button onClick={() => setShowPinMap(false)}>Done</button></div><MapPicker lat={coordinates.lat} lng={coordinates.lng} onChange={(lat, lng) => { setCoordinates({ lat, lng }); setLocation("Pinned location"); }} label="Choose your location" searchable /></div>}
    </section>
    <section className="container">
      <div className="category-row">{categories.map(([emoji, name]) => <button key={name} onClick={() => setCategory(category === name ? "" : name)} className={`category-chip ${category === name ? "active" : ""}`}><span className="category-emoji">{emoji}</span>{name}</button>)}</div>
    </section>
    <section className="container discovery">
      <div className="discovery-top"><div><span className="eyebrow">Picked for you</span><h2 className="section-title">Restaurants near you</h2><span className="result-count">{visible.length} places in {location}</span></div><div className="view-toggle"><button className={view === "list" ? "active" : ""} onClick={() => setView("list")}>▤ &nbsp;List</button><button className={view === "map" ? "active" : ""} onClick={() => setView("map")}>⌖ &nbsp;Map</button></div></div>
      <div className="filters">{["Rating 4.0+", "Pure Veg", "Fast Delivery < 30 min", "Offers / Free Delivery"].map((filter) => <button key={filter} onClick={() => toggleFilter(filter)} className={`filter-pill ${activeFilters.includes(filter) ? "active" : ""}`}>{filter}</button>)}
        <div className="sort-space"><span className="muted" style={{ fontSize: 12 }}>Sort:</span><select className="sort-select" aria-label="Sort restaurants" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="rating">Rating</option><option value="delivery">Delivery time</option><option value="cost">Cost for two</option></select></div>
      </div>
      {view === "list" ? <div className="restaurant-grid">{visible.map((restaurant) => <RestaurantCard key={restaurant.slug} restaurant={restaurant} index={restaurants.indexOf(restaurant)} />)}</div> : <RestaurantMap restaurants={visible} />}
      {visible.length === 0 && <div className="empty-state"><div className="empty-icon">🍽️</div><b>No matches just yet</b><p>Try a different search or clear some filters.</p><button className="btn-outline" onClick={() => { setQuery(""); setCategory(""); setActiveFilters([]); }}>Clear filters</button></div>}
    </section>
  </>;
}
