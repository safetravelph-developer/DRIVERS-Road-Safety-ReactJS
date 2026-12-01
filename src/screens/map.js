import { useQuery, gql } from '@apollo/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import simpleheat from 'simpleheat';
import { useNavigate } from 'react-router-dom';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Circle,
  CircleMarker,
  Marker,
  MapContainer,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from 'react-leaflet';
import { FaDrawPolygon, FaLayerGroup, FaRegCircle, FaTrash } from 'react-icons/fa';
import RecordDialog from '../components/RecordDialog';
import ViewRecord from '../components/ViewRecord';
import customPinIcon from '../assets/pin.png';

const FIND_ALL_INCIDENTS_QUERY = gql`
  query findAllValidatedByFilterWithPagination1(
    $startDate: DateTime
    $endDate: DateTime
    $city: String
  ) {
    incident_findAllByFilterWithPagination(
      filters: {
        fromDate: $startDate
        toDate: $endDate
        isVerified: true
        city: $city
      }
      options: { paginationOption: { page: 1, resultsPerPage: 10000 } }
    ) {
      paginationDetails {
        page
        resultsPerPage
        totalCount
        hasPreviousPage
        hasNextPage
        previousPage
        nextPage
        numberOfPages
      }
      entities {
        id
        isVerified
        notes
        incidentDetails {
          id
          location {
            latitude
            longitude
            address
          }
          fromDateTime
          toDateTime
          weather
          light
          severities
          mainCause
          collisionType
          reportingAgency
          encoderEmail
          description
        }
        crashDiagram {
          crashType
          movementCode
        }
        parties {
          id
          name
          partyIndex
          vehicle {
            classification
            vehicleType
            make
            plateNumber
            model
            maneuver
            damages
          }
          adults {
            id
            firstName
            middleName
            lastName
            gender
            involvement
            address
            licenseNumber
            age
            driverError
            injury
            alchoholSuspicion
            drugsSuspicion
            seatbeltState
            hospital
          }
          minors {
            id
            firstName
            middleName
            lastName
            gender
            gradeLevel
            involvement
            address
            licenseNumber
            age
            driverError
            injury
            alchoholSuspicion
            drugsSuspicion
            seatbeltState
            hospital
          }
        }
      }
    }
  }
`;

const FIND_ALL_INCIDENTS_QUERY_1 = gql`
  query findAllValidatedByFilterWithPagination2(
    $startDate: DateTime
    $endDate: DateTime
    $city: String
  ) {
    incident_findAllByFilterWithPagination(
      filters: {
        fromDate: $startDate
        toDate: $endDate
        isVerified: true
        hasMinors: true
        city: $city
      }
      options: { paginationOption: { page: 1, resultsPerPage: 10000 } }
    ) {
      paginationDetails {
        page
        resultsPerPage
        totalCount
        hasPreviousPage
        hasNextPage
        previousPage
        nextPage
        numberOfPages
      }
      entities {
        id
        isVerified
        notes
        incidentDetails {
          id
          location {
            latitude
            longitude
            address
          }
          fromDateTime
          toDateTime
          weather
          light
          severities
          mainCause
          collisionType
          reportingAgency
          encoderEmail
          description
        }
        crashDiagram {
          crashType
          movementCode
        }
        parties {
          id
          name
          partyIndex
          vehicle {
            classification
            vehicleType
            make
            plateNumber
            model
            maneuver
            damages
          }
          adults {
            id
            firstName
            middleName
            lastName
            gender
            involvement
            address
            licenseNumber
            age
            driverError
            injury
            alchoholSuspicion
            drugsSuspicion
            seatbeltState
            hospital
          }
          minors {
            id
            firstName
            middleName
            lastName
            gender
            gradeLevel
            involvement
            address
            licenseNumber
            age
            driverError
            injury
            alchoholSuspicion
            drugsSuspicion
            seatbeltState
            hospital
          }
        }
      }
    }
  }
`;

const DEFAULT_CENTER = [14.5995, 120.9842]; // Manila[cite: 11]

