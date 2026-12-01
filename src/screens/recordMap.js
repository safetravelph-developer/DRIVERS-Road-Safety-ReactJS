import React from 'react';
import { CircleMarker, MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export default function SimpleMap() {
  const storedLat = parseFloat(sessionStorage.getItem('lat')) || 14.5995;
  const storedLng = parseFloat(sessionStorage.getItem('lng')) || 120.9842;
  const center = [storedLat, storedLng];

  return (
    <div className="record-map" style={{ height: '220px', width: '100%', marginBottom: '10px' }}>
      <MapContainer
        center={center}
        zoom={17}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%', borderRadius: '6px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <CircleMarker
          center={center}
          radius={8}
          pathOptions={{ color: '#0759c7', fillColor: '#1683ff', fillOpacity: 0.9 }}
        />
      </MapContainer>
    </div>
  );
}