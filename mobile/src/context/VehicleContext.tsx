import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle } from '../types';

const SELECTED_VEHICLE_STORAGE_KEY = '@car_manual_assistant/selected_vehicle';

interface VehicleContextValue {
  selectedVehicle: Vehicle | null;
  setSelectedVehicle: (vehicle: Vehicle | null) => void;
}

const VehicleContext = createContext<VehicleContextValue>({
  selectedVehicle: null,
  setSelectedVehicle: () => {},
});

export const VehicleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedVehicle, setSelectedVehicleState] = useState<Vehicle | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SELECTED_VEHICLE_STORAGE_KEY)
      .then((raw) => {
        if (active && raw) {
          const parsed = JSON.parse(raw) as Vehicle;
          if (parsed && typeof parsed.id === 'number') {
            setSelectedVehicleState(parsed);
          }
        }
      })
      .catch(() => {
        // Ignore corrupted or unavailable storage
      });
    return () => {
      active = false;
    };
  }, []);

  const setSelectedVehicle = useCallback((vehicle: Vehicle | null) => {
    setSelectedVehicleState(vehicle);
    if (vehicle) {
      AsyncStorage.setItem(SELECTED_VEHICLE_STORAGE_KEY, JSON.stringify(vehicle)).catch(() => {
        // Non-fatal
      });
    } else {
      AsyncStorage.removeItem(SELECTED_VEHICLE_STORAGE_KEY).catch(() => {
        // Non-fatal
      });
    }
  }, []);

  return (
    <VehicleContext.Provider value={{ selectedVehicle, setSelectedVehicle }}>
      {children}
    </VehicleContext.Provider>
  );
};

export function useSelectedVehicle(): VehicleContextValue {
  return useContext(VehicleContext);
}
