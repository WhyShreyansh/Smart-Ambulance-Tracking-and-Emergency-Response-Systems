import { create } from 'zustand';
import {
  EmergencyAlertPayload,
  EmergencyAlertExpiredPayload,
  AmbulanceBroadcastPayload,
  Coordinates,
  SOCKET_EVENTS
} from '@ambulane/shared';
import { getSocket } from '../lib/socket';
import { api } from '../lib/api';
import { playEmergencyAlertSound } from '../lib/audio';

interface AlertState {
  currentAlert: EmergencyAlertPayload | null;
  approachingAmbulance: AmbulanceBroadcastPayload | null;
  hasAcknowledged: boolean;
  expiredNotice: string | null;

  userLocation: Coordinates | null;
  locationPermission: 'granted' | 'denied' | 'prompt' | 'unavailable';
  isTrackingLocation: boolean;

  // Actions
  setUserLocation: (coords: Coordinates) => void;
  setLocationPermission: (permission: 'granted' | 'denied' | 'prompt' | 'unavailable') => void;
  setIsTrackingLocation: (tracking: boolean) => void;
  handleIncomingAlert: (alert: EmergencyAlertPayload) => void;
  handleAmbulanceLocationUpdate: (update: AmbulanceBroadcastPayload) => void;
  handleAlertExpired: (payload: EmergencyAlertExpiredPayload) => void;
  acknowledgeAlert: () => Promise<void>;
  dismissAlert: () => void;
  dismissNotice: () => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  currentAlert: null,
  approachingAmbulance: null,
  hasAcknowledged: false,
  expiredNotice: null,

  userLocation: null,
  locationPermission: 'prompt',
  isTrackingLocation: false,

  setUserLocation: (coords) => {
    set({ userLocation: coords });
    const socket = getSocket();
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.USER_REGISTER_LOCATION, coords);
    }
    // Also sync to backend API
    api.post('/location/update', coords).catch(() => {});
  },

  setLocationPermission: (permission) => set({ locationPermission: permission }),
  setIsTrackingLocation: (tracking) => set({ isTrackingLocation: tracking }),

  handleIncomingAlert: (alert) => {
    set({
      currentAlert: alert,
      hasAcknowledged: false,
      expiredNotice: null
    });
    // Trigger synthesized emergency audio chime
    playEmergencyAlertSound();
  },

  handleAmbulanceLocationUpdate: (update) => {
    set((state) => {
      if (!state.currentAlert) return {};
      return {
        approachingAmbulance: update,
        currentAlert: {
          ...state.currentAlert,
          distanceMeters: update.distanceMetersToUser ?? state.currentAlert.distanceMeters,
          ambulanceLocation: { latitude: update.latitude, longitude: update.longitude }
        }
      };
    });
  },

  handleAlertExpired: (payload) => {
    set({
      currentAlert: null,
      approachingAmbulance: null,
      hasAcknowledged: false,
      expiredNotice: payload.message || 'The ambulance has passed. Safe to resume normal driving.'
    });
  },

  acknowledgeAlert: async () => {
    const { currentAlert } = get();
    if (!currentAlert) return;

    set({ hasAcknowledged: true });
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.USER_ACKNOWLEDGE_ALERT, { alertId: currentAlert.alertId });
    api.post(`/alerts/${currentAlert.alertId}/acknowledge`).catch(() => {});
  },

  dismissAlert: () => {
    set({ currentAlert: null });
  },

  dismissNotice: () => {
    set({ expiredNotice: null });
  }
}));
