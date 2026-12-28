import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { useState, useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { InteractiveMapWrapper } from "@/components/map/InteractiveMapWrapper";

// تنبيه لا relies على أيقونة Leaflet الافتراضية المعطلة (انظر PostsMap.jsx)،
// وبالتالي لا تُرسل أي طلب شبكة لملفات marker-icon.png.
const locationPinIcon = L.divIcon({
  className: "custom-location-pin-icon",
  html: `
    <div style="
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #6b7280;
      border: 3px solid white;
      box-shadow: 0 3px 8px rgba(0,0,0,0.28);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: white;
      "></div>
    </div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -16],
});

const isValidLatLng = (lat, lng) => {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  );
};

const DEFAULT_CENTER = [33.3683, 6.8674]; // El Oued

function LocationMarker({ onSelect, initialPosition }) {
  const [position, setPosition] = useState(
    initialPosition && isValidLatLng(initialPosition.lat, initialPosition.lng)
      ? { lat: Number(initialPosition.lat), lng: Number(initialPosition.lng) }
      : null
  );

  useEffect(() => {
    if (initialPosition && isValidLatLng(initialPosition.lat, initialPosition.lng)) {
      setPosition({ lat: Number(initialPosition.lat), lng: Number(initialPosition.lng) });
    } else {
      setPosition(null);
    }
  }, [initialPosition]);

  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      onSelect(e.latlng);
    },
  });

  return position ? <Marker position={position} icon={locationPinIcon} /> : null;
}

export default function MapPicker({ onSelect, initialPosition }) {
  const [center, setCenter] = useState(
    initialPosition && isValidLatLng(initialPosition.lat, initialPosition.lng)
      ? [Number(initialPosition.lat), Number(initialPosition.lng)]
      : DEFAULT_CENTER
  );

  useEffect(() => {
    if (initialPosition && isValidLatLng(initialPosition.lat, initialPosition.lng)) {
      setCenter([Number(initialPosition.lat), Number(initialPosition.lng)]);
    } else {
      setCenter(DEFAULT_CENTER);
    }
  }, [initialPosition]);

  return (
    <InteractiveMapWrapper className="w-full h-full">
      <MapContainer
        center={center}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <LocationMarker onSelect={onSelect} initialPosition={initialPosition} />
      </MapContainer>
    </InteractiveMapWrapper>
  );
}