// Haversine distance in meters between two [lat, lng] coordinates
function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Ray-casting point-in-polygon check for [lat, lng] inside array of [lat, lng] vertices
function isPointInPolygon(lat, lng, polygonPoints) {
  let inside = false;
  for (let i = 0, j = polygonPoints.length - 1; i < polygonPoints.length; j = i++) {
    const xi = polygonPoints[i][0];
    const yi = polygonPoints[i][1];
    const xj = polygonPoints[j][0];
    const yj = polygonPoints[j][1];

    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const formatLabel = (val) =>
  val
    ? String(val)
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : 'N/A';

function HeatmapLayer({ points }) {
  const map = useMapEvents({});

  useEffect(() => {
    if (!map || !points.length) return undefined;

    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '400';

    const pane = map.getPanes().overlayPane;
    pane.appendChild(canvas);

    const heat = new simpleheat(canvas);
    heat.radius(22, 16);
    heat.gradient({
      0.2: 'blue',
      0.4: 'cyan',
      0.6: 'lime',
      0.8: 'yellow',
      1.0: 'red',
    });

    const redraw = () => {
      const size = map.getSize();
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(canvas, topLeft);
      canvas.width = size.x;
      canvas.height = size.y;

      const data = points.map(([lat, lng, intensity = 1]) => {
        const pt = map.latLngToContainerPoint([lat, lng]);
        return [pt.x, pt.y, intensity];
      });

      heat.data(data);
      heat.max(Math.max(1, Math.min(10, points.length / 50)));
      heat.draw(0.35);
    };

    redraw();
    map.on('moveend zoomend resize', redraw);

    return () => {
      map.off('moveend zoomend resize', redraw);
      if (pane.contains(canvas)) {
        pane.removeChild(canvas);
      }
    };
  }, [map, points]);

  return null;
}

function FitCityBounds({ points, selectedCity }) {
  const map = useMapEvents({});

  useEffect(() => {
    if (!map || !points.length) return;
    const bounds = L.latLngBounds(points.map(([lat, lng]) => [lat, lng]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [map, points, selectedCity]);

  return null;
}

function MapInteractionHandler({
  drawMode,
  onMapClick,
  onMapMouseMove,
  onMapDoubleClick,
}) {
  useMapEvents({
    click(event) {
      onMapClick(event.latlng);
    },
    mousemove(event) {
      if (drawMode !== 'none') {
        onMapMouseMove(event.latlng);
      }
    },
    dblclick(event) {
      if (drawMode === 'polygon') {
        L.DomEvent.stopPropagation(event);
        onMapDoubleClick();
      }
    },
  });
  return null;
}

const MapComponent = () => {
  const startDate = sessionStorage.getItem('start-date-filter');
  const endDate = sessionStorage.getItem('end-date-filter');

  const [dialogIsOpen1, setDialogIsOpen1] = useState(false);
  const [dialogIsOpen6, setDialogIsOpen6] = useState(false);
  const [checkedBoxes, setCheckedBoxes] = useState([false, false, false, false]);
  const [showMarkers, setShowMarkers] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [queryData, setQueryData] = useState([]);
  const [heatmapPoints, setHeatmapPoints] = useState([]);
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const layerMenuRef = useRef(null);
  const incidentMarkerIcon = useMemo(
  () =>
    L.icon({
      iconUrl: customPinIcon,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -26],
    }),
  []
);
  const navigate = useNavigate();

const handleGoToReportsAndCharts = () => {
  if (activeGeofence) {
    sessionStorage.setItem('active-geofence', JSON.stringify(activeGeofence));
    sessionStorage.setItem(
      'geofence-incident-ids',
      JSON.stringify(displayedIncidents.map((inc) => inc.id))
    );
    window.dispatchEvent(new Event('geofenceChanged'));
  }
  // Update '/reports' or '/charts' to match your route path in App.js / router
  navigate('/reports');
};

  // Geofence states
  const [drawMode, setDrawMode] = useState('none'); // 'none' | 'polygon' | 'circle'
  const [draftPolygon, setDraftPolygon] = useState([]);
  const [draftCircleCenter, setDraftCircleCenter] = useState(null);
  const [hoverLatLng, setHoverLatLng] = useState(null);
  const [activeGeofence, setActiveGeofence] = useState(() => {
    try {
      const saved = sessionStorage.getItem('active-geofence');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // activeGeofence: { type: 'polygon', points: [[lat,lng], ...] } | { type: 'circle', center: [lat,lng], radius: meters }
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [expandedIncidentId, setExpandedIncidentId] = useState(null);

  const [selectedCity, setSelectedCity] = useState(
    () => sessionStorage.getItem('selected_menu3') || 'All'
  );

  useEffect(() => {
    const handleCityChange = () => {
      setSelectedCity(sessionStorage.getItem('selected_menu3') || 'All');
    };
    window.addEventListener('cityFilterChanged', handleCityChange);
    return () => window.removeEventListener('cityFilterChanged', handleCityChange);
  }, []);

  const { data: data1 } = useQuery(FIND_ALL_INCIDENTS_QUERY, {
    skip: !checkedBoxes[0] && !checkedBoxes[1],
    variables: { startDate, endDate, city: selectedCity },
  });

  const { data: data2 } = useQuery(FIND_ALL_INCIDENTS_QUERY_1, {
    skip: !checkedBoxes[2] && !checkedBoxes[3],
    variables: { startDate, endDate, city: selectedCity },
  });

  const selectedIncidents = useMemo(() => {
    if (checkedBoxes[0] || checkedBoxes[1]) {
      return data1?.incident_findAllByFilterWithPagination?.entities || [];
    }
    if (checkedBoxes[2] || checkedBoxes[3]) {
      return data2?.incident_findAllByFilterWithPagination?.entities || [];
    }
    return [];
  }, [checkedBoxes, data1, data2]);

  useEffect(() => {
    const validIncidents = selectedIncidents.filter((incident) => {
      const lat = Number(incident?.incidentDetails?.location?.latitude);
      const lng = Number(incident?.incidentDetails?.location?.longitude);
      return (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      );
    });

    setQueryData(validIncidents);
  }, [selectedIncidents]);

  // Filter displayed markers & heatmap points by active geofence when present
  const displayedIncidents = useMemo(() => {
    if (!activeGeofence) return queryData;

    return queryData.filter((incident) => {
      const lat = Number(incident.incidentDetails.location.latitude);
      const lng = Number(incident.incidentDetails.location.longitude);

      if (activeGeofence.type === 'circle') {
        const dist = getDistanceMeters(
          lat,
          lng,
          activeGeofence.center[0],
          activeGeofence.center[1]
        );
        return dist <= activeGeofence.radius;
      }

      if (activeGeofence.type === 'polygon') {
        return isPointInPolygon(lat, lng, activeGeofence.points);
      }

      return true;
    });
  }, [queryData, activeGeofence]);

  useEffect(() => {
    setHeatmapPoints(
      displayedIncidents.map((incident) => [
        Number(incident.incidentDetails.location.latitude),
        Number(incident.incidentDetails.location.longitude),
        1,
      ])
    );
  }, [displayedIncidents]);

  // Sync exact geofenced incident IDs to sessionStorage for Reports & Charts
  useEffect(() => {
    if (activeGeofence) {
      const ids = displayedIncidents.map((inc) => inc.id);
      sessionStorage.setItem('geofence-incident-ids', JSON.stringify(ids));
    } else {
      sessionStorage.removeItem('geofence-incident-ids');
    }
    window.dispatchEvent(new Event('geofenceChanged'));
  }, [activeGeofence, displayedIncidents]);

  // Comprehensive summary statistics for incidents inside the geofence
  const geofenceSummary = useMemo(() => {
    const causeCounts = {};
    const collisionCounts = {};
    let totalFatalities = 0;
    let totalInjuries = 0;
    let totalPersons = 0;
    let lowLightCount = 0;

    displayedIncidents.forEach((inc) => {
      const d = inc?.incidentDetails || {};
      const cause = formatLabel(d.mainCause);
      const collision = formatLabel(d.collisionType);
      const light = formatLabel(d.light);

      causeCounts[cause] = (causeCounts[cause] || 0) + 1;
      collisionCounts[collision] = (collisionCounts[collision] || 0) + 1;

      if (light === 'Night' || light === 'Dusk' || light === 'Dawn') {
        lowLightCount += 1;
      }

      const parties = inc?.parties || [];
      let incHasPersonFatal = false;

      parties.forEach((party) => {
        const people = [...(party?.adults || []), ...(party?.minors || [])];
        people.forEach((person) => {
          totalPersons += 1;
          const rawInjury = person?.injury ?? person?.Injury;
          const normInjury = rawInjury
            ? String(rawInjury).trim().toUpperCase().replace(/\s+/g, '_')
            : '';

          if (normInjury === 'FATAL') {
            totalFatalities += 1;
            incHasPersonFatal = true;
          } else if (normInjury === 'SERIOUS' || normInjury === 'MINOR') {
            totalInjuries += 1;
          }
        });
      });

      if (!incHasPersonFatal && (d.severities || []).includes('FATAL')) {
        totalFatalities += 1;
      }
    });

    const topCauseEntry = Object.entries(causeCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];

    return {
      totalIncidents: displayedIncidents.length,
      totalFatalities,
      totalInjuries,
      totalPersons,
      topCause: topCauseEntry
        ? `${topCauseEntry[0]} (${topCauseEntry[1]})`
        : 'N/A',
      lowLightPct:
        displayedIncidents.length > 0
          ? Math.round((lowLightCount / displayedIncidents.length) * 100)
          : 0,
    };
  }, [displayedIncidents]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (layerMenuRef.current && !layerMenuRef.current.contains(event.target)) {
        setLayerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

useEffect(() => {
  if (activeGeofence) {
    ensureIncidentsLayerActive();
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
  const handleCheckboxChange = (index) => {
    const updated = [false, false, false, false];
    updated[index] = !checkedBoxes[index];
    setCheckedBoxes(updated);
    setShowMarkers(updated[0] || updated[2]);
    setShowHeatmap(updated[1] || updated[3]);
    setSelectedMarker(null);
  };

  // Ensure at least "Incidents (all)" is loaded when drawing a geofence
  const ensureIncidentsLayerActive = () => {
    if (!checkedBoxes.some(Boolean)) {
      setCheckedBoxes([true, false, false, false]);
      setShowMarkers(true);
    }
  };

  const updateActiveGeofence = (geofence) => {
    setActiveGeofence(geofence);
    if (geofence) {
      sessionStorage.setItem('active-geofence', JSON.stringify(geofence));
    } else {
      sessionStorage.removeItem('active-geofence');
      sessionStorage.removeItem('geofence-incident-ids');
    }
    window.dispatchEvent(new Event('geofenceChanged'));
  };

  const startPolygonDraw = () => {
    ensureIncidentsLayerActive();
    updateActiveGeofence(null);
    setDraftCircleCenter(null);
    setDraftPolygon([]);
    setHoverLatLng(null);
    setDrawMode('polygon');
  };

  const finishPolygonDraw = () => {
    if (draftPolygon.length < 3) {
      alert('Click at least 3 points on the map to create a polygon geofence.');
      return;
    }
    updateActiveGeofence({ type: 'polygon', points: draftPolygon });
    setDraftPolygon([]);
    setHoverLatLng(null);
    setDrawMode('none');
    setSummaryModalOpen(true);
  };

  const startCircleDraw = () => {
    ensureIncidentsLayerActive();
    updateActiveGeofence(null);
    setDraftPolygon([]);
    setDraftCircleCenter(null);
    setHoverLatLng(null);
    setDrawMode('circle');
  };

  const clearGeofence = () => {
    setDrawMode('none');
    setDraftPolygon([]);
    setDraftCircleCenter(null);
    setHoverLatLng(null);
    updateActiveGeofence(null);
    setSummaryModalOpen(false);
    setExpandedIncidentId(null);
  };

  const handleMapClick = async ({ lat, lng }) => {
    // 1. Polygon Geofence Drawing Mode
    if (drawMode === 'polygon') {
      setDraftPolygon((prev) => [...prev, [lat, lng]]);
      return;
    }

    // 2. Circle Geofence Drawing Mode
    if (drawMode === 'circle') {
      if (!draftCircleCenter) {
        setDraftCircleCenter([lat, lng]);
      } else {
        const radius = Math.max(
          50,
          getDistanceMeters(
            draftCircleCenter[0],
            draftCircleCenter[1],
            lat,
            lng
          )
        );
        updateActiveGeofence({
          type: 'circle',
          center: draftCircleCenter,
          radius,
        });
        setDraftCircleCenter(null);
        setHoverLatLng(null);
        setDrawMode('none');
        setSummaryModalOpen(true);
      }
      return;
    }

    // 3. Pin New Incident Mode
    if (sessionStorage.getItem('record-button') !== 'clicked') return;

    sessionStorage.setItem('lat', String(lat));
    sessionStorage.setItem('lng', String(lng));
    sessionStorage.setItem('loc', `${lat.toFixed(6)}, ${lng.toFixed(6)}`);

    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}`;
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const result = await response.json();
        if (result?.display_name) {
          sessionStorage.setItem('loc', result.display_name);
        }
      }
    } catch (error) {
      console.error('Unable to retrieve the clicked location address:', error);
    }

    sessionStorage.setItem('record-button', 'not-clicked');
    window.dispatchEvent(new Event('pin-mode-changed'));
    setDialogIsOpen1(true);
  };

  const openViewRecord = (incident) => {
    sessionStorage.setItem('incident-id', incident.id);
    setDialogIsOpen6(true);
  };

  const draftCircleRadius =
    draftCircleCenter && hoverLatLng
      ? getDistanceMeters(
          draftCircleCenter[0],
          draftCircleCenter[1],
          hoverLatLng.lat,
          hoverLatLng.lng
        )
      : 0;

  return (
    <div style={{ position: 'relative', height: '95vh', width: '100%' }}>
      {/* Geofence Toolbar (Top-Left beside Leaflet Zoom controls) */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 54,
          zIndex: 1000,
          backgroundColor: '#ffffff',
          padding: '8px 10px',
          borderRadius: 6,
          border: '2px solid #5f6368',
          boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
        }}
      >
        <strong style={{ color: '#202124', marginRight: '4px' }}>
          Geofence Filter:
        </strong>

        <button
          type="button"
          onClick={startPolygonDraw}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '4px',
            border: '1px solid #1A73E8',
            backgroundColor: drawMode === 'polygon' ? '#1A73E8' : '#fff',
            color: drawMode === 'polygon' ? '#fff' : '#1A73E8',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          <FaDrawPolygon /> Polygon
        </button>

        <button
          type="button"
          onClick={startCircleDraw}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '4px',
            border: '1px solid #1A73E8',
            backgroundColor: drawMode === 'circle' ? '#1A73E8' : '#fff',
            color: drawMode === 'circle' ? '#fff' : '#1A73E8',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          <FaRegCircle /> Circle
        </button>

        {drawMode === 'polygon' && (
          <button
            type="button"
            onClick={finishPolygonDraw}
            style={{
              padding: '5px 10px',
              borderRadius: '4px',
              border: 'none',
              backgroundColor: '#137333',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Finish Polygon ({draftPolygon.length} pts)
          </button>
        )}

        {activeGeofence && (
          <>
          <button
            type="button"
            onClick={() => setSummaryModalOpen(true)}
            style={{
              padding: '5px 10px',
              borderRadius: '4px',
              border: 'none',
              backgroundColor: '#1A73E8',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            View Summary ({displayedIncidents.length})
          </button>
          <button
      type="button"
      onClick={handleGoToReportsAndCharts}
      style={{
        padding: '5px 10px',
        borderRadius: '4px',
        border: '1px solid #137333',
        backgroundColor: '#e6f4ea',
        color: '#137333',
        cursor: 'pointer',
        fontWeight: 600,
      }}
    >
      Reports &amp; Charts
    </button>
          </>
        )}

        {(drawMode !== 'none' || activeGeofence) && (
          <button
            type="button"
            onClick={clearGeofence}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              borderRadius: '4px',
              border: '1px solid #d93025',
              backgroundColor: '#fdecea',
              color: '#b71c1c',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            <FaTrash /> Clear
          </button>
        )}

        {drawMode === 'polygon' && (
          <span style={{ color: '#5f6368', marginLeft: '4px' }}>
            Click map to add vertices, then click <b>Finish Polygon</b>.
          </span>
        )}
        {drawMode === 'circle' && (
          <span style={{ color: '#5f6368', marginLeft: '4px' }}>
            {!draftCircleCenter
              ? 'Click center point on map.'
              : `Move mouse & click edge (${
                  draftCircleRadius >= 1000
                    ? `${(draftCircleRadius / 1000).toFixed(2)} km`
                    : `${Math.round(draftCircleRadius)} m`
                })`}
          </span>
        )}
      </div>

      {/* Layer Switcher Menu (Top-Right) */}
      <div
        ref={layerMenuRef}
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 1000,
          backgroundColor: '#fff',
          padding: 10,
          borderRadius: 5,
          border: '2px solid grey',
          fontSize: 13,
        }}
      >
        <button
          type="button"
          aria-label="Toggle map layers"
          style={{
            width: 30,
            height: 24,
            fontSize: 20,
            border: 'none',
            backgroundColor: 'white',
            cursor: 'pointer',
          }}
          onClick={() => setLayerMenuOpen((open) => !open)}
        >
          <FaLayerGroup />
        </button>

        {layerMenuOpen && (
          <div style={{ padding: 5, fontSize: 12 }}>
            {[
              'Incidents (all)',
              'Heatmap (all)',
              'Incidents (children only)',
              'Heatmap (children only)',
            ].map((label, index) => (
              <label key={label} style={{ display: 'block', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  checked={checkedBoxes[index]}
                  onChange={() => handleCheckboxChange(index)}
                />
                &nbsp;{label}
              </label>
            ))}
          </div>
        )}
      </div>

      <MapContainer
        center={DEFAULT_CENTER}
        zoom={11}
        scrollWheelZoom
        doubleClickZoom={drawMode !== 'polygon'}
        style={{
          position: 'absolute',
          width: '100%',
          height: '95vh',
          cursor: drawMode !== 'none' ? 'crosshair' : undefined,
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapInteractionHandler
          drawMode={drawMode}
          onMapClick={handleMapClick}
          onMapMouseMove={(latlng) => setHoverLatLng(latlng)}
          onMapDoubleClick={finishPolygonDraw}
        />
        <FitCityBounds points={heatmapPoints} selectedCity={selectedCity} />

        {/* Draft Polygon Preview */}
        {drawMode === 'polygon' && draftPolygon.length > 0 && (
          <>
            <Polyline
              positions={
                hoverLatLng
                  ? [...draftPolygon, [hoverLatLng.lat, hoverLatLng.lng]]
                  : draftPolygon
              }
              pathOptions={{ color: '#d93025', dashArray: '6, 6', weight: 2 }}
            />
            {draftPolygon.map((pt, idx) => (
              <CircleMarker
                key={idx}
                center={pt}
                radius={5}
                pathOptions={{
                  color: '#d93025',
                  fillColor: '#ffffff',
                  fillOpacity: 1,
                }}
              />
            ))}
          </>
        )}

        {/* Draft Circle Preview */}
        {drawMode === 'circle' && draftCircleCenter && draftCircleRadius > 0 && (
          <Circle
            center={draftCircleCenter}
            radius={draftCircleRadius}
            pathOptions={{
              color: '#d93025',
              fillColor: '#d93025',
              fillOpacity: 0.15,
              dashArray: '6, 6',
            }}
          />
        )}

        {/* Active Completed Geofence Overlay */}
        {activeGeofence?.type === 'polygon' && (
          <Polygon
            positions={activeGeofence.points}
            pathOptions={{
              color: '#1A73E8',
              fillColor: '#1A73E8',
              fillOpacity: 0.14,
              weight: 3,
            }}
          />
        )}
        {activeGeofence?.type === 'circle' && (
          <Circle
            center={activeGeofence.center}
            radius={activeGeofence.radius}
            pathOptions={{
              color: '#1A73E8',
              fillColor: '#1A73E8',
              fillOpacity: 0.14,
              weight: 3,
            }}
          />
        )}

        {/* Incident Markers */}
        {showMarkers &&
  displayedIncidents.map((incident) => {
    const lat = Number(incident.incidentDetails.location.latitude);
    const lng = Number(incident.incidentDetails.location.longitude);
    return (
      <Marker
        key={incident.id}
        position={[lat, lng]}
        icon={incidentMarkerIcon}
        eventHandlers={{
          click: () => setSelectedMarker(incident),
        }}
      >
        {selectedMarker?.id === incident.id && (
          <Popup
            eventHandlers={{
              remove: () => setSelectedMarker(null),
            }}
          >
            <div style={{ minWidth: 180 }}>
              <h3 style={{ margin: '0 0 8px' }}>
                {incident.incidentDetails.fromDateTime || 'Incident'}
              </h3>
              <p style={{ margin: '0 0 8px' }}>
                {incident.incidentDetails.location.address ||
                  'No address available'}
              </p>
              <button
                type="button"
                onClick={() => openViewRecord(incident)}
              >
                View
              </button>
            </div>
          </Popup>
        )}
      </Marker>
    );
  })}

        {showHeatmap && <HeatmapLayer points={heatmapPoints} />}
      </MapContainer>

      {/* Geofence Crash Summary Modal */}
      {summaryModalOpen && activeGeofence && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
            zIndex: 1300,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '960px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 8px 30px rgba(0,0,0,0.25)',
              overflow: 'hidden',
            }}
          >
{/* Header */}
<div
  style={{
    padding: '16px 20px',
    borderBottom: '1px solid #e0e0e0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    width: '100%',
    boxSizing: 'border-box',
  }}
>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', color: '#202124' }}>
                  Geofence Area Crash Incident Summary
                </h2>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: '12px',
                    color: '#5f6368',
                  }}
                >
                  Boundary Type:{' '}
                  <strong>
                    {activeGeofence.type === 'circle'
                      ? `Circle (${
                          activeGeofence.radius >= 1000
                            ? `${(activeGeofence.radius / 1000).toFixed(2)} km`
                            : `${Math.round(activeGeofence.radius)} m`
                        } radius)`
                      : `Custom Polygon (${activeGeofence.points.length} vertices)`}
                  </strong>
                </p>
              </div>
              
              {/* Group Reports & Charts right next to Close on the right */}
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginLeft: 'auto',
    }}
  >
              <button
    type="button"
    onClick={handleGoToReportsAndCharts}
    style={{
      padding: '6px 14px',
      borderRadius: '6px',
      border: 'none',
      backgroundColor: '#137333',
      color: '#fff',
      cursor: 'pointer',
      fontWeight: 600,
    }}
  >
    Reports &amp; Charts
  </button>
              <button
                type="button"
                onClick={() => setSummaryModalOpen(false)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '6px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Close
              </button>
            </div>
          </div>

            {/* Summary KPI Cards */}
            <div
              style={{
                padding: '16px 20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '12px',
                borderBottom: '1px solid #e0e0e0',
              }}
            >
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div style={{ fontSize: '11px', color: '#5f6368', fontWeight: 700 }}>
                  TOTAL INCIDENTS
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#1A73E8' }}>
                  {geofenceSummary.totalIncidents}
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div style={{ fontSize: '11px', color: '#5f6368', fontWeight: 700 }}>
                  FATALITIES
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#d93025' }}>
                  {geofenceSummary.totalFatalities}
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div style={{ fontSize: '11px', color: '#5f6368', fontWeight: 700 }}>
                  INJURED CASUALTIES
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f9ab00' }}>
                  {geofenceSummary.totalInjuries}
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div style={{ fontSize: '11px', color: '#5f6368', fontWeight: 700 }}>
                  PRIMARY CAUSE
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#202124',
                    marginTop: '6px',
                  }}
                >
                  {geofenceSummary.topCause}
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e0e0e0',
                }}
              >
                <div style={{ fontSize: '11px', color: '#5f6368', fontWeight: 700 }}>
                  LOW-LIGHT SHARE
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#202124' }}>
                  {geofenceSummary.lowLightPct}%
                </div>
              </div>
            </div>

            {/* Detailed Incident List inside Geofence */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {displayedIncidents.length === 0 ? (
                <p style={{ color: '#5f6368', textAlign: 'center', padding: '24px' }}>
                  No verified crash incidents fall inside this geofence boundary.
                </p>
              ) : (
                displayedIncidents.map((inc, idx) => {
                  const d = inc.incidentDetails || {};
                  const isExpanded = expandedIncidentId === inc.id;
                  const parties = inc.parties || [];

                  return (
                    <div
                      key={inc.id}
                      style={{
                        border: '1px solid #dadce0',
                        borderRadius: '8px',
                        padding: '14px',
                        marginBottom: '12px',
                        backgroundColor: '#fff',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '12px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#202124' }}>
                            #{idx + 1} • {d.fromDateTime || 'Unknown Date/Time'}
                          </div>
                          <div style={{ fontSize: '13px', color: '#5f6368', marginTop: '2px' }}>
                            {d.location?.address ||
                              `${d.location?.latitude}, ${d.location?.longitude}`}
                          </div>
                          <div style={{ fontSize: '12px', marginTop: '6px', color: '#202124' }}>
                            <strong>Main Cause:</strong> {formatLabel(d.mainCause)} •{' '}
                            <strong>Collision:</strong> {formatLabel(d.collisionType)} •{' '}
                            <strong>Severity:</strong>{' '}
                            {(d.severities || []).map(formatLabel).join(', ') || 'N/A'} •{' '}
                            <strong>Weather/Light:</strong> {formatLabel(d.weather)} /{' '}
                            {formatLabel(d.light)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIncidentId(isExpanded ? null : inc.id)
                            }
                            style={{
                              padding: '5px 10px',
                              borderRadius: '5px',
                              border: '1px solid #1A73E8',
                              backgroundColor: '#fff',
                              color: '#1A73E8',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          >
                            {isExpanded ? 'Hide Details' : 'All Details'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openViewRecord(inc)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '5px',
                              border: 'none',
                              backgroundColor: '#1A73E8',
                              color: '#fff',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          >
                            Full Record Modal
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div
                          style={{
                            marginTop: '12px',
                            paddingTop: '12px',
                            borderTop: '1px solid #eee',
                            fontSize: '12px',
                            color: '#202124',
                          }}
                        >
                          <p style={{ margin: '0 0 6px' }}>
                            <strong>Reporting Agency:</strong>{' '}
                            {formatLabel(d.reportingAgency)} |{' '}
                            <strong>Encoder:</strong> {d.encoderEmail || 'N/A'} |{' '}
                            <strong>Coordinates:</strong> {d.location?.latitude},{' '}
                            {d.location?.longitude}
                          </p>
                          <p style={{ margin: '0 0 6px' }}>
                            <strong>Description:</strong> {d.description || 'None'} |{' '}
                            <strong>Notes:</strong> {inc.notes || 'None'}
                          </p>
                          <p style={{ margin: '0 0 10px' }}>
                            <strong>Crash Type:</strong>{' '}
                            {formatLabel(inc.crashDiagram?.crashType)} |{' '}
                            <strong>Movement Code:</strong>{' '}
                            {inc.crashDiagram?.movementCode || 'N/A'}
                          </p>

                          <strong>Involved Parties ({parties.length}):</strong>
                          {parties.length === 0 ? (
                            <p style={{ margin: '4px 0', color: '#5f6368' }}>
                              No party records attached.
                            </p>
                          ) : (
                            parties.map((p, pIdx) => {
                              const adults = p.adults || [];
                              const minors = p.minors || [];
                              return (
                                <div
                                  key={p.id || pIdx}
                                  style={{
                                    marginTop: '6px',
                                    padding: '8px',
                                    backgroundColor: '#f8f9fa',
                                    borderRadius: '6px',
                                  }}
                                >
                                  <div>
                                    <strong>Party {pIdx + 1}:</strong>{' '}
                                    {p.vehicle
                                      ? `${formatLabel(p.vehicle.vehicleType)} (${
                                          p.vehicle.make || 'Unknown Make'
                                        } ${p.vehicle.model || ''} • Plate: ${
                                          p.vehicle.plateNumber || 'N/A'
                                        } • Maneuver: ${formatLabel(
                                          p.vehicle.maneuver
                                        )})`
                                      : 'No vehicle info'}
                                  </div>
                                  {adults.map((a, aIdx) => (
                                    <div key={a.id || aIdx} style={{ marginTop: '4px' }}>
                                      • <strong>Adult ({formatLabel(a.involvement)}):</strong>{' '}
                                      {a.firstName} {a.lastName} | Age:{' '}
                                      {a.age ?? a.Age ?? 'N/A'} | Sex:{' '}
                                      {formatLabel(a.gender)} | Injury:{' '}
                                      <strong>
                                        {formatLabel(a.injury ?? a.Injury)}
                                      </strong>{' '}
                                      | Error: {formatLabel(a.driverError)}
                                    </div>
                                  ))}
                                  {minors.map((m, mIdx) => (
                                    <div key={m.id || mIdx} style={{ marginTop: '4px' }}>
                                      • <strong>Minor ({formatLabel(m.involvement)}):</strong>{' '}
                                      {m.firstName} {m.lastName} | Age:{' '}
                                      {m.age ?? m.Age ?? 'N/A'} | Grade:{' '}
                                      {formatLabel(m.gradeLevel)} | Injury:{' '}
                                      <strong>
                                        {formatLabel(m.injury ?? m.Injury)}
                                      </strong>
                                    </div>
                                  ))}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <RecordDialog
        open={dialogIsOpen1}
        onClose={() => setDialogIsOpen1(false)}
      />
      <ViewRecord
        open={dialogIsOpen6}
        onClose={() => setDialogIsOpen6(false)}
      />
    </div>
  );
};

export default MapComponent;