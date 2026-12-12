"use client";

import L, { type LatLngExpression } from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useEffect } from "react";
import type { MapMarker, MapPoint } from "@/components/MapPicker";

type Props = {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  interactive: boolean;
  markers: MapMarker[];
  route: MapPoint[];
  zoom: number;
};

const icons = {
  pin: L.divIcon({ className: "xz-leaflet-icon", html: '<span class="xz-map-pin">●</span>', iconSize: [32, 38], iconAnchor: [16, 34] }),
  restaurant: L.divIcon({ className: "xz-leaflet-icon", html: '<span class="xz-map-pin restaurant">★</span>', iconSize: [34, 40], iconAnchor: [17, 36], popupAnchor: [0, -32] }),
  customer: L.divIcon({ className: "xz-leaflet-icon", html: '<span class="xz-map-pin customer">⌂</span>', iconSize: [34, 40], iconAnchor: [17, 36], popupAnchor: [0, -32] }),
  rider: L.divIcon({ className: "xz-leaflet-icon", html: '<span class="xz-map-pin rider">↗</span>', iconSize: [34, 40], iconAnchor: [17, 36], popupAnchor: [0, -32] }),
};

function MapEvents({ interactive, onChange }: Pick<Props, "interactive" | "onChange">) {
  useMapEvents({
    click(event) {
      if (interactive) onChange(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapCenter({ lat, lng, zoom }: Pick<Props, "lat" | "lng" | "zoom">) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom);
  }, [map, lat, lng, zoom]);
  return null;
}

export default function LeafletMap({ lat, lng, onChange, interactive, markers, route, zoom }: Props) {
  const center: LatLngExpression = [lat, lng];
  const routePoints: LatLngExpression[] = route.map((point) => [point.lat, point.lng]);

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom className={`leaflet-map ${interactive ? "" : "leaflet-map-static"}`}>
      <MapCenter lat={lat} lng={lng} zoom={zoom} />
      <MapEvents interactive={interactive} onChange={onChange} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {interactive && (
        <Marker
          position={center}
          icon={icons.pin}
          title="Move delivery pin"
          alt="Move delivery pin"
          draggable
          eventHandlers={{
            dragend(event) {
              const position = event.target.getLatLng();
              onChange(position.lat, position.lng);
            },
          }}
        />
      )}
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          position={[marker.lat, marker.lng]}
          icon={icons[marker.kind || "restaurant"]}
          title={marker.label}
          alt={marker.label}
        >
          <Popup>
            <strong>{marker.label}</strong>
            {marker.detail && <div>{marker.detail}</div>}
            {marker.href && <a className="map-popup-link" href={marker.href}>View details →</a>}
          </Popup>
        </Marker>
      ))}
      {routePoints.length > 1 && <Polyline positions={routePoints} pathOptions={{ color: "#e23744", weight: 5, opacity: 0.8 }} />}
    </MapContainer>
  );
}
