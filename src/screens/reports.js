import * as React from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header';
import ReportDialog from '../components/ReportDialog';
import { PHILIPPINES_LOCATIONS } from '../data/philippinesLocations';
import { useQuery, gql } from '@apollo/client';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import {
  CHART_PD_2017,
  CHART_PD_2018,
  CHART_PD_2019,
  CHART_FATAL_2017,
  CHART_FATAL_2018,
  CHART_FATAL_2019,
  CHART_INJURY_2017,
  CHART_INJURY_2018,
  CHART_INJURY_2019,
} from '../query_and_mutations/charts_mutation';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const GET_CHART_SUMMARY_WITH_MINORS = gql`
  query sampleChartSummaryWithMinors(
    $startDate: DateTime
    $endDate: DateTime
    $childChecker: Boolean
  ) {
    incident_findAllByFilterWithPagination(
      filters: {
        fromDate: $startDate
        toDate: $endDate
        isVerified: true
        hasMinors: $childChecker
      }
      options: { paginationOption: { page: 1, resultsPerPage: 10000 } }
    ) {
      paginationDetails {
        totalCount
      }
      entities {
        id
        incidentDetails {
          id
          mainCause
          collisionType
          reportingAgency
          weather
          light
          severities
          encoderEmail
          location {
            address
            latitude
            longitude
          }
          fromDateTime
        }
        parties {
          adults {
            age
            injury
          }
          minors {
            age
            injury
          }
        }
      }
    }
  }
`;

const GET_CHART_SUMMARY_ALL = gql`
  query sampleChartSummaryAll($startDate: DateTime, $endDate: DateTime) {
    incident_findAllByFilterWithPagination(
      filters: { fromDate: $startDate, toDate: $endDate, isVerified: true }
      options: { paginationOption: { page: 1, resultsPerPage: 10000 } }
    ) {
      paginationDetails {
        totalCount
      }
      entities {
        id
        incidentDetails {
          id
          mainCause
          collisionType
          reportingAgency
          weather
          light
          severities
          encoderEmail
          location {
            address
            latitude
            longitude
          }
          fromDateTime
        }
        parties {
          adults {
            age
            injury
          }
          minors {
            age
            injury
          }
        }
      }
    }
  }
`;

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
const formatEnumLabel = (val) =>
  val
    ? String(val)
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Unknown';

