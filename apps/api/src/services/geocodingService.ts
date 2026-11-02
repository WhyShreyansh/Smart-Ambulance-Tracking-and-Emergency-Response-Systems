import axios from 'axios';
import { config } from '../config/env';
import { logger } from '../utils/logger';

interface GeocodeResult {
  displayName: string;
  latitude: number;
  longitude: number;
}

const geocodeCache = new Map<string, GeocodeResult[]>();

// Realistic default city locations for local demo or fallback (e.g. San Francisco / Central Metro)
const DEMO_LOCATIONS: GeocodeResult[] = [
  { displayName: 'Downtown Central Station, 5th Ave', latitude: 37.7749, longitude: -122.4194 },
  { displayName: 'Market Street & 8th Crossing', latitude: 37.7785, longitude: -122.4148 },
  { displayName: 'Bayview Medical Plaza, Mission Blvd', latitude: 37.7651, longitude: -122.4201 },
  { displayName: 'Civic Center Boulevard & Grove St', latitude: 37.7792, longitude: -122.4191 },
  { displayName: 'Sunset Emergency Clinic, Lincoln Way', latitude: 37.7648, longitude: -122.4662 },
  { displayName: 'Memorial General Hospital, Harrison St', latitude: 37.7886, longitude: -122.4072 },
  { displayName: 'St. Jude Emergency Center, Pine Street', latitude: 37.7901, longitude: -122.4150 }
];

export class GeocodingService {
  public static async searchAddress(query: string): Promise<GeocodeResult[]> {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];

    if (geocodeCache.has(trimmed)) {
      return geocodeCache.get(trimmed)!;
    }

    try {
      const url = `${config.nominatimGeocodingUrl}/search?format=json&q=${encodeURIComponent(query)}&limit=8&addressdetails=1`;
      const response = await axios.get(url, {
        timeout: 6000,
        headers: {
          'User-Agent': 'SmartAmbulancePlatform/1.0 (emergency-mobility@example.com)',
          'Accept-Language': 'en'
        }
      });

      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        const results: GeocodeResult[] = response.data.map((item: any) => ({
          displayName: item.display_name,
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon)
        }));
        geocodeCache.set(trimmed, results);
        return results;
      }
    } catch (err: any) {
      logger.warn(`Nominatim geocoding failed (${err.message}). Using fallback locations.`);
    }

    // Filter local demo locations
    const matches = DEMO_LOCATIONS.filter((loc) =>
      loc.displayName.toLowerCase().includes(trimmed)
    );
    const finalResults = matches.length > 0 ? matches : DEMO_LOCATIONS.slice(0, 3);
    geocodeCache.set(trimmed, finalResults);
    return finalResults;
  }

  public static async reverseGeocode(lat: number, lon: number): Promise<string> {
    const cacheKey = `rev_${lat.toFixed(4)}_${lon.toFixed(4)}`;
    if (geocodeCache.has(cacheKey)) {
      return geocodeCache.get(cacheKey)![0].displayName;
    }

    try {
      const url = `${config.nominatimGeocodingUrl}/reverse?format=json&lat=${lat}&lon=${lon}`;
      const response = await axios.get(url, {
        timeout: 3000,
        headers: {
          'User-Agent': 'SmartAmbulancePlatform/1.0 (emergency-mobility@example.com)'
        }
      });

      if (response.data && response.data.display_name) {
        const name = response.data.display_name;
        geocodeCache.set(cacheKey, [{ displayName: name, latitude: lat, longitude: lon }]);
        return name;
      }
    } catch (err: any) {
      logger.warn(`Nominatim reverse geocoding failed (${err.message}). Returning coordinate string.`);
    }

    const fallbackName = `Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
    geocodeCache.set(cacheKey, [{ displayName: fallbackName, latitude: lat, longitude: lon }]);
    return fallbackName;
  }
}
