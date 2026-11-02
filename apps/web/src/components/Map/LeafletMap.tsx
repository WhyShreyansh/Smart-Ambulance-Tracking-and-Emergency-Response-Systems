'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Coordinates } from '@ambulane/shared';
import { Layers, Map, Satellite, Compass, Sparkles } from 'lucide-react';
import {
  DEFAULT_INDIA_CENTER,
  INDIAN_CITY_PRESETS,
  IndianCityPreset
} from '../../lib/indianCities';

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  ambulanceLocation?: Coordinates | null;
  userLocation?: Coordinates | null;
  userDestination?: Coordinates | null;
  hospitalLocation?: Coordinates | null;
  routePolyline?: [number, number][] | null;
  isEmergencyActive?: boolean;
  onMapClick?: (coords: Coordinates) => void;
  onCitySelect?: (preset: IndianCityPreset) => void;
  selectedCityId?: string;
  otherUsers?: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    isAlerted?: boolean;
    isSimulated?: boolean;
  }>;
  className?: string;
}

// Real Free Map Tile Layer Providers (Zero API Key Required)
const MAP_PROVIDERS = {
  india_osm: {
    name: 'India HD (HOT)',
    url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Humanitarian OSM'
    }
  },
  streets: {
    name: 'Street Map',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    options: {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }
  },
  osm: {
    name: 'OSM Standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }
  },
  satellite: {
    name: 'Satellite View',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    }
  }
};

