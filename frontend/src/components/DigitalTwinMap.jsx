// -----------------------------------------------------------------------
// DigitalTwinMap.jsx
// -----------------------------------------------------------------------
// WHAT: Central viewport of dashboard with MapLibre GL JS interactive map:
//         - Esri World Imagery maxzoom 17
//         - NATIVE WebGL GeoJSON Circle Layers for Site Dots:
//           Rendered directly inside WebGL canvas so dots are 100% locked
//           to terrain coordinates and NEVER shift or drift when zooming in/out or pitching!
//         - MapLibre Heatmap layer for Displacement Heat
//         - Tactical Controls Bar (Field Photo Report, Drone Patrol, Day/Night)
//         - Right-hand side panel containing Spatial Inspector & Emergency Road Rerouting
// SCOPE: Visual redesign to Console graphite theme. All data fetches and
//        WebGL setup unchanged from the previous version.
// -----------------------------------------------------------------------
import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mountain, CloudRain, Droplets, Satellite as SatelliteIcon,
  Route, Box, Loader2, Play, Pause, Sun, Moon, MapPin, Lock as LockIcon, Unlock, Camera, TrafficCone, AlertTriangle, ChevronDown,
} from "lucide-react";
import { getRiskColor, getRiskColorRgba, getRainStatus } from "../utils/colorUtils";
import { FieldPhotoModal } from "./FieldIntelligencePanel";

const MAP_LAYERS = [
  { id: "elevation", label: "3D Terrain", icon: Mountain },
  { id: "rainfall", label: "Rainfall Overlay", icon: CloudRain },
  { id: "soil", label: "Soil Nodes", icon: Droplets },
  { id: "displacement", label: "Displacement Heatmap", icon: SatelliteIcon },
  { id: "roads", label: "Road Status", icon: Route },
];

const MAP_LAYER_MIN_HEIGHT = 36; // Minimum touch target height for map layer buttons

const ALTERNATE_ROUTES = {
  "NER-003": "Detour via Melli - Jorethang bypass road (adds ~45 min)",
  "NER-004": "Detour via Algarah - Lava alternate hill road (adds ~70 min)",
  "NER-005": "Detour via Diphu - Haflong link road (adds ~90 min)",
  "NER-006": "Detour via Jatinga - Harangajao forest road (adds ~110 min)",
  "NER-007": "Detour via Tamenglong bypass track (adds ~60 min)",
  "NER-008": "Detour via Zubza - Chumukedima link road (adds ~40 min)",
  "NER-009": "Detour via Kolasib - Vairengte alternate road (adds ~55 min)",
  "NER-010": "Detour via Teliamura - Khowai link road (adds ~35 min)",
  "NER-011": "Detour via Dirang - Bomdila old cart road (adds ~120 min)",
  "NER-012": "Detour via Ledum - Pasighat farm road (adds ~50 min)",
};

function SourceTag({ source }) {
  const isLive = source === "live";
  return (
    <span
      className={`ml-1.5 rounded-sm px-1 py-0.5 text-[8.5px] font-medium uppercase tracking-wide ${
        isLive ? "bg-cool/15 text-cool" : "bg-line text-muted"
      }`}
    >
      {isLive ? "Live" : "Sim"}
    </span>
  );
}

function SectionHeading({ icon: Icon, children }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">
      <Icon size={13} className="text-cool/70" />
      {children}
    </h2>
  );
}