const normalizeText = (str) =>
  String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export default function Report() {
const [open, setOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState('all'); // 'all' | 'charts' | 'table'
  const [chartType, setChartType] = React.useState('bar');

  // Filter States: Region, Province, City, Date From - To
  const [selectedRegion, setSelectedRegion] = React.useState('');
  const [selectedProvince, setSelectedProvince] = React.useState('');
  const [selectedCity, setSelectedCity] = React.useState('');
const [dateFrom, setDateFrom] = React.useState(() => {
    const stored = sessionStorage.getItem('start-date-filter');
    if (!stored || stored === 'null' || stored === 'undefined') return '';
    return stored.slice(0, 10);
  });
  const [dateTo, setDateTo] = React.useState(() => {
    const stored = sessionStorage.getItem('end-date-filter');
    if (!stored || stored === 'null' || stored === 'undefined') return '';
    return stored.slice(0, 10);
  });

  // Table Pagination & Sorting
  const [page, setPage] = React.useState(1);
  const pageSize = 30;
  const [sortDirection, setSortDirection] = React.useState('DESC');

  // React.useEffect(() => {
  //   const reportFilter = sessionStorage.getItem('report-filter');
  //   setOpen(reportFilter === null);
  // }, []);

  const handleClose = () => setOpen(false);
  
  const [activeGeofence, setActiveGeofence] = React.useState(() => {
    try {
      const saved = sessionStorage.getItem('active-geofence');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [geofenceIncidentIds, setGeofenceIncidentIds] = React.useState(() => {
    try {
      const saved = sessionStorage.getItem('geofence-incident-ids');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const childFilter = sessionStorage.getItem('childFilter');
  const childChecker = childFilter === 'true';

const startDateVar =
  !activeGeofence && dateFrom ? `${dateFrom} 00:00:00` : null;
const endDateVar =
  !activeGeofence && dateTo ? `${dateTo} 23:59:59` : null;

  // Query verified dataset for the selected date range
  const chartQueryToUse = childChecker
    ? GET_CHART_SUMMARY_WITH_MINORS
    : GET_CHART_SUMMARY_ALL;

  const {
    loading: chartLoading,
    error,
    data: chartData,
  } = useQuery(chartQueryToUse, {
    fetchPolicy: 'network-only',
    variables: {
      startDate: startDateVar,
      endDate: endDateVar,
      childChecker,
    },
  });


React.useEffect(() => {
  const syncGeofence = () => {
    try {
      const savedGeo = sessionStorage.getItem('active-geofence');
      const savedIds = sessionStorage.getItem('geofence-incident-ids');
      setActiveGeofence(savedGeo ? JSON.parse(savedGeo) : null);
      setGeofenceIncidentIds(savedIds ? JSON.parse(savedIds) : null);
      setPage(1);
    } catch {
      setActiveGeofence(null);
      setGeofenceIncidentIds(null);
    }
  };
  window.addEventListener('geofenceChanged', syncGeofence);
  return () => window.removeEventListener('geofenceChanged', syncGeofence);
}, []);

const handleClearGeofence = () => {
  sessionStorage.removeItem('active-geofence');
  sessionStorage.removeItem('geofence-incident-ids');
  setActiveGeofence(null);
  setGeofenceIncidentIds(null);
  setPage(1);
  window.dispatchEvent(new Event('geofenceChanged'));
};

  // Historical Severity Queries
  const { data: PD_2017 } = useQuery(CHART_PD_2017);
  const { data: PD_2018 } = useQuery(CHART_PD_2018);
  const { data: PD_2019 } = useQuery(CHART_PD_2019);
  const { data: Fatal_2017 } = useQuery(CHART_FATAL_2017);
  const { data: Fatal_2018 } = useQuery(CHART_FATAL_2018);
  const { data: Fatal_2019 } = useQuery(CHART_FATAL_2019);
  const { data: Injury_2017 } = useQuery(CHART_INJURY_2017);
  const { data: Injury_2018 } = useQuery(CHART_INJURY_2018);
  const { data: Injury_2019 } = useQuery(CHART_INJURY_2019);

  // Cascading Province & City dropdown lists
  const availableProvinces = React.useMemo(() => {
    if (!selectedRegion) {
      return PHILIPPINES_LOCATIONS.flatMap((r) => r.provinces).sort((a, b) =>
        a.province.localeCompare(b.province)
      );
    }
    const regionObj = PHILIPPINES_LOCATIONS.find(
      (r) => r.region === selectedRegion
    );
    return regionObj ? regionObj.provinces : [];
  }, [selectedRegion]);

  const availableCities = React.useMemo(() => {
    let provincesToScan = availableProvinces;
    if (selectedProvince) {
      provincesToScan = availableProvinces.filter(
        (p) => p.province === selectedProvince
      );
    }
    const cities = provincesToScan.flatMap((p) => p.cities);
    return Array.from(new Set(cities)).sort((a, b) => a.localeCompare(b));
  }, [availableProvinces, selectedProvince]);

  const handleRegionChange = (e) => {
    setSelectedRegion(e.target.value);
    setSelectedProvince('');
    setSelectedCity('');
    setPage(1);
  };

  const handleProvinceChange = (e) => {
    const prov = e.target.value;
    setSelectedProvince(prov);
    setSelectedCity('');
    setPage(1);
    if (prov && !selectedRegion) {
      const matchedRegion = PHILIPPINES_LOCATIONS.find((r) =>
        r.provinces.some((p) => p.province === prov)
      );
      if (matchedRegion) setSelectedRegion(matchedRegion.region);
    }
  };

  const handleCityChange = (e) => {
    const city = e.target.value;
    setSelectedCity(city);
    setPage(1);
    if (city) {
      for (const reg of PHILIPPINES_LOCATIONS) {
        const matchedProv = reg.provinces.find((p) => p.cities.includes(city));
        if (matchedProv) {
          if (!selectedRegion) setSelectedRegion(reg.region);
          if (!selectedProvince) setSelectedProvince(matchedProv.province);
          break;
        }
      }
    }
  };

  const handleDateFromChange = (e) => {
    const val = e.target.value;
    setDateFrom(val);
    setPage(1);
    if (val) {
      sessionStorage.setItem('start-date-filter', `${val} 00:00:00`);
    } else {
      sessionStorage.removeItem('start-date-filter');
    }
  };

  const handleDateToChange = (e) => {
    const val = e.target.value;
    setDateTo(val);
    setPage(1);
    if (val) {
      sessionStorage.setItem('end-date-filter', `${val} 23:59:59`);
    } else {
      sessionStorage.removeItem('end-date-filter');
    }
  };

  const handleResetFilters = () => {
    setSelectedRegion('');
    setSelectedProvince('');
    setSelectedCity('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    sessionStorage.removeItem('start-date-filter');
    sessionStorage.removeItem('end-date-filter');
  };

  const rawEntities =
    chartData?.incident_findAllByFilterWithPagination?.entities || [];

  // Apply Region, Province, City, and Date From-To filters across the dataset
  const filteredEntities = React.useMemo(() => {
    // Precompute matching keywords for Region / Province / City
    let regionTokens = [];
    if (selectedRegion && !selectedProvince && !selectedCity) {
      const regObj = PHILIPPINES_LOCATIONS.find(
        (r) => r.region === selectedRegion
      );
      if (regObj) {
        regionTokens = [
          normalizeText(regObj.region),
          ...regObj.provinces.map((p) => normalizeText(p.province)),
          ...regObj.provinces.flatMap((p) =>
            p.cities.map((c) => normalizeText(c))
          ),
        ];
      }
    }

    let provinceTokens = [];
    if (selectedProvince && !selectedCity) {
      const provObj = availableProvinces.find(
        (p) => p.province === selectedProvince
      );
      provinceTokens = provObj
        ? [
            normalizeText(provObj.province),
            ...provObj.cities.map((c) => normalizeText(c)),
          ]
        : [normalizeText(selectedProvince)];
    }

    const cityToken = selectedCity
      ? normalizeText(selectedCity.replace(/\s+city$/i, ''))
      : '';

    const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;

return rawEntities.filter((inc) => {
      const d = inc?.incidentDetails || {};

      // If a Map Geofence is active, match the exact incident IDs from the map
      if (activeGeofence && Array.isArray(geofenceIncidentIds)) {
        if (!geofenceIncidentIds.includes(inc.id)) return false;
      }

      const addr = normalizeText(d.location?.address);

      // Date check
      if ((fromTs || toTs) && d.fromDateTime) {
        const incTs = new Date(d.fromDateTime).getTime();
        if (!Number.isNaN(incTs)) {
          if (fromTs && incTs < fromTs) return false;
          if (toTs && incTs > toTs) return false;
        }
      }

      // Geographic check (most specific filter wins)
      if (cityToken) {
        return addr.includes(cityToken);
      }
      if (provinceTokens.length > 0) {
        return provinceTokens.some((token) => token && addr.includes(token));
      }
      if (regionTokens.length > 0) {
        return regionTokens.some((token) => token && addr.includes(token));
      }
      return true;
    });
  }, [
    rawEntities,
    selectedRegion,
    selectedProvince,
    selectedCity,
    availableProvinces,
    dateFrom,
    dateTo,
  ]);

  // Sort and paginate filteredEntities for the Detailed Incident Report Table
  const sortedTableEntities = React.useMemo(() => {
    const copy = [...filteredEntities];
    copy.sort((a, b) => {
      const tA = new Date(a?.incidentDetails?.fromDateTime || 0).getTime();
      const tB = new Date(b?.incidentDetails?.fromDateTime || 0).getTime();
      return sortDirection === 'ASC' ? tA - tB : tB - tA;
    });
    return copy;
  }, [filteredEntities, sortDirection]);

  const totalCount = filteredEntities.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const paginatedEntities = sortedTableEntities.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  // Compute multi-dimensional analytics from the FULL filtered dataset
  const analytics = React.useMemo(() => {
    const causeCounts = {};
    const lightCounts = {};
    const hourlyCounts = Array(24).fill(0);
    const casualtyAgeBuckets = {
      '0–12 (Child)': 0,
      '13–17 (Youth)': 0,
      '18–29 (Young Adult)': 0,
      '30–44 (Adult)': 0,
      '45–59 (Middle-Aged)': 0,
      '60+ (Senior)': 0,
      Unknown: 0,
    };

    let totalFatalities = 0;

    const recordPersonAge = (person) => {
      if (!person) return;

      const rawInjury = person.injury ?? person.Injury;
      const normalizedInjury = rawInjury
        ? String(rawInjury).trim().toUpperCase().replace(/\s+/g, '_')
        : '';

      if (normalizedInjury === 'FATAL') {
        totalFatalities += 1;
      }

      if (normalizedInjury === 'NOT_INJURED') return;

      const rawAge = person.age ?? person.Age;
      const age = Number(rawAge);
      if (
        rawAge === null ||
        rawAge === undefined ||
        rawAge === '' ||
        Number.isNaN(age)
      ) {
        casualtyAgeBuckets.Unknown += 1;
      } else if (age <= 12) {
        casualtyAgeBuckets['0–12 (Child)'] += 1;
      } else if (age <= 17) {
        casualtyAgeBuckets['13–17 (Youth)'] += 1;
      } else if (age <= 29) {
        casualtyAgeBuckets['18–29 (Young Adult)'] += 1;
      } else if (age <= 44) {
        casualtyAgeBuckets['30–44 (Adult)'] += 1;
      } else if (age <= 59) {
        casualtyAgeBuckets['45–59 (Middle-Aged)'] += 1;
      } else {
        casualtyAgeBuckets['60+ (Senior)'] += 1;
      }
    };

    filteredEntities.forEach((inc) => {
      const d = inc?.incidentDetails || {};
      const cause = formatEnumLabel(d.mainCause);
      const light = formatEnumLabel(d.light);

      causeCounts[cause] = (causeCounts[cause] || 0) + 1;
      lightCounts[light] = (lightCounts[light] || 0) + 1;

      if (d.fromDateTime) {
        const parsed = new Date(d.fromDateTime);
        if (!Number.isNaN(parsed.getTime())) {
          hourlyCounts[parsed.getHours()] += 1;
        }
      }

      const partiesList = inc?.parties || [];
      if (
        partiesList.length === 0 &&
        (d.severities || []).includes('FATAL')
      ) {
        totalFatalities += 1;
      }

      partiesList.forEach((party) => {
        (party?.adults || []).forEach(recordPersonAge);
        (party?.minors || []).forEach(recordPersonAge);
      });
    });

    const getTopKey = (obj) => {
      const entries = Object.entries(obj)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1]);
      return entries.length > 0 ? `${entries[0][0]} (${entries[0][1]})` : 'N/A';
    };

    const lowLightCount =
      (lightCounts['Night'] || 0) +
      (lightCounts['Dusk'] || 0) +
      (lightCounts['Dawn'] || 0);
    const lowLightPct =
      filteredEntities.length > 0
        ? Math.round((lowLightCount / filteredEntities.length) * 100)
        : 0;

    return {
      causeCounts,
      casualtyAgeBuckets,
      lightCounts,
      hourlyCounts,
      topCause: getTopKey(causeCounts),
      totalFatalities,
      lowLightPct,
    };
  }, [filteredEntities]);

  const handlePageChange = (event) => {
    const newPage = Number(event.target.value);
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handleSortChange = (direction) => {
    setSortDirection(direction);
    setPage(1);
  };

  const severityPieColors = [
    'rgba(26, 115, 232, 0.75)',
    'rgba(217, 48, 37, 0.75)',
    'rgba(249, 171, 0, 0.75)',
  ];

  const severityPieBorders = [
    'rgba(26, 115, 232, 1)',
    'rgba(217, 48, 37, 1)',
    'rgba(249, 171, 0, 1)',
  ];

  const historicalSeverityData = {
    labels: ['Property Damage', 'Fatal', 'Injury'],
    datasets: [
      {
        label: '2017',
        data: [
          PD_2017?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Fatal_2017?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Injury_2017?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
        ],
        backgroundColor:
          chartType === 'pie' ? severityPieColors : 'rgba(26, 115, 232, 0.55)',
        borderColor:
          chartType === 'pie' ? severityPieBorders : 'rgba(26, 115, 232, 1)',
        borderWidth: 1,
      },
      {
        label: '2018',
        data: [
          PD_2018?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Fatal_2018?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Injury_2018?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
        ],
        backgroundColor:
          chartType === 'pie' ? severityPieColors : 'rgba(153, 102, 255, 0.55)',
        borderColor:
          chartType === 'pie' ? severityPieBorders : 'rgba(153, 102, 255, 1)',
        borderWidth: 1,
      },
      {
        label: '2019',
        data: [
          PD_2019?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Fatal_2019?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
          Injury_2019?.incident_findAllByFilterWithPagination?.paginationDetails
            ?.totalCount || 0,
        ],
        backgroundColor:
          chartType === 'pie' ? severityPieColors : 'rgba(255, 159, 64, 0.55)',
        borderColor:
          chartType === 'pie' ? severityPieBorders : 'rgba(255, 159, 64, 1)',
        borderWidth: 1,
      },
    ],
  };

  const causeChartData = {
    labels: Object.keys(analytics.causeCounts),
    datasets: [
      {
        label: 'Incidents',
        data: Object.values(analytics.causeCounts),
        backgroundColor: ['#1A73E8', '#E53935', '#FB8C00', '#43A047', '#8E24AA'],
      },
    ],
  };

  const casualtyAgeChartData = {
    labels: Object.keys(analytics.casualtyAgeBuckets),
    datasets: [
      {
        label: 'Casualties (Fatal, Serious, Minor)',
        data: Object.values(analytics.casualtyAgeBuckets),
        backgroundColor: [
          '#26A69A',
          '#42A5F5',
          '#1A73E8',
          '#7E57C2',
          '#FFA726',
          '#EF5350',
          '#90A4AE',
        ],
        borderWidth: 1,
      },
    ],
  };

  const lightChartData = {
    labels: Object.keys(analytics.lightCounts),
    datasets: [
      {
        label: 'Lighting Conditions',
        data: Object.values(analytics.lightCounts),
        backgroundColor: ['#283593', '#5C6BC0', '#FFB300', '#26A69A', '#78909C'],
      },
    ],
  };

  const hourlyChartData = {
    labels: Array.from(
      { length: 24 },
      (_, h) => `${String(h).padStart(2, '0')}:00`
    ),
    datasets: [
      {
        label: 'Incidents by Hour of Day',
        data: analytics.hourlyCounts,
        fill: true,
        backgroundColor: 'rgba(26, 115, 232, 0.15)',
        borderColor: '#1A73E8',
        tension: 0.3,
      },
    ],
  };

  const toggleChartType = () => {
    setChartType((prev) =>
      prev === 'bar' ? 'pie' : prev === 'pie' ? 'area' : 'bar'
    );
  };

  if (chartLoading) {
    return (
      <div>
        <Header />
        <p style={{ padding: '24px' }}>Loading reports and analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Header />
        <p style={{ padding: '24px', color: '#b71c1c' }}>
          Error loading analytics: {error.message}
        </p>
      </div>
    );
  }

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 10px',
    borderRadius: '6px',
    border: '1px solid #dadce0',
    fontSize: '13px',
    backgroundColor: '#fff',
    color: '#202124',
  };

  const reportFilterLabel =
    sessionStorage.getItem('report-filter') || 'Main Cause';

  return (
    <div style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <Header />
      <CssBaseline />

      <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '20px' }}>
        {/* Top Action & View Switcher Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, color: '#202124' }}>
              Road Incident Reports & Analytics
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#5f6368' }}>
              {childChecker ? ' • Minors Involved Only' : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveSection('all')}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: '1px solid #1A73E8',
                backgroundColor: activeSection === 'all' ? '#1A73E8' : '#fff',
                color: activeSection === 'all' ? '#fff' : '#1A73E8',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Combined View
            </button>
            <button
              onClick={() => setActiveSection('charts')}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: '1px solid #1A73E8',
                backgroundColor: activeSection === 'charts' ? '#1A73E8' : '#fff',
                color: activeSection === 'charts' ? '#fff' : '#1A73E8',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Charts Only
            </button>
            <button
              onClick={() => setActiveSection('table')}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: '1px solid #1A73E8',
                backgroundColor: activeSection === 'table' ? '#1A73E8' : '#fff',
                color: activeSection === 'table' ? '#fff' : '#1A73E8',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Report Table Only
            </button>
          </div>
        </div>

        {/* Region, Province, City & Date From–To Filter Bar */}
        <div
          style={{
            ...cardStyle,
            marginBottom: '20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#5f6368',
                marginBottom: '4px',
              }}
            >
              Region
            </label>
            <select
              value={selectedRegion}
              onChange={handleRegionChange}
              style={inputStyle}
            >
              <option value="">All Regions</option>
              {PHILIPPINES_LOCATIONS.map((r) => (
                <option key={r.region} value={r.region}>
                  {r.region}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#5f6368',
                marginBottom: '4px',
              }}
            >
              Province
            </label>
            <select
              value={selectedProvince}
              onChange={handleProvinceChange}
              style={inputStyle}
            >
              <option value="">All Provinces</option>
              {availableProvinces.map((p) => (
                <option key={p.province} value={p.province}>
                  {p.province}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#5f6368',
                marginBottom: '4px',
              }}
            >
              City
            </label>
            <select
              value={selectedCity}
              onChange={handleCityChange}
              style={inputStyle}
            >
              <option value="">All Cities</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#5f6368',
                marginBottom: '4px',
              }}
            >
              Date From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={handleDateFromChange}
              style={inputStyle}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#5f6368',
                marginBottom: '4px',
              }}
            >
              Date To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={handleDateToChange}
              style={inputStyle}
            />
          </div>

          <div>
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #dadce0',
                backgroundColor: '#f1f3f4',
                color: '#202124',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '13px',
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
          {/* {activeGeofence && (
          <div
            style={{
              backgroundColor: '#e8f0fe',
              border: '1px solid #1A73E8',
              borderRadius: '8px',
              padding: '10px 16px',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '13px', color: '#174ea6' }}>
              <strong>Active Map Geofence Filter:</strong>{' '}
              {activeGeofence.type === 'circle'
                ? `Circle (${
                    activeGeofence.radius >= 1000
                      ? `${(activeGeofence.radius / 1000).toFixed(2)} km`
                      : `${Math.round(activeGeofence.radius)} m`
                  } radius)`
                : `Custom Polygon (${activeGeofence.points.length} vertices)`}{' '}
              — All KPI cards, charts, and table rows below are restricted to this area.
            </div>
            <button
              type="button"
              onClick={handleClearGeofence}
              style={{
                padding: '6px 12px',
                borderRadius: '5px',
                border: '1px solid #d93025',
                backgroundColor: '#fff',
                color: '#d93025',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '12px',
              }}
            >
              Clear Geofence Filter
            </button>
          </div>
        )} */}
        {/* KPI Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#5f6368', fontWeight: 600 }}>
              TOTAL VERIFIED INCIDENTS
            </div>
            <div
              style={{
                fontSize: '28px',
                fontWeight: 700,
                color: '#1A73E8',
                marginTop: '6px',
              }}
            >
              {totalCount}
            </div>
            <div style={{ fontSize: '12px', color: '#5f6368', marginTop: '4px' }}>
              Analyzed {filteredEntities.length} matching records
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#5f6368', fontWeight: 600 }}>
              PRIMARY CAUSE (ALL DATA)
            </div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: '#202124',
                marginTop: '10px',
              }}
            >
              {analytics.topCause}
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#5f6368', fontWeight: 600 }}>
              TOTAL FATALITIES
            </div>
            <div
              style={{
                fontSize: '28px',
                fontWeight: 700,
                color: '#d93025',
                marginTop: '6px',
              }}
            >
              {analytics.totalFatalities}
            </div>
            <div style={{ fontSize: '12px', color: '#5f6368', marginTop: '4px' }}>
              Recorded fatal casualties
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: '12px', color: '#5f6368', fontWeight: 600 }}>
              LOW-LIGHT / NIGHT SHARE
            </div>
            <div
              style={{
                fontSize: '28px',
                fontWeight: 700,
                color: '#d93025',
                marginTop: '6px',
              }}
            >
              {analytics.lowLightPct}%
            </div>
            <div style={{ fontSize: '12px', color: '#5f6368', marginTop: '4px' }}>
              Night, Dusk, or Dawn crashes
            </div>
          </div>
        </div>

        {/* CHARTS SECTION */}
        {(activeSection === 'all' || activeSection === 'charts') && (
          <div style={{ marginBottom: '28px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
                gap: '20px',
              }}
            >
              {/* Chart 1: Main Cause Breakdown */}
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>
                  Incidents by Main Cause
                </h3>
                <div
                  style={{
                    maxHeight: '280px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <Doughnut data={causeChartData} />
                </div>
              </div>

              {/* Chart 2: Casualty by Age Group */}
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>
                  Casualties by Age Group
                </h3>
                <Bar
                  data={casualtyAgeChartData}
                  options={{
                    plugins: { legend: { display: false } },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                      },
                    },
                  }}
                />
              </div>

              {/* Chart 3: Hourly Time-of-Day Trend */}
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>
                  Peak Crash Hours (Time of Day)
                </h3>
                <Line data={hourlyChartData} />
              </div>

              {/* Chart 4: Lighting Conditions */}
              <div style={cardStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>
                  Lighting & Visibility Conditions
                </h3>
                <div
                  style={{
                    maxHeight: '280px',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <Pie data={lightChartData} />
                </div>
              </div>

              {/* Chart 5: Historical Multi-Year Severity Comparison */}
              <div style={{ ...cardStyle, gridColumn: '1 / -1' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '16px' }}>
                    Historical Incident Severity Comparison (2017–2019)
                  </h3>
                  <button
                    onClick={toggleChartType}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '5px',
                      border: '1px solid #1A73E8',
                      backgroundColor: '#fff',
                      color: '#1A73E8',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Switch to{' '}
                    {chartType === 'bar'
                      ? 'Pie Chart'
                      : chartType === 'pie'
                        ? 'Area Chart'
                        : 'Bar Chart'}
                  </button>
                </div>
                <div
                  style={{
                    maxWidth: chartType === 'pie' ? '340px' : '760px',
                    height: chartType === 'pie' ? '340px' : 'auto',
                    margin: '0 auto',
                  }}
                >
                  {chartType === 'bar' && <Bar data={historicalSeverityData} />}
                  {chartType === 'pie' && (
                    <Pie
                      data={historicalSeverityData}
                      options={{
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { position: 'bottom' },
                        },
                      }}
                    />
                  )}
                  {chartType === 'area' && (
                    <Line
                      data={historicalSeverityData}
                      options={{ elements: { line: { fill: true } } }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REPORT TABLE SECTION */}
        {(activeSection === 'all' || activeSection === 'table') && (
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16px' }}>
                Detailed Incident Report Table
              </h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setOpen(true)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '5px',
                    border: '1px solid #5f6368',
                    backgroundColor: '#fff',
                    color: '#202124',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Change Filter
                </button>
                <button
                  className="asc-button"
                  onClick={() => handleSortChange('ASC')}
                >
                  Sort Ascending
                </button>
                <button
                  className="desc-button"
                  onClick={() => handleSortChange('DESC')}
                >
                  Sort Descending
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>{reportFilterLabel}</th>
                    <th>Location</th>
                    <th>Severity</th>
                    <th>Date and Time</th>
                    <th>Weather</th>
                    <th>Light</th>
                    <th>Encoder Email</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedEntities.map((inc) => (
                    <tr key={inc.id}>
                      <td>
                        {reportFilterLabel === 'Main Cause'
                          ? inc.incidentDetails?.mainCause
                          : reportFilterLabel === 'Collision Type'
                            ? inc.incidentDetails?.collisionType
                            : reportFilterLabel === 'Reporting Agency'
                              ? inc.incidentDetails?.reportingAgency
                              : inc.incidentDetails?.mainCause}
                      </td>
                      <td>{inc.incidentDetails?.location?.address || 'N/A'}</td>
                      <td>
                        {(inc.incidentDetails?.severities || []).join(', ')}
                      </td>
                      <td>{inc.incidentDetails?.fromDateTime}</td>
                      <td>{inc.incidentDetails?.weather}</td>
                      <td>{inc.incidentDetails?.light}</td>
                      <td>{inc.incidentDetails?.encoderEmail || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '16px' }}>
              <button
                className="pagination-button"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <input
                type="number"
                value={page}
                onChange={handlePageChange}
                min="1"
                max={totalPages}
                style={{ width: '60px', marginLeft: '5px' }}
              />
              <span>
                &nbsp;&nbsp; / {totalPages}&nbsp;&nbsp;
              </span>
              <button
                className="next-button"
                onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {open && <ReportDialog open={open} onClose={handleClose} />}
      </div>
      <Outlet />
    </div>
  );
}