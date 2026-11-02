import { create } from 'zustand';
import {
  Trip,
  Hospital,
  Coordinates,
  RouteCalculationResult,
  TripStatus,
  SOCKET_EVENTS
} from '@ambulane/shared';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

interface TripState {
  activeTrip: Trip | null;
  startCoords: Coordinates | null;
  startAddress: string;
  selectedHospital: Hospital | null;
  calculatedRoute: RouteCalculationResult | null;
  isCalculatingRoute: boolean;
  routeError: string | null;

  isEmergencyActive: boolean;
  activeAlertId: string | null;
  eligibleUsersCount: number;

  currentAmbulanceCoord: Coordinates | null;
  currentWaypointIndex: number;
  isSimulatingMovement: boolean;
  simulationSpeed: number; // in ms per step

  history: Trip[];

  // Actions
  setStartCoords: (coords: Coordinates, address?: string) => void;
  setSelectedHospital: (hospital: Hospital) => void;
  calculateRoute: () => Promise<void>;
  createAndStartTrip: () => Promise<Trip | null>;
  activateEmergencyAlert: (radiusMeters?: number) => Promise<boolean>;
  deactivateEmergencyAlert: () => Promise<boolean>;
  completeTrip: () => Promise<boolean>;
  fetchActiveTrip: () => Promise<void>;
  fetchTripHistory: () => Promise<void>;
  updateAmbulancePosition: (coords: Coordinates, waypointIndex?: number) => void;
  setSimulatingMovement: (simulating: boolean) => void;
  setSimulationSpeed: (speedMs: number) => void;
  resetTripForm: () => void;
  setTripError: (err: string | null) => void;
}

