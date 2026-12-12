import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Clock3, MapPin } from "lucide-react";

export type RestaurantView = {
  _id?: string; name: string; slug: string; description?: string; cuisines: string[]; rating: number;
  reviewCount: number; deliveryTimeMins: number; costForTwo: number; isPureVeg: boolean; offerText: string;
  isOpen: boolean; coverImage: string; location: { address: string; area: string; city: string; lat: number; lng: number };
};

const colors = ["food-red", "food-amber", "food-green", "food-purple", "food-blue"];

export function RestaurantArtwork({ restaurant, index = 0 }: { restaurant: RestaurantView; index?: number }) {
  const [failed, setFailed] = useState(false);
  return <div className={`restaurant-art ${colors[index % colors.length]}`}>
    {!failed && <Image src={restaurant.coverImage} alt="" fill sizes="(max-width: 620px) 100vw, 33vw" unoptimized onError={() => setFailed(true)} className="cover-photo" />}
    <span className="art-glow" /><span className="art-kicker">LOCAL FAVORITE</span>
    <span className="art-title">{restaurant.name.split(" ").slice(0, 2).join(" ")}</span>
    <span className="art-plate">✦</span>
    <span className="art-cuisine">{restaurant.cuisines.slice(0, 2).join(" · ")}</span>
  </div>;
}

export default function RestaurantCard({ restaurant, index = 0 }: { restaurant: RestaurantView; index?: number }) {
  return <Link href={`/restaurant/${restaurant.slug}`} className="restaurant-card">
    <div className="card-cover">
      <RestaurantArtwork restaurant={restaurant} index={index} />
      {restaurant.offerText && <span className="offer-ribbon">{restaurant.offerText}</span>}
      {!restaurant.isOpen && <span className="closed-ribbon">CLOSED</span>}
    </div>
    <div className="card-copy">
      <div className="card-title-row"><h3>{restaurant.name}</h3><span className="rating-pill">{restaurant.rating.toFixed(1)} ★</span></div>
      <p className="cuisine-line">{restaurant.cuisines.join(", ")}</p>
      <div className="card-meta"><span><MapPin size={13} /> {restaurant.location.area}</span><span>Rs. {restaurant.costForTwo.toLocaleString()} for two</span></div>
      <div className="card-foot"><span><Clock3 size={13} /> {restaurant.deliveryTimeMins} min</span><span>{restaurant.reviewCount.toLocaleString()} ratings</span></div>
    </div>
  </Link>;
}
