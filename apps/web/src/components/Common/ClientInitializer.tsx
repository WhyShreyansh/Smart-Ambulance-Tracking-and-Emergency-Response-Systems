'use client';

import { useEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAlertStore } from '../../store/useAlertStore';
import { useTripStore } from '../../store/useTripStore';
import { getSocket } from '../../lib/socket';
import { SOCKET_EVENTS } from '@ambulane/shared';

export default function ClientInitializer() {
  const { initAuth, token } = useAuthStore();
  const { handleIncomingAlert, handleAmbulanceLocationUpdate, handleAlertExpired } = useAlertStore();
  const { fetchActiveTrip } = useTripStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!token) return;

    fetchActiveTrip();
    const socket = getSocket(token);

    // Socket Event Subscriptions
    socket.on(SOCKET_EVENTS.EMERGENCY_ALERT, (data) => {
      handleIncomingAlert(data);
    });

    socket.on(SOCKET_EVENTS.AMBULANCE_LOCATION, (data) => {
      handleAmbulanceLocationUpdate(data);
    });

    socket.on(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED, (data) => {
      handleAlertExpired(data);
    });

    return () => {
      socket.off(SOCKET_EVENTS.EMERGENCY_ALERT);
      socket.off(SOCKET_EVENTS.AMBULANCE_LOCATION);
      socket.off(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED);
    };
  }, [token, handleIncomingAlert, handleAmbulanceLocationUpdate, handleAlertExpired, fetchActiveTrip]);

  return null;
}
