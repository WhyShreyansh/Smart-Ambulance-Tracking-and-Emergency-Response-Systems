import axios from 'axios';
import { config } from '../config/env';
import { logger } from '../utils/logger';

interface GeocodeResult {
  displayName: string;
  latitude: number;
  longitude: number;
}

const geocodeCache = new Map<string, GeocodeResult[]>();

// Realistic default city emergency corridors for local fallback in India
const DEMO_LOCATIONS: GeocodeResult[] = [
  { displayName: 'AIIMS Apex Trauma Centre, Ring Road, New Delhi, Delhi 110029', latitude: 28.5672, longitude: 77.2096 },
  { displayName: 'Safdarjung Hospital Emergency, Sri Aurobindo Marg, New Delhi, Delhi 110029', latitude: 28.5701, longitude: 77.2078 },
  { displayName: 'Connaught Place Inner Circle, New Delhi, Delhi 110001', latitude: 28.6315, longitude: 77.2167 },
  { displayName: 'Manipal Hospital Emergency Wing, 98 Old Airport Road, Bengaluru, Karnataka 560017', latitude: 12.9592, longitude: 77.6534 },
  { displayName: 'Apollo Hospital Trauma Care, Bannerghatta Road, Bengaluru, Karnataka 560076', latitude: 12.8938, longitude: 77.5979 },
  { displayName: 'Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038', latitude: 12.9733, longitude: 77.6405 },
  { displayName: 'Lilavati Hospital & Research Centre, Bandra West, Mumbai, Maharashtra 400050', latitude: 19.0515, longitude: 72.8295 },
  { displayName: 'KEM Hospital & Medical College, Parel, Mumbai, Maharashtra 400012', latitude: 19.0033, longitude: 72.8427 },
  { displayName: 'Bandra Kurla Complex (BKC), Mumbai, Maharashtra 400051', latitude: 19.0657, longitude: 72.8687 },
  { displayName: 'Apollo Health City Emergency, Jubilee Hills, Hyderabad, Telangana 500033', latitude: 17.4265, longitude: 78.4138 },
  { displayName: 'Hitec City Cyber Towers, Madhapur, Hyderabad, Telangana 500081', latitude: 17.4504, longitude: 78.3808 },
  { displayName: 'Apollo Hospital Greams Road, Thousand Lights, Chennai, Tamil Nadu 600006', latitude: 13.0583, longitude: 80.2525 },
  { displayName: 'SSKM Hospital Apex Trauma Wing, AJC Bose Road, Kolkata, West Bengal 700020', latitude: 22.5392, longitude: 88.3427 }
];

export class GeocodingService {
  public static async searchAddress(query: string): Promise<GeocodeResult[]> {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];

    if (geocodeCache.has(trimmed)) {
      return geocodeCache.get(trimmed)!;
    }

    try {
      // 1. Try search with priority for India region
      const indiaUrl = `${config.nominatimGeocodingUrl}/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=8&addressdetails=1`;
      let response = await axios.get(indiaUrl, {
        timeout: 5000,
        headers: {
          'User-Agent': 'SmartAmbulancePlatform/1.0 (emergency-mobility@example.com)',
          'Accept-Language': 'en'
        }
      });

      // If no results specifically in India, fall back to global search
      if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
        const globalUrl = `${config.nominatimGeocodingUrl}/search?format=json&q=${encodeURIComponent(query)}&limit=8&addressdetails=1`;
        response = await axios.get(globalUrl, {
          timeout: 4000,
          headers: {
            'User-Agent': 'SmartAmbulancePlatform/1.0 (emergency-mobility@example.com)',
            'Accept-Language': 'en'
          }
        });
      }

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
      logger.warn(`Nominatim geocoding failed (${err.message}). Using Indian fallback locations.`);
    }

    // Filter local Indian demo locations
    const matches = DEMO_LOCATIONS.filter((loc) =>
      loc.displayName.toLowerCase().includes(trimmed)
    );
    const finalResults = matches.length > 0 ? matches : DEMO_LOCATIONS.slice(0, 4);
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