export default function LeafletMap({
  center = DEFAULT_INDIA_CENTER,
  zoom = 14,
  ambulanceLocation,
  userLocation,
  userDestination,
  hospitalLocation,
  routePolyline,
  isEmergencyActive = false,
  onMapClick,
  onCitySelect,
  selectedCityId,
  otherUsers = [],
  className = 'h-full w-full'
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const currentTileLayerRef = useRef<any>(null);
  const markersRef = useRef<{ [key: string]: any }>({});
  const polylineLayerRef = useRef<any>(null);
  const corridorLayerRef = useRef<any>(null);

  const [activeLayer, setActiveLayer] = useState<'india_osm' | 'streets' | 'osm' | 'satellite'>('india_osm');
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  // Switch Tile Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    import('leaflet').then((L) => {
      if (currentTileLayerRef.current) {
        map.removeLayer(currentTileLayerRef.current);
      }

      const provider = MAP_PROVIDERS[activeLayer];
      currentTileLayerRef.current = L.tileLayer(provider.url, provider.options).addTo(map);
      currentTileLayerRef.current.bringToBack();
    });
  }, [activeLayer]);

  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    let isMounted = true;

    // Dynamically import Leaflet
    import('leaflet').then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      if (!mapInstanceRef.current) {
        // Initialize Map
        const map = L.map(mapContainerRef.current, {
          center,
          zoom,
          zoomControl: false,
          fadeAnimation: true
        });

        // Add Active Free Map Tile Layer
        const provider = MAP_PROVIDERS[activeLayer];
        currentTileLayerRef.current = L.tileLayer(provider.url, provider.options).addTo(map);

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        if (onMapClick) {
          map.on('click', (e: any) => {
            onMapClick({ latitude: e.latlng.lat, longitude: e.latlng.lng });
          });
        }

        mapInstanceRef.current = map;

        // Force leaflet to recalculate container geometry
        setTimeout(() => {
          if (map) map.invalidateSize();
        }, 150);
      }

      const map = mapInstanceRef.current;

      // Ensure proper container size
      map.invalidateSize();

      if (center && (!routePolyline || routePolyline.length < 2)) {
        map.setView(center, map.getZoom() || zoom);
      }

      // 1. Render Route Polyline & Emergency Corridor Buffer
      if (routePolyline && routePolyline.length > 1) {
        if (polylineLayerRef.current) {
          map.removeLayer(polylineLayerRef.current);
        }
        if (corridorLayerRef.current) {
          map.removeLayer(corridorLayerRef.current);
        }

        // Corridor buffer (wide transparent polygon behind route)
        if (isEmergencyActive) {
          corridorLayerRef.current = L.polyline(routePolyline as any, {
            color: '#ef4444',
            weight: 36,
            opacity: 0.25,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);
        }

        // Main Route line
        polylineLayerRef.current = L.polyline(routePolyline as any, {
          color: isEmergencyActive ? '#dc2626' : '#2563eb',
          weight: 6,
          opacity: 0.85,
          dashArray: isEmergencyActive ? undefined : '10, 8'
        }).addTo(map);

        // Auto-fit bounds if first time rendering route
        try {
          map.fitBounds(polylineLayerRef.current.getBounds(), {
            padding: [50, 50],
            maxZoom: 16
          });
        } catch (e) {}
      } else {
        if (polylineLayerRef.current) {
          map.removeLayer(polylineLayerRef.current);
          polylineLayerRef.current = null;
        }
        if (corridorLayerRef.current) {
          map.removeLayer(corridorLayerRef.current);
          corridorLayerRef.current = null;
        }
      }

      // 2. Ambulance Marker
      if (ambulanceLocation) {
        const ambLatLng = [ambulanceLocation.latitude, ambulanceLocation.longitude];
        const ambIcon = L.divIcon({
          className: 'custom-amb-marker',
          html: `
            <div class="relative flex items-center justify-center">
              ${
                isEmergencyActive
                  ? '<div class="absolute -inset-3 rounded-full bg-red-500 opacity-60 animate-ping"></div>'
                  : ''
              }
              <div class="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-red-600 shadow-xl text-white font-bold text-lg">
                🚑
              </div>
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });

        if (markersRef.current['ambulance']) {
          markersRef.current['ambulance'].setLatLng(ambLatLng);
          markersRef.current['ambulance'].setIcon(ambIcon);
        } else {
          markersRef.current['ambulance'] = L.marker(ambLatLng as any, {
            icon: ambIcon,
            zIndexOffset: 1000
          })
            .bindPopup(
              '<b>🚑 Emergency Ambulance</b><br>' +
                (isEmergencyActive ? '<span style="color:red;font-weight:bold;">🚨 EMERGENCY ALERT ACTIVE</span>' : 'Standard Transit')
            )
            .addTo(map);
        }
      } else if (markersRef.current['ambulance']) {
        map.removeLayer(markersRef.current['ambulance']);
        delete markersRef.current['ambulance'];
      }

      // 3. User Marker
      if (userLocation) {
        const userLatLng = [userLocation.latitude, userLocation.longitude];
        const userIcon = L.divIcon({
          className: 'custom-user-marker',
          html: `
            <div class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-lg text-sm">
              🚗
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        if (markersRef.current['user']) {
          markersRef.current['user'].setLatLng(userLatLng);
        } else {
          markersRef.current['user'] = L.marker(userLatLng as any, {
            icon: userIcon,
            zIndexOffset: 900
          })
            .bindPopup('<b>🚗 Your Location</b><br>Normal Road User')
            .addTo(map);
        }
      }

      // 4. User Destination Marker
      if (userDestination) {
        const destLatLng = [userDestination.latitude, userDestination.longitude];
        const destIcon = L.divIcon({
          className: 'custom-user-dest-marker',
          html: `
            <div class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-purple-600 text-white shadow-lg text-sm font-bold">
              🏁
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        if (markersRef.current['userDest']) {
          markersRef.current['userDest'].setLatLng(destLatLng);
        } else {
          markersRef.current['userDest'] = L.marker(destLatLng as any, {
            icon: destIcon,
            zIndexOffset: 850
          })
            .bindPopup('<b>🏁 Your Destination</b>')
            .addTo(map);
        }
      } else if (markersRef.current['userDest']) {
        map.removeLayer(markersRef.current['userDest']);
        delete markersRef.current['userDest'];
      }

      // 5. Hospital Marker
      if (hospitalLocation) {
        const hospLatLng = [hospitalLocation.latitude, hospitalLocation.longitude];
        const hospIcon = L.divIcon({
          className: 'custom-hosp-marker',
          html: `
            <div class="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-xl font-bold">
              🏥
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });

        if (markersRef.current['hospital']) {
          markersRef.current['hospital'].setLatLng(hospLatLng);
        } else {
          markersRef.current['hospital'] = L.marker(hospLatLng as any, {
            icon: hospIcon,
            zIndexOffset: 800
          })
            .bindPopup('<b>🏥 Emergency Hospital Destination</b>')
            .addTo(map);
        }
      }

      // 6. Other / Simulated Road Users
      const activeOtherUserIds = new Set(otherUsers.map((u) => u.id));
      Object.keys(markersRef.current).forEach((key) => {
        if (key.startsWith('other_') && !activeOtherUserIds.has(key.replace('other_', ''))) {
          map.removeLayer(markersRef.current[key]);
          delete markersRef.current[key];
        }
      });

      otherUsers.forEach((u) => {
        const key = `other_${u.id}`;
        const uLatLng = [u.latitude, u.longitude];
        const iconColor = u.isAlerted ? 'bg-amber-500 animate-pulse' : 'bg-slate-700';

        const icon = L.divIcon({
          className: 'other-user-marker',
          html: `
            <div class="flex flex-col items-center">
              <div class="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white ${iconColor} text-white shadow-md text-xs font-bold">
                🚗
              </div>
              <span class="rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-white whitespace-nowrap mt-0.5 font-medium">
                ${u.name.split(' ')[0]} ${u.isSimulated ? '(Sim)' : ''}
              </span>
            </div>
          `,
          iconSize: [40, 45],
          iconAnchor: [20, 22]
        });

        if (markersRef.current[key]) {
          markersRef.current[key].setLatLng(uLatLng);
          markersRef.current[key].setIcon(icon);
        } else {
          markersRef.current[key] = L.marker(uLatLng as any, { icon })
            .bindPopup(`<b>${u.name}</b><br>${u.isAlerted ? '⚠️ Alert Received!' : 'Safe'}`)
            .addTo(map);
        }
      });
    });

    return () => {
      isMounted = false;
    };
  }, [
    center,
    ambulanceLocation,
    userLocation,
    userDestination,
    hospitalLocation,
    routePolyline,
    isEmergencyActive,
    otherUsers
  ]);

  return (
    <div className={`relative ${className} overflow-hidden`}>
      <div ref={mapContainerRef} className="h-full w-full min-h-[300px]" />

      {/* Floating Indian Metro Preset Jump Bar (Top-Left) */}
      <div className="absolute top-4 left-4 z-[400] hidden sm:flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl p-1.5 shadow-lg pointer-events-auto">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1 px-1">
          <span>🇮🇳</span>
          <span className="hidden md:inline">India:</span>
        </span>
        <div className="flex items-center gap-1">
          {INDIAN_CITY_PRESETS.map((city) => {
            const isSelected = selectedCityId === city.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  if (mapInstanceRef.current) {
                    mapInstanceRef.current.flyTo(city.center, city.zoom);
                  }
                  if (onCitySelect) onCitySelect(city);
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating Free Map Style Switcher Control (Top-Right) */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col items-end pointer-events-auto">
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setActiveLayer('india_osm')}
            title="India High-Detail OSM (National Highways & Local Roads)"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeLayer === 'india_osm'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>🇮🇳</span>
            <span>India HD</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer('streets')}
            title="Clean Street Map"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeLayer === 'streets'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Map className="h-3.5 w-3.5" />
            <span>Street</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer('osm')}
            title="OpenStreetMap Standard"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeLayer === 'osm'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>OSM</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer('satellite')}
            title="Real Satellite Imagery"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeLayer === 'satellite'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Satellite className="h-3.5 w-3.5" />
            <span>Satellite</span>
          </button>
        </div>
      </div>

      {/* Map Legend (Bottom-Left) */}
      <div className="absolute bottom-4 left-4 z-[400] rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-lg backdrop-blur-md text-xs space-y-1.5 pointer-events-auto">
        <div className="font-semibold text-slate-800 text-[11px] uppercase tracking-wider mb-1">
          Map Legend
        </div>
        <div className="flex items-center gap-2 text-slate-600">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] text-white">🚑</span>
          <span>Ambulance</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] text-white">🏥</span>
          <span>Hospital Destination</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">🚗</span>
          <span>You / Road Users</span>
        </div>
        {userDestination && (
          <div className="flex items-center gap-2 text-purple-700 font-medium">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-purple-600 text-[10px] text-white">🏁</span>
            <span>Your Destination</span>
          </div>
        )}
        {isEmergencyActive && (
          <div className="flex items-center gap-2 text-red-600 font-medium">
            <span className="inline-block h-2.5 w-6 rounded-full bg-red-400 opacity-60"></span>
            <span>300m Alert Corridor</span>
          </div>
        )}
      </div>
    </div>
  );
}