export default function DigitalTwinMap({
  rankedSites,
  activeLayers,
  onToggleLayer,
  selectedSite,
  onSelectSite,
  onOpenTerrainView,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const popupRef = useRef(null);
  const orbitAnimRef = useRef(null);

  const [isMapReady, setIsMapReady] = useState(false);
  const [isDroneOrbiting, setIsDroneOrbiting] = useState(false);
  const [isDaylight, setIsDaylight] = useState(false);
  const [isMapUnlocked, setIsMapUnlocked] = useState(true); // Default free zoom & pan active
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [showMobileRankings, setShowMobileRankings] = useState(false);

  const showElevation = activeLayers.includes("elevation");
  const showRainfall = activeLayers.includes("rainfall");
  const showDisplacement = activeLayers.includes("displacement");
  const showSoil = activeLayers.includes("soil");
  const showRoads = activeLayers.includes("roads");

  // ── Build MapLibre map once ────────────────────────────────────────────
  useEffect(() => {
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      maxZoom: 17,
      minZoom: 4,
      style: {
        version: 8,
        sources: {
          "esri-satellite": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 17,
            attribution: "© Esri, Maxar, Earthstar Geographics",
          },
          "esri-labels": {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 17,
          },
        },
        layers: [
          { id: "satellite", type: "raster", source: "esri-satellite" },
          { id: "labels", type: "raster", source: "esri-labels", paint: { "raster-opacity": 0.85 } },
        ],
      },
      center: [93.0, 25.8],
      zoom: 6.5,
      pitch: 35,
      bearing: -10,
      attributionControl: true,
    });

    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");

    map.on("load", () => {
      map.addSource("terrain-dem", {
        type: "raster-dem",
        tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
        tileSize: 256,
        encoding: "terrarium",
        maxzoom: 15,
      });

      map.addLayer({
        id: "sky",
        type: "sky",
        paint: {
          "sky-type": "atmosphere",
          "sky-atmosphere-color": "rgba(19, 20, 22, 1)",
          "sky-atmosphere-sun": [0.0, 90.0],
          "sky-atmosphere-sun-intensity": 5,
        },
      });

      setIsMapReady(true);
    });

    return () => {
      if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current);
      if (popupRef.current) popupRef.current.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Unlock/Lock map panning ───────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (isMapUnlocked) {
      map.scrollZoom.enable();
      map.dragPan.enable();
    } else {
      map.scrollZoom.disable();
      map.dragPan.disable();
    }
  }, [isMapUnlocked, isMapReady]);

  // ── Toggle 3D terrain ──────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    if (showElevation) {
      map.setTerrain({ source: "terrain-dem", exaggeration: 1.8 });
    } else {
      map.setTerrain(null);
    }
  }, [showElevation, isMapReady]);

  // ── Toggle Day / Night lighting ────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    if (map.getLayer("sky")) {
      map.setPaintProperty("sky", "sky-atmosphere-color", isDaylight ? "rgba(135, 206, 235, 1)" : "rgba(19, 20, 22, 1)");
      map.setPaintProperty("sky", "sky-atmosphere-sun-intensity", isDaylight ? 15 : 5);
    }
  }, [isDaylight, isMapReady]);

  // ── MapLibre Displacement Heatmap Layer ────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !rankedSites) return;

    const sourceId = "displacement-heatmap-src";
    const layerId = "displacement-heatmap-layer";

    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);

    if (showDisplacement) {
      const geojsonFeatures = rankedSites.map((site) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [site.lng, site.lat] },
        properties: {
          weight: site.telemetry.groundDisplacementMmPerMonth || 10,
        },
      }));

      map.addSource(sourceId, {
        type: "geojson",
        data: { type: "FeatureCollection", features: geojsonFeatures },
      });

      map.addLayer({
        id: layerId,
        type: "heatmap",
        source: sourceId,
        maxzoom: 17,
        paint: {
          "heatmap-weight": ["interpolate", ["linear"], ["get", "weight"], 0, 0.2, 45, 1.2],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 1, 15, 3],
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0, "rgba(var(--c-cool-rgb), 0)",
            0.2, "rgba(var(--c-cool-rgb), 0.5)",
            0.4, "rgba(var(--c-accent-rgb), 0.7)",
            0.7, "rgba(var(--c-critical-rgb), 0.85)",
            1.0, "rgba(var(--c-critical-rgb), 0.95)",
          ],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 4, 25, 12, 60],
          "heatmap-opacity": 0.85,
        },
      });
    }
  }, [showDisplacement, isMapReady, rankedSites]);

  // ── NATIVE WebGL GeoJSON Circle Layers for Site Dots ──────────────────
  // Replaces HTML DOM markers with WebGL layers so dots NEVER shift/drift on zoom or tilt!
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !rankedSites) return;

    const srcId = "native-site-dots-src";
    const glowLayerId = "native-site-dots-glow";
    const ringLayerId = "native-site-dots-ring";
    const dotLayerId = "native-site-dots-main";
    const rainSymbolLayerId = "native-site-rain-icon";

    const geojsonFeatures = rankedSites.map((site) => {
      const riskPercent = site.risk.failureProbabilityPercent;
      const color = getRiskColor(riskPercent);
      const rainStatus = getRainStatus(site.telemetry.rainfallLast24hMm, site.telemetry.rainfallNext6hMm);

      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [site.lng, site.lat] },
        properties: {
          siteId: site.siteId,
          name: site.name,
          state: site.state,
          riskPercent: riskPercent,
          color: color,
          isRaining: rainStatus.isRaining,
          rainLabel: rainStatus.label,
          rainIcon: rainStatus.icon,
          rainfall24h: site.telemetry.rainfallLast24hMm,
          soilSaturation: site.telemetry.soilSaturationPercent,
        },
      };
    });

    const geojsonData = { type: "FeatureCollection", features: geojsonFeatures };

    // Initial setup - only runs once when srcId doesn't exist
    if (!map.getSource(srcId)) {
      map.addSource(srcId, {
        type: "geojson",
        data: geojsonData,
      });

      // 1. Soft glowing aura behind dot
      map.addLayer({
        id: glowLayerId,
        type: "circle",
        source: srcId,
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 12, 12, 22],
          "circle-opacity": 0.35,
          "circle-blur": 0.8,
        },
      });

      // 2. Soil Saturation Ring (if soil layer is active)
      if (showSoil) {
        map.addLayer({
          id: ringLayerId,
          type: "circle",
          source: srcId,
          paint: {
            "circle-color": "transparent",
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 10, 12, 16],
            "circle-stroke-width": 2,
            "circle-stroke-color": "var(--c-cool)",
            "circle-stroke-opacity": 0.8,
          },
        });
      }

      // 3. Native Solid Dot Layer (WebGL rendered — 100% locked to earth!)
      map.addLayer({
        id: dotLayerId,
        type: "circle",
        source: srcId,
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 6, 12, 10],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 4. Cloud symbol layer when Rainfall Overlay is active
      if (showRainfall) {
        map.addLayer({
          id: rainSymbolLayerId,
          type: "symbol",
          source: srcId,
          layout: {
            "text-field": ["case", ["get", "isRaining"], ["get", "rainIcon"], "☁️"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 4, 14, 12, 22],
            "text-offset": [0, -1.4],
            "text-allow-overlap": true,
          },
        });
      }
    } else {
      // Update existing source data efficiently instead of removing/re-adding
      map.getSource(srcId).setData(geojsonData);

      // Conditionally add/remove optional layers based on showSoil/showRainfall
      if (showSoil && !map.getLayer(ringLayerId)) {
        map.addLayer({
          id: ringLayerId,
          type: "circle",
          source: srcId,
          paint: {
            "circle-color": "transparent",
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 10, 12, 16],
            "circle-stroke-width": 2,
            "circle-stroke-color": "var(--c-cool)",
            "circle-stroke-opacity": 0.8,
          },
        });
      } else if (!showSoil && map.getLayer(ringLayerId)) {
        map.removeLayer(ringLayerId);
      }

      if (showRainfall && !map.getLayer(rainSymbolLayerId)) {
        map.addLayer({
          id: rainSymbolLayerId,
          type: "symbol",
          source: srcId,
          layout: {
            "text-field": ["case", ["get", "isRaining"], ["get", "rainIcon"], "☁️"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 4, 14, 12, 22],
            "text-offset": [0, -1.4],
            "text-allow-overlap": true,
          },
        });
      } else if (!showRainfall && map.getLayer(rainSymbolLayerId)) {
        map.removeLayer(rainSymbolLayerId);
      }
    }

    // 5. Click event listener on WebGL dots
    const handleClick = (e) => {
      if (e.features && e.features.length > 0) {
        const siteId = e.features[0].properties.siteId;
        onSelectSite(siteId);
      }
    };

    const handleMouseEnter = (e) => {
      map.getCanvas().style.cursor = "pointer";

      if (e.features && e.features.length > 0) {
        const props = e.features[0].properties;
        const coords = e.features[0].geometry.coordinates;

        if (popupRef.current) popupRef.current.remove();

        popupRef.current = new maplibregl.Popup({ offset: 12, closeButton: false, className: "ner-popup" })
          .setLngLat(coords)
          .setHTML(`
            <div style="font-family:'Host Grotesk',sans-serif;font-size:11px;padding:4px 2px;">
              <strong style="color:var(--c-heading);">${props.name}</strong><br/>
              <div style="display:flex;align-items:center;gap:6px;margin-top:2px;">
                <span style="color:${props.color};font-family:'Atkinson Hyperlegible Mono',monospace;font-weight:700;font-size:12px;">
                  ${props.riskPercent}% Risk
                </span>
                <span style="color:var(--c-muted);font-size:10px;">${props.state}</span>
              </div>
              <div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--c-line);display:flex;align-items:center;justify-between;gap:8px;font-size:10px;">
                <span>Weather: ${props.rainIcon} <strong>${props.rainLabel}</strong></span>
                <span style="font-family:'Atkinson Hyperlegible Mono',monospace;color:var(--c-cool);">${props.rainfall24h}mm 24h</span>
              </div>
            </div>
          `)
          .addTo(map);
      }
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      if (popupRef.current) popupRef.current.remove();
    };

    map.on("click", dotLayerId, handleClick);
    map.on("mouseenter", dotLayerId, handleMouseEnter);
    map.on("mouseleave", dotLayerId, handleMouseLeave);

    return () => {
      if (mapRef.current !== map) return;
      try {
        if (map.getLayer(dotLayerId)) {
          map.off("click", dotLayerId, handleClick);
          map.off("mouseenter", dotLayerId, handleMouseEnter);
          map.off("mouseleave", dotLayerId, handleMouseLeave);
        }
      } catch {
        // Map was destroyed mid-cleanup — nothing left to detach.
      }
    };
  }, [rankedSites, isMapReady, showSoil, showRainfall, onSelectSite]);

  // ── Fly to selected site ───────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !selectedSite) return;
    map.flyTo({
      center: [selectedSite.lng, selectedSite.lat],
      zoom: 11,
      pitch: 52,
      bearing: -15,
      duration: 1200,
      essential: true,
    });
  }, [selectedSite?.siteId, isMapReady]);

  // ── 3D Drone Orbit Animation ───────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || !isDroneOrbiting) {
      if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current);
      return;
    }

    function rotateCamera() {
      map.setBearing((map.getBearing() + 0.25) % 360);
      orbitAnimRef.current = requestAnimationFrame(rotateCamera);
    }

    orbitAnimRef.current = requestAnimationFrame(rotateCamera);
    return () => {
      if (orbitAnimRef.current) cancelAnimationFrame(orbitAnimRef.current);
    };
  }, [isDroneOrbiting, isMapReady]);

  const selectedRainStatus = selectedSite
    ? getRainStatus(selectedSite.telemetry.rainfallLast24hMm, selectedSite.telemetry.rainfallNext6hMm)
    : null;

  const selectedRiskColor = selectedSite ? getRiskColor(selectedSite.risk.failureProbabilityPercent) : "var(--c-ok)";

  const blockedSites = rankedSites ? rankedSites.filter((site) => site.telemetry.roadStatus === "blocked") : [];

  return (
    <div className="flex h-full flex-col bg-bg">
      {/* Layer toggle bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10.5px] font-medium uppercase tracking-wide text-muted">
            Map Layers
          </span>
          {MAP_LAYERS.map((layer) => {
            const isActive = activeLayers.includes(layer.id);
            const Icon = layer.icon;
            return (
              <button
                key={layer.id}
                onClick={() => onToggleLayer(layer.id)}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-sm border px-3 py-1 text-[11px] transition-colors ${
                  isActive
                    ? "border-cool/50 bg-cool/10 text-cool"
                    : "border-line text-muted hover:border-faint hover:text-text"
                }`}
              >
                <Icon size={12} />
                {layer.label}
              </button>
            );
          })}
        </div>

        {/* Tactical Map Controls */}
        <div className="flex items-center gap-2">
          {/* Field Photo Report Modal Trigger Button */}
          <button
            onClick={() => setIsPhotoModalOpen(true)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-sm border border-cool/50 bg-cool/10 px-3 py-1 text-[11px] font-medium text-cool hover:bg-cool/20 transition-colors"
            title="Upload slope crack photo for AI analysis"
          >
            <Camera size={13} />
            <span>Field Photo Report</span>
          </button>

          {/* Map Lock / Unlock Toggle */}
          <button
            onClick={() => setIsMapUnlocked((prev) => !prev)}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              isMapUnlocked
                ? "border-cool/50 bg-cool/10 text-cool"
                : "border-line bg-surface/80 text-muted hover:border-faint"
            }`}
            title={isMapUnlocked ? "Free pan/zoom active" : "Map movement locked"}
          >
            {isMapUnlocked ? <Unlock size={12} /> : <LockIcon size={12} />}
            <span>{isMapUnlocked ? "Map Unlocked" : "Map Locked"}</span>
          </button>

          {/* Quick Location Jump Select */}
          {rankedSites && (
            <div className="relative flex min-h-[36px] items-center gap-1.5 rounded-sm border border-line bg-surface/80 px-2 py-1 text-[11px] text-text">
              <MapPin size={12} className="text-cool shrink-0" />
              <select
                value={selectedSite?.siteId || ""}
                onChange={(e) => onSelectSite(e.target.value)}
                className="bg-transparent text-text focus:outline-none cursor-pointer pr-1 text-[11px]"
              >
                {rankedSites.map((site) => (
                  <option key={site.siteId} value={site.siteId} className="bg-surface text-text">
                    {site.name} ({site.risk.failureProbabilityPercent}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3D Drone Patrol Orbit Button */}
          <button
            onClick={() => setIsDroneOrbiting((prev) => !prev)}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              isDroneOrbiting
                ? "border-accent/60 bg-accent/10 text-accent"
                : "border-line bg-surface/80 text-muted hover:border-faint hover:text-text"
            }`}
            title="Orbit camera 360° around selected hillside in 3D"
          >
            {isDroneOrbiting ? <Pause size={12} className="animate-pulse" /> : <Play size={12} />}
            <span>{isDroneOrbiting ? "Patrol Active" : "3D Drone Patrol"}</span>
          </button>

          {/* Day / Night lighting toggle */}
          <button
            onClick={() => setIsDaylight((prev) => !prev)}
            className="flex min-h-[36px] items-center gap-1 rounded-sm border border-line bg-surface/80 px-2 py-1 text-[11px] text-muted hover:border-faint hover:text-text transition-colors"
            title="Toggle Tactical Day/Night sky lighting"
          >
            {isDaylight ? <Sun size={12} className="text-accent" /> : <Moon size={12} className="text-cool" />}
          </button>
        </div>
      </div>

      <div className="flex min-h-0">
        {/* Map canvas — always visible; takes full width on mobile */}
        <div className="relative flex min-w-0 overflow-hidden" style={{ flexGrow: 1 }}>
          <div ref={mapContainerRef} className="h-full w-full" />

          {!isMapReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg z-20">
              <p className="flex items-center gap-2 text-xs text-muted">
                <Loader2 size={14} className="animate-spin text-cool" />
                Loading satellite terrain...
              </p>
            </div>
          )}


          {/* Radar sweep */}
          {isMapReady && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 animate-radar-sweep opacity-[0.12] z-10">
              <div
                className="h-full w-full"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0deg, transparent 300deg, var(--c-cool) 340deg, var(--c-cool) 360deg)",
                }}
              />
            </div>
          )}

          {/* Road connectivity legend */}
          {showRoads && isMapReady && (
            <div className="absolute bottom-10 left-4 z-20 flex gap-4 rounded-sm border border-line bg-surface/90 px-3 py-2 text-[10px] text-muted backdrop-blur-sm">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-4 rounded-sm bg-ok" /> Open Road
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-4 rounded-sm bg-critical" /> Blocked Road
              </span>
            </div>
          )}

          {/* Map info hint */}
          {isMapReady && (
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-sm border border-line/60 bg-surface/80 px-2.5 py-1 text-[9.5px] text-muted backdrop-blur font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-ok animate-pulse" />
              SATELLITE · 3D TERRAIN · LIVE MONITORING
              {selectedSite && (
                <span className="border-l border-line pl-2 text-cool">
                  SLOPE: {selectedSite.telemetry.slopeAngleDegrees}°
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right-hand side panel: Spatial Inspector & Emergency Road Rerouting */}
        {/* Hidden on mobile/tablet — inspector shows inline via map click, rerouting visible in analytics panel on desktop sidebar */}
        <aside className="hidden w-full flex-col border-t border-line bg-surface p-4 lg:flex lg:w-80 lg:border-l lg:shrink-0 lg:overflow-y-auto">
          {/* Spatial Inspector */}
          <AnimatePresence mode="wait">
            {selectedSite ? (
              <motion.div
                key={selectedSite.siteId}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
              >
                <p className="text-[10px] uppercase tracking-wide text-muted">Spatial Inspector</p>
                <h3 className="mt-1 font-display text-sm font-medium text-heading">{selectedSite.name}</h3>
                <p className="text-[11px] text-muted">
                  {selectedSite.state} · {selectedSite.corridor}
                </p>

                {/* Smooth green-to-red risk score badge */}
                <div
                  className="mt-3 inline-block rounded-sm px-2.5 py-1 font-mono text-xs font-medium ring-1"
                  style={{
                    color: selectedRiskColor,
                    backgroundColor: getRiskColorRgba(selectedSite.risk.failureProbabilityPercent, 0.12),
                    borderColor: selectedRiskColor,
                  }}
                >
                  {selectedSite.risk.failureProbabilityPercent}% Failure Probability
                </div>

                {/* Explicit Rain Status Card */}
                {selectedRainStatus && (
                  <div className={`mt-3 rounded-sm border p-2.5 ${selectedRainStatus.bgClass}`}>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium">
                        <span>{selectedRainStatus.icon}</span>
                        {selectedRainStatus.label}
                      </span>
                      <span className="font-mono text-[10.5px] font-medium">
                        {selectedRainStatus.detail}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-muted">
                      24h Total: <strong className="text-text">{selectedSite.telemetry.rainfallLast24hMm} mm</strong> | 6h Forecast: <strong className="text-text">{selectedSite.telemetry.rainfallNext6hMm} mm</strong>
                    </p>
                  </div>
                )}

                <dl className="mt-4 space-y-2 text-[11px]">
                  <InspectorRow
                    label="Slope Angle"
                    value={`${selectedSite.telemetry.slopeAngleDegrees}°`}
                    source={selectedSite.telemetry.dataSource?.slope}
                  />
                  <InspectorRow
                    label="Soil Saturation"
                    value={`${selectedSite.telemetry.soilSaturationPercent}%`}
                    source={selectedSite.telemetry.dataSource?.soil}
                  />
                  <InspectorRow
                    label="24h Rainfall"
                    value={`${selectedSite.telemetry.rainfallLast24hMm} mm`}
                    source={selectedSite.telemetry.dataSource?.weather}
                  />
                  <InspectorRow
                    label="Land Creep Rate"
                    value={`${selectedSite.telemetry.landCreepRateMmPerDay} mm/day`}
                    source={selectedSite.telemetry.dataSource?.satellite}
                  />
                  <InspectorRow
                    label="Road Status"
                    value={selectedSite.telemetry.roadStatus === "open" ? "Open" : "Blocked"}
                    valueClass={
                      selectedSite.telemetry.roadStatus === "open" ? "text-ok" : "text-critical"
                    }
                  />
                </dl>

                <button
                  onClick={() => onOpenTerrainView(selectedSite)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-sm border border-cool/50 bg-cool/10 px-3 py-2 text-[11px] font-medium text-cool transition-colors hover:bg-cool/20"
                >
                  <Box size={13} />
                  3D Terrain &amp; All Escape Routes
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex h-28 flex-col items-center justify-center gap-2 text-center border-b border-line/80 pb-4"
              >
                <SatelliteIcon size={20} className="text-muted" />
                <p className="text-[11px] text-muted">
                  Click any site marker on the satellite map to inspect its live data
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Emergency Road Rerouting Section on Right Side */}
          <section className="border-t border-line pt-4">
            <SectionHeading icon={TrafficCone}>Emergency Road Rerouting</SectionHeading>
            {blockedSites.length === 0 ? (
              <p className="mt-2 rounded-sm border border-line bg-surface/40 p-3 text-[11px] text-muted">
                All primary highways are currently open. No reroutes needed.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {blockedSites.map((site) => (
                  <li
                    key={site.siteId}
                    className="rounded-sm border border-critical/40 bg-critical/10 p-3 text-[11px]"
                  >
                    <p className="font-medium text-critical flex items-center gap-1.5">
                      <AlertTriangle size={12} className="shrink-0" />
                      {site.name} — road blocked
                    </p>
                    <p className="mt-1 text-muted leading-relaxed">
                      {ALTERNATE_ROUTES[site.siteId] ??
                        "No pre-mapped detour available. Dispatch a survey team."}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {/* Field Photo Report Modal */}
      <FieldPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
      />

      {/* Mobile rankings sheet — shown below map on small screens */}
      <div className="border-t border-line bg-surface lg:hidden">
        <button
          onClick={() => setShowMobileRankings((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60"
          aria-expanded={showMobileRankings}
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">Ranked sites</span>
          <ChevronDown size={13} className={`text-muted transition-transform duration-150 ${showMobileRankings ? "rotate-180" : ""}`} />
        </button>
        <AnimatePresence>
          {showMobileRankings && (
            <motion.ul
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              {(rankedSites ?? []).slice(0, 6).map((site) => {
                const riskColor = getRiskColor(site.risk.failureProbabilityPercent);
                return (
                  <li key={site.siteId}>
                    <button
                      onClick={() => { onSelectSite(site.siteId); setShowMobileRankings(false); }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2 [&:focus-visible]:outline [&:focus-visible]:outline-2 [&:focus-visible]:outline-accent/60 ${
                        selectedSite?.siteId === site.siteId ? "bg-surface-2" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-heading">{site.name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-faint">{site.state} · {site.telemetry.rainfallLast24hMm}mm 24h</p>
                      </div>
                      <span className="shrink-0 font-mono text-[12px] tabular-nums" style={{ color: riskColor }}>
                        {site.risk.failureProbabilityPercent}%
                      </span>
                    </button>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        .maplibregl-popup-content {
          background: var(--c-surface) !important;
          border: 1px solid var(--c-line) !important;
          border-radius: 3px !important;
          padding: 8px 12px !important;
          box-shadow: 0 8px 32px rgba(0,0,0,0.45) !important;
          color: var(--c-text);
        }
        .maplibregl-popup-tip { display: none !important; }
        .maplibregl-ctrl-attrib { font-size: 9px !important; }
      `}</style>
    </div>
  );
}

function InspectorRow({ label, value, valueClass = "text-heading", source }) {
  return (
    <div className="flex items-center justify-between border-b border-line pb-2">
      <dt className="text-muted">{label}</dt>
      <dd className={`flex items-center font-mono ${valueClass}`}>
        {value}
        {source && <SourceTag source={source} />}
      </dd>
    </div>
  );
}
