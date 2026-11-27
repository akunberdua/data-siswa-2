'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletMapProps {
  latitude: number;
  longitude: number;
  label?: string;
  interactive?: boolean;
  onLocationChange?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export default function LeafletMap({
  latitude,
  longitude,
  label = 'Lokasi Rumah Saya',
  interactive = true,
  onLocationChange,
  heightClass = 'h-64 sm:h-72',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 14,
      zoomControl: true,
    });

    // OpenStreetMap free tiles (no API key required)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const customIcon = L.divIcon({
      className: 'custom-pin-marker',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#1f2937;color:#ffffff;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);margin-bottom:4px;">
            ${label}
          </div>
          <div style="width:18px;height:18px;background:#ef4444;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([latitude, longitude], {
      icon: customIcon,
      draggable: interactive,
    }).addTo(map);

    if (interactive && onLocationChange) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        onLocationChange(Number(lat.toFixed(4)), Number(lng.toFixed(4)));
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onLocationChange(Number(pos.lat.toFixed(4)), Number(pos.lng.toFixed(4)));
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync map & marker when coordinates change externally (e.g. quick city buttons or GPS)
  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      const current = markerRef.current.getLatLng();
      if (
        Math.abs(current.lat - latitude) > 0.0001 ||
        Math.abs(current.lng - longitude) > 0.0001
      ) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapRef.current.setView([latitude, longitude], mapRef.current.getZoom());
      }
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-gray-200 overflow-hidden z-10`}
    />
  );
}
