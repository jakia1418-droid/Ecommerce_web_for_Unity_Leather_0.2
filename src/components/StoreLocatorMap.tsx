import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, MapPin, Navigation, Phone, X } from 'lucide-react';
import type { StoreSettings } from '../types';
import { useMapsEnabled } from './MapsProvider';
import { isMapsQuotaError, triggerMapsQuotaExceeded } from '../utils/mapsQuota';

const SHOWROOM_COORDS = { lat: 22.7010, lng: 90.3535 };

const ORIGIN_PRESETS: { label: string; coords: { lat: number; lng: number } }[] = [
  { label: 'Barishal Launch Ghat', coords: { lat: 22.6991, lng: 90.3714 } },
  { label: 'Nathullabad Bus Terminal', coords: { lat: 22.7195, lng: 90.3438 } },
  { label: 'Rupataly Bus Stand', coords: { lat: 22.6778, lng: 90.3442 } },
];

interface StoreLocatorMapProps {
  settings: StoreSettings;
  compact?: boolean;
}

interface RouteOverlayProps {
  origin: { lat: number; lng: number } | null;
  onRouteResult: (info: { distanceKm: string; durationMins: number } | null, error: string) => void;
}

const ShowroomRouteOverlay: React.FC<RouteOverlayProps> = ({ origin, onRouteResult }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!origin || !map || !routesLib) {
      return;
    }

    let cancelled = false;

    const request = {
      origin,
      destination: SHOWROOM_COORDS,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    const RouteClass = routesLib.Route as unknown as {
      computeRoutes: (req: typeof request) => Promise<{
        routes?: Array<{
          distanceMeters?: number;
          durationMillis?: number;
          viewport?: google.maps.LatLngBounds;
          createPolylines: () => google.maps.Polyline[];
        }>;
      }>;
    };

    RouteClass.computeRoutes(request)
      .then((res) => {
        if (cancelled) return;
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) {
          onRouteResult(null, 'No driving route found from that location.');
          return;
        }
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#B58A4A',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        const km = ((primaryRoute.distanceMeters || 0) / 1000).toFixed(1);
        const mins = Math.max(1, Math.round((primaryRoute.durationMillis || 0) / 60000));
        onRouteResult({ distanceKm: km, durationMins: mins }, '');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isMapsQuotaError(err)) {
          triggerMapsQuotaExceeded();
        }
        onRouteResult(null, 'Unable to calculate route right now.');
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [origin, map, routesLib, onRouteResult]);

  return null;
};

const InteractiveStoreMapInner: React.FC<StoreLocatorMapProps> = ({ settings, compact }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [routeOrigin, setRouteOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: string; durationMins: number } | null>(
    null
  );
  const [routeError, setRouteError] = useState('');

  const handleRouteResult = useCallback(
    (info: { distanceKm: string; durationMins: number } | null, error: string) => {
      setRouteInfo(info);
      setRouteError(error);
    },
    []
  );

  const handleLocateMe = () => {
    setRouteError('');
    if (!navigator.geolocation) {
      setRouteError('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRouteOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        setRouteError('Location permission denied. Choose a Barishal landmark below.');
      },
      { timeout: 8000 }
    );
  };

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${SHOWROOM_COORDS.lat},${SHOWROOM_COORDS.lng}`;

  return (
    <div className="bg-white border border-[#E9DFD1] overflow-hidden shadow-sm">
      <div className={`w-full relative ${compact ? 'h-[320px] sm:h-[340px]' : 'h-[380px] sm:h-[420px]'}`}>
        <GoogleMapView
          mapId="DEMO_MAP_ID"
          defaultCenter={SHOWROOM_COORDS}
          defaultZoom={16}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <AdvancedMarker
            ref={markerRef}
            position={SHOWROOM_COORDS}
            title={`${settings.storeName} Showroom`}
            onClick={() => setInfoOpen(true)}
          >
            <Pin background="#24150F" borderColor="#B58A4A" glyphColor="#E5B82E" />
          </AdvancedMarker>

          {routeOrigin && (
            <AdvancedMarker position={routeOrigin} title="Starting Point">
              <Pin background="#B58A4A" borderColor="#24150F" glyphColor="#FFFFFF" />
            </AdvancedMarker>
          )}

          {infoOpen && marker && (
            <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
              <div className="p-1 max-w-[230px] text-[#24150F] space-y-1.5">
                <div className="font-semibold text-xs uppercase tracking-wide text-[#24150F]">
                  {settings.storeName} Showroom
                </div>
                <div className="text-[11px] text-[#382318] leading-snug">
                  {settings.storeAddress}
                </div>
                <div className="text-[11px] text-[#382318]/90 tabular-nums">
                  Phone: {settings.storePhone}
                </div>
                <div className="text-[11px] text-[#382318]/80">
                  Hours: {settings.storeHours}
                </div>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B58A4A] underline pt-0.5"
                >
                  <span>Get Directions on Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </InfoWindow>
          )}

          <ShowroomRouteOverlay origin={routeOrigin} onRouteResult={handleRouteResult} />
        </GoogleMapView>
      </div>

      {/* Showroom Route & Transit Controls Bar */}
      <div className="px-4 py-3 bg-[#F7F3EC] border-t border-[#E9DFD1] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#24150F] text-[#F7F3EC] font-semibold hover:bg-[#382318]"
          >
            <Navigation className="w-3.5 h-3.5 text-[#E5B82E]" />
            <span>Route from My Location</span>
          </button>
          {ORIGIN_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setRouteError('');
                setRouteOrigin(preset.coords);
              }}
              className="px-2.5 py-1.5 bg-white border border-[#E9DFD1] text-[#24150F] hover:border-[#B58A4A]"
            >
              From {preset.label}
            </button>
          ))}
          {routeOrigin && (
            <button
              type="button"
              onClick={() => {
                setRouteOrigin(null);
                setRouteInfo(null);
                setRouteError('');
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[#382318]/80 hover:text-[#24150F]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 tabular-nums">
          {routeInfo && (
            <span className="font-semibold text-[#24150F]">
              Est. Drive: {routeInfo.distanceKm} km (~{routeInfo.durationMins} min)
            </span>
          )}
          {routeError && <span className="text-red-700">{routeError}</span>}
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#24150F] underline"
          >
            <span>Open Map</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};

export const StoreLocatorMap: React.FC<StoreLocatorMapProps> = ({ settings, compact }) => {
  const mapsEnabled = useMapsEnabled();
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${SHOWROOM_COORDS.lat},${SHOWROOM_COORDS.lng}`;

  if (!mapsEnabled) {
    return (
      <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#24150F]">
          <MapPin className="w-4 h-4 text-[#B58A4A]" />
          <span>{settings.storeName} — Barishal Showroom</span>
        </div>
        <p className="text-xs text-[#382318]/85 leading-relaxed">
          {settings.storeAddress}
        </p>
        <div className="flex flex-wrap gap-4 text-xs text-[#382318] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#B58A4A]" />
            {settings.storePhone}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#B58A4A]" />
            {settings.storeHours}
          </span>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return <InteractiveStoreMapInner settings={settings} compact={compact} />;
};
