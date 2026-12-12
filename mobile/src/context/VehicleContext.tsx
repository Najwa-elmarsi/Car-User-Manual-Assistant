import React, { createContext, useContext, useState } from 'react';
import { Vehicle } from '../types';

interface VehicleContextValue {
  selectedVehicle: Vehicle | null;
  setSelectedVehicle: (vehicle: Vehicle | null) => void;
}

const VehicleContext = createContext<VehicleContextValue>({
  selectedVehicle: null,
  setSelectedVehicle: () => {},
});

export const VehicleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  return (
    <VehicleContext.Provider value={{ selectedVehicle, setSelectedVehicle }}>
      {children}
    </VehicleContext.Provider>
  );
};

export function useSelectedVehicle(): VehicleContextValue {
  return useContext(VehicleContext);
}
