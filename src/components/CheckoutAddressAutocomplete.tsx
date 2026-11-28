import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { BD_DISTRICTS } from '../data/catalog';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { useMapsEnabled } from './MapsProvider';
import { isMapsQuotaError, triggerMapsQuotaExceeded } from '../utils/mapsQuota';

interface CheckoutAddressAutocompleteProps {
  value: string;
  onChange: (val: string) => void;
  onSelectAddress: (info: { district?: string; area?: string; address: string }) => void;
}

const AutocompleteInner: React.FC<CheckoutAddressAutocompleteProps> = ({
  value,
  onChange,
  onSelectAddress,
}) => {
  const placesLib = useMapsLibrary('places');
  const [open, setOpen] = useState(false);
  const requestOpts = useMemo(() => ({ includedRegionCodes: ['bd'] }), []);
  const { suggestions, isLoading, resetSession } = useAutocompleteSuggestions(value, requestOpts);

  const handleSelect = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'addressComponents'],
      });

      const components = place.addressComponents || [];
      let matchedDistrict: string | undefined;
      let areaName = '';

      for (const comp of components) {
        const longName = comp.longText || '';
        const foundDistrict = BD_DISTRICTS.find(
          (d) =>
            longName.toLowerCase().includes(d.toLowerCase()) ||
            d.toLowerCase() === longName.replace(/\s*District$/i, '').toLowerCase()
        );
        if (foundDistrict) {
          matchedDistrict = foundDistrict;
        }
        if (
          !areaName &&
          (comp.types?.includes('sublocality') ||
            comp.types?.includes('sublocality_level_1') ||
            comp.types?.includes('locality'))
        ) {
          areaName = longName;
        }
      }

      const fullAddress =
        place.formattedAddress ||
        suggestion.placePrediction.text?.text ||
        value;

      onChange(fullAddress);
      onSelectAddress({
        district: matchedDistrict,
        area: areaName || undefined,
        address: fullAddress,
      });
      setOpen(false);
      resetSession();
    } catch (err) {
      if (isMapsQuotaError(err)) {
        triggerMapsQuotaExceeded();
      }
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          required
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 180)}
          placeholder="House, Road, Block / Landmark (Autocomplete enabled)"
          className="w-full bg-[#F7F3EC] border border-[#E9DFD1] pl-3.5 pr-9 py-2.5 text-sm focus:outline-none focus:border-[#B58A4A]"
        />
        <MapPin className="w-4 h-4 text-[#B58A4A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {open && (isLoading || suggestions.length > 0) && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#E9DFD1] shadow-lg z-30 max-h-56 overflow-y-auto">
          {isLoading && suggestions.length === 0 && (
            <div className="px-3.5 py-2.5 text-xs text-[#382318]/70">
              Searching Bangladesh addresses...
            </div>
          )}
          {suggestions.map((sug, idx) => {
            const label = sug.placePrediction?.text?.text || '';
            if (!label) return null;
            return (
              <button
                key={`${sug.placePrediction?.placeId || idx}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleSelect(sug)}
                className="w-full text-left px-3.5 py-2.5 text-xs text-[#24150F] hover:bg-[#F7F3EC] border-b border-[#E9DFD1]/60 last:border-b-0 flex items-start gap-2"
              >
                <MapPin className="w-3.5 h-3.5 text-[#B58A4A] mt-0.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const CheckoutAddressAutocomplete: React.FC<CheckoutAddressAutocompleteProps> = (
  props
) => {
  const mapsEnabled = useMapsEnabled();
  if (!mapsEnabled) {
    return (
      <input
        type="text"
        required
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder="House, Road, Block / Landmark"
        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
      />
    );
  }
  return <AutocompleteInner {...props} />;
};
