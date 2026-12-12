"use client";

import dynamic from "next/dynamic";
import { FormEvent, useRef, useState } from "react";

export type MapPoint = { lat: number; lng: number };
export type MapMarker = MapPoint & {
  id: string;
  label: string;
  detail?: string;
  href?: string;
  kind?: "restaurant" | "customer" | "rider";
};

type Props = {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  label?: string;
  searchable?: boolean;
  onAddress?: (address: string) => void;
  interactive?: boolean;
  markers?: MapMarker[];
  route?: MapPoint[];
  zoom?: number;
};

const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Loading OpenStreetMap…</div>,
});

export default function MapPicker({
  lat,
  lng,
  onChange,
  label = "Map",
  searchable = false,
  onAddress,
  interactive = true,
  markers = [],
  route = [],
  zoom = 14,
}: Props) {
  const [query, setQuery] = useState("");
  const [searchError, setSearchError] = useState("");
  const requestAt = useRef(0);

  async function geocode<T>(url: string): Promise<T> {
    const now = Date.now();
    if (now - requestAt.current < 1100) {
      throw new Error("Please wait a moment before making another map search.");
    }
    requestAt.current = now;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("OpenStreetMap search is temporarily unavailable.");
    return response.json() as Promise<T>;
  }

  async function findAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) return;
    setSearchError("");
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.search = new URLSearchParams({ format: "jsonv2", limit: "1", q: query.trim() }).toString();
      const [result] = await geocode<Array<{ lat: string; lon: string; display_name: string }>>(url.toString());
      if (!result) throw new Error("No matching address found. Try a nearby street or area.");
      const nextLat = Number(result.lat);
      const nextLng = Number(result.lon);
      if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) throw new Error("The address returned an invalid location.");
      onChange(nextLat, nextLng);
      onAddress?.(result.display_name);
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Could not find that address.");
    }
  }

  async function movePin(nextLat: number, nextLng: number) {
    onChange(nextLat, nextLng);
    if (!onAddress) return;
    setSearchError("");
    try {
      const url = new URL("https://nominatim.openstreetmap.org/reverse");
      url.search = new URLSearchParams({ format: "jsonv2", lat: String(nextLat), lon: String(nextLng) }).toString();
      const result = await geocode<{ display_name?: string }>(url.toString());
      if (result?.display_name) onAddress(result.display_name);
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Could not look up this address. You can enter it manually.");
    }
  }

  return (
    <div className="leaflet-map-wrap" aria-label={label}>
      {searchable && (
        <form className="map-search" onSubmit={(event) => void findAddress(event)}>
          <input
            aria-label="Search a place or address"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a place or address"
          />
          <button type="submit">Search</button>
        </form>
      )}
      <LeafletMap
        lat={lat}
        lng={lng}
        onChange={(nextLat, nextLng) => void movePin(nextLat, nextLng)}
        interactive={interactive}
        markers={markers}
        route={route}
        zoom={zoom}
      />
      {searchError && <p className="map-error" role="status">{searchError}</p>}
      {interactive && <span className="map-attribution-note">Map data © OpenStreetMap contributors</span>}
    </div>
  );
}