export const useTripStore = create<TripState>((set, get) => ({
  activeTrip: null,
  startCoords: null,
  startAddress: '',
  selectedHospital: null,
  calculatedRoute: null,
  isCalculatingRoute: false,
  routeError: null,
  tripError: null,
  setTripError: (err) => set({ tripError: err }),

  isEmergencyActive: false,
  activeAlertId: null,
  eligibleUsersCount: 0,

  currentAmbulanceCoord: null,
  currentWaypointIndex: 0,
  isSimulatingMovement: false,
  simulationSpeed: 1000,

  history: [],

  setStartCoords: (coords, address) => {
    set({
      startCoords: coords,
      startAddress: address || `(${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`,
      routeError: null
    });
  },

  setSelectedHospital: (hospital) => {
    set({ selectedHospital: hospital, routeError: null });
  },

  calculateRoute: async () => {
    const { startCoords, selectedHospital } = get();
    if (!startCoords || !selectedHospital) return;

    set({ isCalculatingRoute: true, routeError: null });

    try {
      const res = await api.get('/routes/calculate', {
        params: {
          startLat: startCoords.latitude,
          startLon: startCoords.longitude,
          destLat: selectedHospital.latitude,
          destLon: selectedHospital.longitude
        }
      });

      set({
        calculatedRoute: res.data,
        isCalculatingRoute: false,
        currentAmbulanceCoord: startCoords,
        currentWaypointIndex: 0
      });
    } catch (err: any) {
      set({
        isCalculatingRoute: false,
        routeError: err.response?.data?.error || 'Failed to calculate route.'
      });
    }
  },

  createAndStartTrip: async () => {
    const { startCoords, startAddress, selectedHospital, calculatedRoute } = get();
    if (!startCoords || !selectedHospital || !calculatedRoute) {
      set({ tripError: 'Missing route or destination coordinates.' });
      return null;
    }

    set({ tripError: null });

    try {
      // 1. Create trip record
      const createRes = await api.post('/trips', {
        startLatitude: startCoords.latitude,
        startLongitude: startCoords.longitude,
        startAddress,
        destinationLatitude: selectedHospital.latitude,
        destinationLongitude: selectedHospital.longitude,
        destinationName: selectedHospital.name,
        destinationAddress: selectedHospital.address,
        routePolyline: calculatedRoute.coordinates,
        distanceMeters: calculatedRoute.distanceMeters,
        durationSeconds: calculatedRoute.durationSeconds
      });

      const trip = createRes.data;

      // 2. Start trip
      const startRes = await api.post(`/trips/${trip.id}/start`);
      const activeTrip = startRes.data;

      // Connect socket to trip room
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.DRIVER_JOIN_TRIP, { tripId: activeTrip.id });
      socket.emit(SOCKET_EVENTS.TRIP_START, { tripId: activeTrip.id });

      set({
        activeTrip,
        currentAmbulanceCoord: startCoords,
        currentWaypointIndex: 0,
        tripError: null
      });

      return activeTrip;
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || 'Failed to start trip.';
      console.error('Trip creation failed:', msg);
      set({ tripError: msg });
      return null;
    }
  },

  activateEmergencyAlert: async (radiusMeters = 300) => {
    const { activeTrip, currentAmbulanceCoord } = get();
    if (!activeTrip) return false;

    try {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.EMERGENCY_ACTIVATE, {
        tripId: activeTrip.id,
        radiusMeters
      });

      // Also call REST endpoint to ensure DB persistence & immediate response
      const res = await api.post('/alerts/activate', {
        tripId: activeTrip.id,
        radiusMeters,
        currentLocation: currentAmbulanceCoord
      });

      set({
        isEmergencyActive: true,
        activeAlertId: res.data.alert.id,
        eligibleUsersCount: res.data.eligibleUserCount || 0
      });

      return true;
    } catch (err) {
      console.error('Emergency alert activation failed:', err);
      return false;
    }
  },

  deactivateEmergencyAlert: async () => {
    const { activeTrip } = get();
    if (!activeTrip) return false;

    try {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.EMERGENCY_DEACTIVATE, { tripId: activeTrip.id });
      await api.post('/alerts/deactivate', { tripId: activeTrip.id });

      set({ isEmergencyActive: false, activeAlertId: null, eligibleUsersCount: 0 });
      return true;
    } catch (err) {
      return false;
    }
  },

  completeTrip: async () => {
    const { activeTrip } = get();
    if (!activeTrip) return false;

    try {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.TRIP_COMPLETE, { tripId: activeTrip.id });
      await api.post(`/trips/${activeTrip.id}/complete`);

      set({
        activeTrip: null,
        isEmergencyActive: false,
        activeAlertId: null,
        isSimulatingMovement: false,
        calculatedRoute: null
      });

      get().fetchTripHistory();
      return true;
    } catch (err) {
      return false;
    }
  },

  fetchActiveTrip: async () => {
    try {
      const res = await api.get('/trips/active');
      if (res.data) {
        const trip = res.data;
        const activeAlert = trip.alerts?.find((a: any) => a.status === 'ACTIVE');

        set({
          activeTrip: trip,
          isEmergencyActive: !!activeAlert,
          activeAlertId: activeAlert?.id || null,
          currentAmbulanceCoord: {
            latitude: trip.startLatitude,
            longitude: trip.startLongitude
          }
        });

        const socket = getSocket();
        socket.emit(SOCKET_EVENTS.DRIVER_JOIN_TRIP, { tripId: trip.id });
      }
    } catch (e) {
      // No active trip
    }
  },

  fetchTripHistory: async () => {
    try {
      const res = await api.get('/trips/history');
      set({ history: res.data });
    } catch (e) {
      console.error('Failed to fetch history');
    }
  },

  updateAmbulancePosition: (coords, waypointIndex) => {
    set((state) => ({
      currentAmbulanceCoord: coords,
      currentWaypointIndex: waypointIndex ?? state.currentWaypointIndex
    }));

    const { activeTrip } = get();
    if (activeTrip) {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.AMBULANCE_LOCATION_UPDATE, {
        tripId: activeTrip.id,
        latitude: coords.latitude,
        longitude: coords.longitude
      });
    }
  },

  setSimulatingMovement: (simulating) => set({ isSimulatingMovement: simulating }),
  setSimulationSpeed: (speed) => set({ simulationSpeed: speed }),

  resetTripForm: () => {
    set({
      selectedHospital: null,
      calculatedRoute: null,
      routeError: null,
      currentWaypointIndex: 0
    });
  }
}));
