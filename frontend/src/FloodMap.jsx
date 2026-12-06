import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Fix Leaflet default marker icon issue in React build environments
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Coordinate reference map for Bihar Infrastructure Nodes
const nodeCoordinates = {
  '0': [26.58, 85.50], // Dheng Bridge Gauge
  '1': [26.21, 85.80], // Benibad Embankment Node
  '2': [26.26, 86.28], // Jhanjharpur Kosi Basin Station
  '3': [25.48, 86.68], // Baltara Danger Monitoring Zone
  '4': [26.15, 85.89]  // Darbhanga Central Camp
};

// Custom SVG map pin markers for clear visual status
const createCustomIcon = (color) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `<div style="background-color: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 8px ${color};"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

const blueIcon = createCustomIcon('#3b82f6');  // Functional Node
const redIcon = createCustomIcon('#ef4444');   // Flooded Node / SOS
const emeraldIcon = createCustomIcon('#10b981'); // Safe Camp

function FloodMap({ nodes, sosAlerts, evacuationRoute }) {
  // Center map on North Bihar region (Darbhanga / Kosi sector)
  const biharCenter = [26.15, 85.89];

  // Helper to extract polyline coordinates if C++ returns a valid route sequence
  const getPolylineCoords = () => {
    if (!evacuationRoute || !evacuationRoute.rawOutput) return [];
    if (!evacuationRoute.rawOutput.includes("Path Sequence:")) return [];

    const sequenceStr = evacuationRoute.rawOutput.split("Path Sequence:")[1].trim();
    const nodeIds = sequenceStr.split(" -> ").map(id => id.trim());

    return nodeIds
      .filter(id => nodeCoordinates[id])
      .map(id => nodeCoordinates[id]);
  };

  const routePolyline = getPolylineCoords();

  return (
    <div className="w-full h-[380px] rounded-xl overflow-hidden border border-slate-700 shadow-2xl relative z-0">
      <MapContainer 
        center={biharCenter} 
        zoom={9} 
        scrollWheelZoom={true} 
        style={{ height: '100%', width: '100%' }}
      >
        {/* Dark Mode Map Tiles */}
        <TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>
        {/* 1. Render MySQL Infrastructure Nodes on Map */}
        {nodes.map((node, index) => {
          const coords = nodeCoordinates[node.id] || nodeCoordinates[index] || biharCenter;
          const isFlooded = node.status === 'flooded';
          
          return (
            <Marker 
              key={`node-${node.id}`} 
              position={coords} 
              icon={isFlooded ? redIcon : blueIcon}
            >
              <Popup>
                <div className="text-slate-900 font-sans">
                  <strong className="block text-sm font-bold">{node.name || `Node ${node.id}`}</strong>
                  <span className="text-xs text-slate-600 block">ID: {node.id}</span>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold text-white ${isFlooded ? 'bg-red-600' : 'bg-blue-600'}`}>
                    {isFlooded ? 'CRITICAL FLOOD' : 'FUNCTIONAL'}
                  </span>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 2. Render Real-time Citizen SOS Triage Alerts from MongoDB */}
        {sosAlerts.map((sos) => (
          <Marker 
            key={`sos-${sos._id}`} 
            position={[parseFloat(sos.latitude) || 26.15, parseFloat(sos.longitude) || 85.89]} 
            icon={redIcon}
          >
            <Popup>
              <div className="text-slate-900 font-sans">
                <strong className="block text-sm text-red-600 font-bold">⚠️ SOS ALERT: {sos.reporterName}</strong>
                <p className="text-xs my-1 italic">"{sos.message}"</p>
                <span className="text-[10px] text-slate-500 block">Contact: {sos.contactNumber}</span>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 3. Render Dynamic C++ Dijkstra Evacuation Route Path */}
        {routePolyline.length > 1 && (
          <Polyline 
            positions={routePolyline} 
            color="#10b981" 
            weight={4} 
            opacity={0.8} 
            dashArray="8, 8" 
          />
        )}
      </MapContainer>
    </div>
  );
}

export default FloodMap;