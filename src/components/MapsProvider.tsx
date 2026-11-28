import React, { createContext, useContext } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

interface MapsContextValue {
  hasApiKey: boolean;
}

const MapsContext = createContext<MapsContextValue>({ hasApiKey: false });

export function useMapsEnabled(): boolean {
  return useContext(MapsContext).hasApiKey;
}

interface MapsProviderProps {
  serverApiKey?: string;
  children: React.ReactNode;
}

export const MapsProvider: React.FC<MapsProviderProps> = ({ serverApiKey = '', children }) => {
  const envKey =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY
      ? String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY)
      : '';
  const apiKey = (envKey || serverApiKey || '').trim();

  if (!apiKey) {
    return (
      <MapsContext.Provider value={{ hasApiKey: false }}>
        {children}
      </MapsContext.Provider>
    );
  }

  return (
    <MapsContext.Provider value={{ hasApiKey: true }}>
      <APIProvider
        apiKey={apiKey}
        language="en"
        region="BD"
        libraries={['marker', 'places', 'routes']}
      >
        {children}
      </APIProvider>
    </MapsContext.Provider>
  );
};
