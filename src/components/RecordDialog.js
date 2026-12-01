import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useState } from 'react';
import RecordMap from '../screens/recordMap';
import MovementCodePicker from './MovementCodePicker';
import dayjs from 'dayjs';
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { useMutation, gql } from '@apollo/client';
import { IconButton } from '@mui/material';
import { MdHelp } from 'react-icons/md';

sessionStorage.setItem('Adult', '');
sessionStorage.setItem('Child', '');

const CREATE_POST = gql`
  mutation CreatePost(
    $description: String
    $encodeEmail: String
    $dateTime: DateTime
    $collisionType: CollisionTypeEnum
    $weather: WeatherEnum
    $light: LightEnum
    $lat_convert: Float
    $lng_convert: Float
    $loc: String
    $locationApproximate: Boolean
    $mainCause: MainCauseEnum
    $reportingAgency: AgencyEnum
    $severities: SeverityEnum
    $crashType: CrashTypeEnum
    $movementCode: String
    $notes: String
    $parties: [PartyInput]
  ) {
    incident_add(
      entity: {
        isVerified: false
        incidentDetails: {
          collisionType: $collisionType
          fromDateTime: $dateTime
          toDateTime: $dateTime
          description: $description
          encoderEmail: $encodeEmail
          light: $light
          location: {
            latitude: $lat_convert
            longitude: $lng_convert
            address: $loc
          }
          locationApproximate: $locationApproximate
          mainCause: $mainCause
          reportingAgency: $reportingAgency
          severities: $severities
          weather: $weather
        }
        crashDiagram: { crashType: $crashType, movementCode: $movementCode }
        notes: $notes
        parties: $parties
      }
    ) {
      id
      incidentDetails {
        location {
          latitude
          longitude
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
        locationApproximate
      }
      parties {
        id
        name
        adults {
          involvement
          firstName
          lastName
          address
          gender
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
          gradeLevel
          involvement
          firstName
          lastName
          address
          gender
          licenseNumber
          age
          driverError
          injury
          alchoholSuspicion
          drugsSuspicion
          seatbeltState
          hospital
        }
        vehicle {
          classification
          vehicleType
          make
          plateNumber
          model
          maneuver
          damages
          defects
          loading
          insuranceDetails
          engineNumber
          chassisNumber
        }
        photos {
          url
        }
      }
      notes
      crashDiagram {
        id
        crashType
        movementCode
      }
      isVerified
    }
  }
`;

function RecordDialog(props) {
  const { open, onClose } = props;
  const [activeWindow, setActiveWindow] = useState('main');
  const [activeWindow1, setActiveWindow1] = useState('main');
  const [openhelp, setOpen] = useState(false);

  const handleClickOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleDialogClose = () => {
    sessionStorage.setItem('record-button', 'not-clicked');
    window.dispatchEvent(new Event('pin-mode-changed'));
    if (onClose) onClose();
  };

  const Popup = ({ onClose: closePopup }) => {
    return (
      <div className="popup">
        <div className="popup-inner">
          <h2>Incident report was successfully added!!</h2>
          <button
            className="yes-btn"
            onClick={() => {
              sessionStorage.setItem('record-button', 'not-clicked');
              window.dispatchEvent(new Event('pin-mode-changed'));
              closePopup();
              window.location.reload();
            }}
          >
            Close
          </button>
        </div>
      </div>
    );
  };

  const handleButtonClick = (windowName) => {
    setActiveWindow(windowName);
  };

  const handleButtonClick1 = (windowName) => {
    setActiveWindow1(windowName);
  };

  const lat = sessionStorage.getItem('lat') || '';
  const lng = sessionStorage.getItem('lng') || '';
  const loc = sessionStorage.getItem('loc') || '';

  const [value1, setValue] = React.useState(dayjs(new Date()));

  // Incident Details
  const [collisionType, setcollisionType] = useState('HEAD_ON');
  const [dateTime, setdateTime] = useState(
    dayjs(new Date()).format('YYYY-MM-DD HH:mm:ss')
  );
  const [description, setdescription] = useState('');
  const [encodeEmail, setencodeEmail] = useState('');
  const [weather, setweather] = useState('DAY');
  const [light, setlight] = useState('NIGHT');
  const [severities, setSeverities] = useState(['INJURY']);
  const [locationApproximate, setlocationApproximate] = useState(true);
  const [mainCause, setmainCause] = useState('HUMAN_ERROR');
  const [reportingAgency, setreportingAgency] = useState('PNP');
  const [crashType, setcrashType] = useState('PEDESTRIAN_ON_FOOT');
  const [movementCode, setmovementCode] = useState('');
  const [crashDiagramFile, setCrashDiagramFile] = useState(null);
  const [crashDiagramPreview, setCrashDiagramPreview] = useState('');
  const [notes, setnotes] = useState('');

  const handlecollisionType = (e) => {
    setcollisionType(e.target.value === '' ? null : e.target.value);
  };

  const handleweather = (e) => {
    setweather(e.target.value === '' ? null : e.target.value);
  };

  const handleDateChange = (newDate) => {
    setValue(newDate);
    setdateTime(dayjs(newDate).format('YYYY-MM-DD HH:mm:ss'));
  };

  const handledescription = (e) => {
    setdescription(e.target.value === '' ? null : e.target.value);
  };

  const handleencodeEmail = (e) => {
    setencodeEmail(e.target.value === '' ? null : e.target.value);
  };

  const handlelightl = (e) => {
    setlight(e.target.value === '' ? null : e.target.value);
  };

  const handleSeverityToggle = (severityValue) => {
    setSeverities((prev) =>
      prev.includes(severityValue)
        ? prev.filter((item) => item !== severityValue)
        : [...prev, severityValue]
    );
  };

  const handlelocationApproximate = (e) => {
    if (e.target.value === 'true') {
      setlocationApproximate(true);
    }
    if (e.target.value === 'false') {
      setlocationApproximate(false);
    }
  };

  const handlemainCause = (e) => {
    setmainCause(e.target.value === '' ? null : e.target.value);
  };

  const handlereportingAgency = (e) => {
    setreportingAgency(e.target.value === '' ? null : e.target.value);
  };

  const handlecrashType = (e) => {
    setcrashType(e.target.value === '' ? null : e.target.value);
  };

  const handleCrashDiagramUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCrashDiagramFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setCrashDiagramPreview(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCrashDiagram = () => {
    setCrashDiagramFile(null);
    setCrashDiagramPreview('');
  };

  const handlenotes = (e) => {
    setnotes(e.target.value === '' ? null : e.target.value);
  };

  // Parties
  const [parties, setParties] = useState([]);
  const [expandedParty, setExpandedParty] = useState(null);
  const [expandedAdult, setExpandedAdult] = useState({});
  const [expandedMinor, setExpandedMinor] = useState({});

  const partyTemplate = {
    partyIndex: 0.0,
    name: '',
    vehicle: {
      classification: 'PRIVATE',
      vehicleType: 'CAR',
      make: '',
      plateNumber: '',
      model: '',
      maneuver: 'LEFT_TURN',
      damages: 'FRONT',
      defects: 'NONE',
      engineNumber: '',
      chassisNumber: '',
      insuranceDetails: '',
      loading: 'LEGAL',
    },
    adults: [],
    minors: [],
  };

  const addParty = () => {
    const newPartyIndex = parties.length + 1.0;
    setParties([...parties, { ...partyTemplate, partyIndex: newPartyIndex }]);
    setExpandedParty(parties.length);
  };

  const togglePartySection = (index) => {
    setExpandedParty(expandedParty === index ? null : index);
  };

  const handlePartyChange = (index, field, value) => {
    const updatedParties = parties.map((party, idx) =>
      idx === index ? { ...party, [field]: value } : party
    );
    setParties(updatedParties);
  };

  const addAdult = (partyIndex) => {
    const updatedParties = parties.map((party, idx) => {
      if (idx === partyIndex) {
        return {
          ...party,
          adults: [
            ...party.adults,
            {
              firstName: '',
              lastName: '',
              address: '',
              gender: 'MALE',
              license_number: '',
              involvement: 'PEDESTRIAN',
              age: '',
              driverError: 'FATIGUED_OR_ASLEEP',
              injury: 'FATAL',
              alchoholSuspicion: true,
              drugsSuspicion: true,
              seatbeltState: 'WORN_CORRECTLY',
              hospital: '',
            },
          ],
        };
      }
      return party;
    });
    setParties(updatedParties);
    setExpandedAdult({
      [`${partyIndex}-${updatedParties[partyIndex].adults.length - 1}`]: true,
    });
  };

  const toggleAdult = (partyIndex, adultIndex) => {
    setExpandedAdult((prevExpandedAdult) => ({
      ...prevExpandedAdult,
      [`${partyIndex}-${adultIndex}`]: prevExpandedAdult[
        `${partyIndex}-${adultIndex}`
      ]
        ? null
        : true,
    }));
  };

  const addMinor = (partyIndex) => {
    const updatedParties = parties.map((party, idx) => {
      if (idx === partyIndex) {
        return {
          ...party,
          minors: [
            ...party.minors,
            {
              firstName: '',
              lastName: '',
              address: '',
              gender: 'MALE',
              license_number: '',
              involvement: 'PEDESTRIAN',
              gradeLevel: 'PRESCHOOL',
              age: '',
              driverError: 'FATIGUED_OR_ASLEEP',
              injury: 'FATAL',
              alchoholSuspicion: true,
              drugsSuspicion: true,
              seatbeltState: 'WORN_CORRECTLY',
              hospital: '',
            },
          ],
        };
      }
      return party;
    });
    setParties(updatedParties);
    setExpandedMinor({
      [`${partyIndex}-${updatedParties[partyIndex].minors.length - 1}`]: true,
    });
  };

  const toggleMinor = (partyIndex, minorIndex) => {
    setExpandedMinor((prevExpandedMinor) => ({
      ...prevExpandedMinor,
      [`${partyIndex}-${minorIndex}`]: prevExpandedMinor[
        `${partyIndex}-${minorIndex}`
      ]
        ? null
        : true,
    }));
  };

  const handleAdultChange = (partyIndex, adultIndex, field, value) => {
    const updatedParties = parties.map((party, idx) => {
      if (idx === partyIndex) {
        const updatedAdults = party.adults.map((adult, aIdx) =>
          aIdx === adultIndex ? { ...adult, [field]: value } : adult
        );
        return { ...party, adults: updatedAdults };
      }
      return party;
    });
    setParties(updatedParties);
  };

  const handleMinorChange = (partyIndex, minorIndex, field, value) => {
    const updatedParties = parties.map((party, idx) => {
      if (idx === partyIndex) {
        const updatedMinors = party.minors.map((minor, mIdx) =>
          mIdx === minorIndex ? { ...minor, [field]: value } : minor
        );
        return { ...party, minors: updatedMinors };
      }
      return party;
    });
    setParties(updatedParties);
  };

  const handleVehicleChange = (partyIndex, field, value) => {
    const updatedParties = parties.map((party, idx) => {
      if (idx === partyIndex) {
        return { ...party, vehicle: { ...party.vehicle, [field]: value } };
      }
      return party;
    });
    setParties(updatedParties);
  };

  const handleSubmit = () => {
    const currentLat = sessionStorage.getItem('lat') || '';
    const currentLng = sessionStorage.getItem('lng') || '';
    const currentLoc = sessionStorage.getItem('loc') || '';

    const parsedLat = parseFloat(currentLat);
    const parsedLng = parseFloat(currentLng);

    // Pick highest selected severity (FATAL > INJURY > PROPERTY_DAMAGE)
    const selectedSeverity = severities.includes('FATAL')
      ? 'FATAL'
      : severities.includes('INJURY')
        ? 'INJURY'
        : severities[0] || 'INJURY';

    const partiesInput = parties.map((party) => ({
      partyIndex: party.partyIndex,
      name: party.name || null,
      vehicle: party.vehicle,
      adults: party.adults.map(({ license_number, ...adult }) => ({
        ...adult,
        licenseNumber: license_number || null,
        age: adult.age ? parseInt(adult.age, 10) : null,
        alchoholSuspicion: Boolean(
          adult.alchoholSuspicion === true || adult.alchoholSuspicion === 'true'
        ),
        drugsSuspicion: Boolean(
          adult.drugsSuspicion === true || adult.drugsSuspicion === 'true'
        ),
      })),
      minors: party.minors.map(({ license_number, ...minor }) => ({
        ...minor,
        licenseNumber: license_number || null,
        age: minor.age ? parseInt(minor.age, 10) : null,
        alchoholSuspicion: Boolean(
          minor.alchoholSuspicion === true || minor.alchoholSuspicion === 'true'
        ),
        drugsSuspicion: Boolean(
          minor.drugsSuspicion === true || minor.drugsSuspicion === 'true'
        ),
      })),
    }));

    createPost({
      variables: {
        description: description || null,
        encodeEmail: encodeEmail || null,
        collisionType,
        dateTime,
        weather,
        light,
        lat_convert: Number.isFinite(parsedLat) ? parsedLat : null,
        lng_convert: Number.isFinite(parsedLng) ? parsedLng : null,
        loc: currentLoc || null,
        locationApproximate,
        mainCause,
        reportingAgency,
        severities: selectedSeverity,
        crashType,
        movementCode: movementCode || null,
        notes: notes || null,
        parties: partiesInput,
      },
    });
  };

const [createPost] = useMutation(CREATE_POST, {
  onCompleted: (data) => {
    const createdIncident = data?.incident_add;
    const createdId = createdIncident?.id;

    if (createdId) {
      if (crashDiagramPreview) {
        try {
          localStorage.setItem(
            `crash_diagram_${createdId}`,
            crashDiagramPreview
          );
        } catch (e) {
          console.warn('Could not cache crash diagram locally:', e);
        }
      }

      try {
        const existingIds = JSON.parse(
          sessionStorage.getItem('newly-added-incident-ids') || '[]'
        );
        const updatedIds = Array.from(
          new Set([...existingIds.map(String), String(createdId)])
        );
        sessionStorage.setItem(
          'newly-added-incident-ids',
          JSON.stringify(updatedIds)
        );

        const existingMap = JSON.parse(
          sessionStorage.getItem('newly-added-incidents-map') || '{}'
        );
        existingMap[String(createdId)] = createdIncident;
        sessionStorage.setItem(
          'newly-added-incidents-map',
          JSON.stringify(existingMap)
        );

        window.dispatchEvent(new Event('newIncidentAdded'));
      } catch (e) {
        console.warn('Could not track newly added incident:', e);
      }
    }

    setIsPopupOpen(true);
    console.log('Saved new unverified incident:', data);
  },
  onError: (error) => {
    console.error(
      'Mutation error details:',
      error.graphQLErrors,
      error.networkError
    );
    alert(`Error saving record: ${error.message}`);
  },
});
  const [isPopupOpen, setIsPopupOpen] = React.useState(false);
  const togglePopup = () => setIsPopupOpen(!isPopupOpen);

  return (
    <Dialog
      open={open}
      onClose={handleDialogClose}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
      className="dialog-filter1"
      sx={{ '& .MuiDialog-paper': { width: '90%' } }}
      maxWidth="md"
    >
      <DialogTitle id="alert-dialog-title">
        {'Record'}
        <div style={{ float: 'right', marginTop: '-10px' }}>
          <IconButton onClick={handleClickOpen}>
            <MdHelp size={30} />
          </IconButton>

          <Dialog open={openhelp} onClose={handleClose}>
            <DialogContent>
              <h4>
                Here’s a step-by-step guide for recording accidents in the
                DRIVER app:
              </h4>
              <br />
              <p>
                1. Log In: Open the DRIVER system and log in with your
                credentials.
              </p>
              <p>
                2. Access the Accident Recording Tool: Navigate to the accident
                data recording section.
              </p>
              <p>
                3. Enter Details: Input essential data fields such as location
                (geocode if needed), time, type of crash, involved vehicles, and
                casualties.
              </p>
              <p>
                4. Verify and Save: Review the entered information, ensure
                accuracy, and click save.
              </p>
              <p>
                5. Geospatial Mapping: The system will plot the crash location
                on a map using the integrated GIS features.
              </p>
              <br />
              <p>
                For more detailed steps, refer to the official DRIVER
                documentation.
              </p>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleClose} color="primary">
                Close
              </Button>
            </DialogActions>
          </Dialog>
        </div>
      </DialogTitle>

      <hr
        style={{
          background: 'lightgrey',
          color: 'lightgrey',
          borderColor: 'lightgrey',
          height: '1px',
        }}
      />

      <DialogContent>
        <DialogContentText id="alert-dialog-description">
          <button
            className={`record-button ${activeWindow === 'main' ? 'active' : ''}`}
            onClick={() => handleButtonClick('main')}
          >
            Incident Details
          </button>
          <button
            className={`record-button ${activeWindow === 'window2' ? 'active' : ''}`}
            onClick={() => handleButtonClick('window2')}
          >
            Notes
          </button>
          <button
            className={`record-button ${activeWindow === 'window3' ? 'active' : ''}`}
            onClick={() => handleButtonClick('window3')}
          >
            Crash Diagram
          </button>
          <button
            className={`record-button ${activeWindow === 'window4' ? 'active' : ''}`}
            onClick={() => handleButtonClick('window4')}
          >
            Parties
          </button>
          <hr className="hr-line" />

          <div className="dialog-container">
            <div
              className={`dialog-window ${activeWindow === 'main' ? 'active' : ''}`}
            >
              <RecordMap />

              <br />
              <p style={{ color: 'black' }}>Latitude:</p>
              <input className="input-record" value={lat} readOnly />
              <hr className="hr-line-2" />
              <p style={{ color: 'black' }}>Longitude:</p>
              <input className="input-record" value={lng} readOnly />
              <hr className="hr-line-2" />
              <p style={{ color: 'black' }}>Location:</p>
              <input className="input-record" value={loc} readOnly />
              <hr className="hr-line-2" />

              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DemoContainer components={['DateTimePicker']}>
                  <DateTimePicker
                    className="input-record1"
                    label="Date and Time"
                    value={value1}
                    onChange={handleDateChange}
                  />
                </DemoContainer>
              </LocalizationProvider>

              <hr className="hr-line-2" />
              <p style={{ color: 'black' }}>Weather:</p>
              <select className="input-record" onChange={handleweather}>
                <option value="DAY">Day</option>
                <option value="CLEAR_DAY">Clear Day</option>
                <option value="CLEAR_NIGHT">Clear Night</option>
                <option value="CLOUDY">Cloudy</option>
                <option value="FOG">Fog</option>
                <option value="HAIL">Hail</option>
                <option value="PARTIALLY_CLOUDY_DAY">
                  Partially Cloudy Day
                </option>
                <option value="PARTIALLY_CLOUDY_NIGHT">
                  Partially Cloudy Night
                </option>
                <option value="RAIN">Rain</option>
                <option value="THUNDERSTORM">Thunderstorm</option>
                <option value="WIND">Wind</option>
                <option value="OVERCAST_CLOUDS">Overcast Clouds</option>
                <option value="SCATTERED_CLOUDS">Scattered Clouds</option>
                <option value="FEW_CLOUDS">Few Clouds</option>
                <option value="BROKEN_CLOUDS">Broken Clouds</option>
                <option value="MODERATE_RAIN">Moderate Rain</option>
                <option value="LIGHT_RAIN">Light Rain</option>
                <option value="TORNADO">Tornado</option>
              </select>
              <hr className="hr-line-2" />

              <p style={{ color: 'black' }}>Light:</p>
              <select className="input-record" onChange={handlelightl}>
                <option value="NIGHT">Night</option>
                <option value="DUSK">Dusk</option>
                <option value="DAY">Day</option>
                <option value="DAWN">Dawn</option>
              </select>

              <p style={{ marginTop: '15px', color: 'black' }}>Severity:</p>
              <label style={{ color: 'black', cursor: 'pointer' }}>
                <input
                  className="input-record-serverity"
                  type="checkbox"
                  value="PROPERTY_DAMAGE"
                  checked={severities.includes('PROPERTY_DAMAGE')}
                  onChange={() => handleSeverityToggle('PROPERTY_DAMAGE')}
                />{' '}
                Property Damage
              </label>
              <label
                style={{
                  marginLeft: '10px',
                  color: 'black',
                  cursor: 'pointer',
                }}
              >
                <input
                  className="input-record-serverity"
                  type="checkbox"
                  value="INJURY"
                  checked={severities.includes('INJURY')}
                  onChange={() => handleSeverityToggle('INJURY')}
                />{' '}
                Injury
              </label>
              <label
                style={{
                  marginLeft: '10px',
                  color: 'black',
                  cursor: 'pointer',
                }}
              >
                <input
                  className="input-record-serverity"
                  type="checkbox"
                  value="FATAL"
                  checked={severities.includes('FATAL')}
                  onChange={() => handleSeverityToggle('FATAL')}
                />{' '}
                Fatal
              </label>

              <p style={{ marginTop: '10px', color: 'black' }}>Main Cause:</p>
              <select className="input-record" onChange={handlemainCause}>
                <option value="HUMAN_ERROR">HUMAN_ERROR</option>
                <option value="VEHICLE_DEFECT">VEHICLE_DEFECT</option>
                <option value="ROAD_DEFECT">ROAD_DEFECT</option>
                <option value="OTHER">OTHER</option>
              </select>

              <p style={{ marginTop: '10px', color: 'black' }}>
                Collision Type:
              </p>
              <select className="input-record" onChange={handlecollisionType}>
                <option value="HEAD_ON">HEAD_ON</option>
                <option value="REAR_END">REAR_END</option>
                <option value="RIGHT_ANGLE">RIGHT_ANGLE</option>
                <option value="OTHER_ANGLE">OTHER_ANGLE</option>
                <option value="SIDE_SWIPE">SIDE_SWIPE</option>
                <option value="OVERTURNED_VEHICLE">OVERTURNED_VEHICLE</option>
                <option value="HIT_OBJECT_ON_ROAD">HIT_OBJECT_ON_ROAD</option>
                <option value="HIT_OBJECT_OFF_ROAD">HIT_OBJECT_OFF_ROAD</option>
                <option value="HIT_PARKED_VEHICLE">HIT_PARKED_VEHICLE</option>
                <option value="HIT_PEDESTRIAN">HIT_PEDESTRIAN</option>
                <option value="HIT_ANIMAL">HIT_ANIMAL</option>
                <option value="OTHER">OTHER</option>
              </select>

              <p style={{ marginTop: '10px', color: 'black' }}>
                Reporting Agency:
              </p>
              <select className="input-record" onChange={handlereportingAgency}>
                <option value="PNP">PNP</option>
                <option value="LOCAL_TRAFFIC_UNIT">Local Traffic Unit</option>
                <option value="BGCEA">BGCEA</option>
                <option value="CCTO">CCTO</option>
                <option value="MMDA_METROBASE">MMDA Metrobase</option>
                <option value="MMDA_ROAD_SAFETY_UNIT">
                  MMDA Road Safety Unit
                </option>
                <option value="MUNTINLUPA_TRAFFIC_MANAGEMENT_BUREAU">
                  Muntinlupa Traffic Management Bureau
                </option>
                <option value="ZAMBOANGA_ADMIN_OFFICE">
                  Zamboanga Admin Office
                </option>
                <option value="OTHER">Other</option>
              </select>

              <p style={{ marginTop: '10px', color: 'black' }}>
                Email of Encoder:
              </p>
              <input className="input-record" onChange={handleencodeEmail} />

              <p style={{ marginTop: '10px', color: 'black' }}>Description:</p>
              <input className="input-record" onChange={handledescription} />

              <p style={{ marginTop: '10px', color: 'black' }}>
                Location Approximate:
              </p>
              <select
                className="input-record"
                onChange={handlelocationApproximate}
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>

            <div
              className={`dialog-window ${activeWindow === 'window2' ? 'active' : ''}`}
            >
              <p style={{ marginTop: '10px', color: 'black' }}>Notes:</p>
              <input className="input-record" onChange={handlenotes} />
            </div>

            <div
              className={`dialog-window ${activeWindow === 'window3' ? 'active' : ''}`}
            >
              <p style={{ marginTop: '10px', color: 'black' }}>Crash Type:</p>
              <select className="input-record" onChange={handlecrashType}>
                <option value="PEDESTRIAN_ON_FOOT">Pedestrian on foot</option>
                <option value="VEHICLE_FROM_ADJACENT_DIRECTION_INTERSECTION_ONLY">
                  Vehicle from adjacent direction (intersection only)
                </option>
                <option value="VEHICLE_FROM_ADJACENT_DIRECTION">
                  Vehicle from opposing direction
                </option>
                <option value="VEHICLE_FROM_SAME_DIRECTION">
                  Vehicle from same direction
                </option>
                <option value="MANEUVERING">Manuevering</option>
                <option value="OVERTAKING">Overtaking</option>
                <option value="ON_PATH">On path</option>
                <option value="OFF_PATH_STRAIGHT">On path straight</option>
                <option value="OFF_PATH_CURVE">Off path curve</option>
                <option value="PASSENGER_AND_MISCELLANEOUS">
                  Passenger and miscellaneous
                </option>
              </select>

              <p style={{ marginTop: '14px', color: 'black' }}>
                Movement Code:
              </p>
              <MovementCodePicker
                value={movementCode}
                onChange={(nextCode) => setmovementCode(nextCode)}
              />

              <p style={{ marginTop: '14px', color: 'black' }}>
                Crash Diagram Image:
              </p>
              <div style={{ marginTop: '6px' }}>
                <input
                  id="crash-diagram-file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleCrashDiagramUpload}
                  style={{ display: 'none' }}
                />
                <label
                  htmlFor="crash-diagram-file-input"
                  style={{
                    display: 'inline-block',
                    padding: '8px 14px',
                    backgroundColor: '#1A73E8',
                    color: '#ffffff',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 600,
                  }}
                >
                  {crashDiagramFile
                    ? 'Change Diagram Image'
                    : 'Upload Crash Image'}
                </label>

                {crashDiagramFile && (
                  <>
                    <span
                      style={{
                        marginLeft: '10px',
                        fontSize: '13px',
                        color: '#202124',
                      }}
                    >
                      {crashDiagramFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCrashDiagram}
                      style={{
                        marginLeft: '10px',
                        padding: '4px 10px',
                        backgroundColor: '#fdecea',
                        color: '#b71c1c',
                        border: '1px solid #f5c6cb',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      Remove
                    </button>
                  </>
                )}

                {crashDiagramPreview && (
                  <div style={{ marginTop: '12px' }}>
                    <img
                      src={crashDiagramPreview}
                      alt="Crash Diagram Preview"
                      style={{
                        maxWidth: '100%',
                        maxHeight: '240px',
                        borderRadius: '6px',
                        border: '1px solid #dadce0',
                        display: 'block',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            <div
              className={`dialog-window ${activeWindow === 'window4' ? 'active' : ''}`}
            >
              <button
                className="parties-button"
                onClick={addParty}
                style={{
                  backgroundColor: '#1A73E8',
                  color: 'white',
                  width: '100px',
                  height: '30px',
                  borderRadius: '5px',
                }}
              >
                Add Party
              </button>

              {parties.map((party, partyIndex) => (
                <div key={partyIndex}>
                  <h4>Party {partyIndex + 1}</h4>

                  <p style={{ marginTop: '10px', color: 'black' }}>
                    Party Name:
                  </p>
                  <input
                    className="input-record"
                    value={party.name}
                    onChange={(e) =>
                      handlePartyChange(partyIndex, 'name', e.target.value)
                    }
                  />
                  <br />
                  <br />

                  <button
                    onClick={() => togglePartySection(partyIndex)}
                    style={{
                      backgroundColor: '#1A73E8',
                      fontWeight: 'bold',
                      color: 'white',
                      width: '140px',
                      height: '24px',
                      borderRadius: '5px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    {expandedParty === partyIndex
                      ? 'Hide Party Details'
                      : 'Show Party Details'}
                  </button>
                  <br />
                  <br />

                  {expandedParty === partyIndex && (
                    <>
                      <button
                        className={`record-button ${activeWindow1 === 'main' ? 'active' : ''}`}
                        onClick={() => handleButtonClick1('main')}
                      >
                        Overview
                      </button>
                      <button
                        className={`record-button ${activeWindow1 === 'window5' ? 'active' : ''}`}
                        onClick={() => handleButtonClick1('window5')}
                      >
                        Adult
                      </button>
                      <button
                        className={`record-button ${activeWindow1 === 'window6' ? 'active' : ''}`}
                        onClick={() => handleButtonClick1('window6')}
                      >
                        Minors
                      </button>
                      <hr className="hr-line" />

                      <div
                        className={`dialog-window ${activeWindow1 === 'main' ? 'active' : ''}`}
                      >
                        <div className="vehicle-form">
                          <h2 style={{ color: 'black', marginTop: '10px' }}>
                            Vehicle
                          </h2>
                          <h4>A vehicle involved in the incident</h4>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Classification:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.classification}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'classification',
                                e.target.value
                              )
                            }
                          >
                            <option value="PRIVATE">Private</option>
                            <option value="GOVERNMENT">Government</option>
                            <option value="PUBLIC_OR_FOR_HIRE">
                              Public / For-hire
                            </option>
                            <option value="DIPLOMAT">Diplomat</option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Vehicle Type:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.vehicleType}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'vehicleType',
                                e.target.value
                              )
                            }
                          >
                            <option value="CAR">Car</option>
                            <option value="VAN">Van</option>
                            <option value="SUV">SUV</option>
                            <option value="BUS">Bus</option>
                            <option value="JEEPNEY">Jeepney</option>
                            <option value="TAXI_METERED">Taxi (metered)</option>
                            <option value="TRUCK_PICK_UP">Truck (Pick-Up)</option>
                            <option value="TRUCK_RIGID">Truck (Rigid)</option>
                            <option value="TRUCK_ARTICULATED">
                              Truck (Articulated)
                            </option>
                            <option value="TRUCK_FIRE">Truck (Fire)</option>
                            <option value="TRUCK_UNKNOWN">Truck (Unknown)</option>
                            <option value="TRUCK">Truck</option>
                            <option value="AMBULANCE">Ambulance</option>
                            <option value="ARMORED_CAR">Armored Car</option>
                            <option value="HEAVY_EQUIPMENT">
                              Heavy Equipment
                            </option>
                            <option value="MOTORCYCLE">Motorcycle</option>
                            <option value="TRICYCLE">Tricycle</option>
                            <option value="BICYCLE">Bicycle</option>
                            <option value="PEDICAB">Pedicab</option>
                            <option value="PEDESTRIAN">Pedestrian</option>
                            <option value="PUSH_CART">Push-Cart</option>
                            <option value="TARTANILLA">
                              Horse-Driven Carriage (Tartanilla)
                            </option>
                            <option value="ANIMAL">Animal</option>
                            <option value="WATER_VESSEL">Water Vessel</option>
                            <option value="ELECTRIC_BIKE">Electric Bike</option>
                            <option value="OTHERS">Others</option>
                            <option value="HABAL_HABAL">Habal-habal</option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Make:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.make}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'make',
                                e.target.value
                              )
                            }
                          />

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Plate number:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.plateNumber}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'plateNumber',
                                e.target.value
                              )
                            }
                          />

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Model:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.model}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'model',
                                e.target.value
                              )
                            }
                          />

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Manuever:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.maneuver}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'maneuver',
                                e.target.value
                              )
                            }
                          >
                            <option value="LEFT_TURN">Left turn</option>
                            <option value="RIGHT_TURN">Right turn</option>
                            <option value="U_TURN">U turn</option>
                            <option value="CROSS_TRAFFIC">Cross traffic</option>
                            <option value="MERGING">Merging</option>
                            <option value="DIVERGING">Diverging</option>
                            <option value="OVERTAKING">Overtaking</option>
                            <option value="GOING_AHEAD">Going ahead</option>
                            <option value="REVERSING">Reversing</option>
                            <option value="SUDDEN_START">Sudden start</option>
                            <option value="SUDDEN_STOP">Sudden stop</option>
                            <option value="PARKED_OFF_ROAD">
                              Parked off road
                            </option>
                            <option value="PARKED_ON_ROAD">
                              Parked on road
                            </option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Damage:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.damages}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'damages',
                                e.target.value
                              )
                            }
                          >
                            <option value="FRONT">Front</option>
                            <option value="REAR">Rear</option>
                            <option value="RIGHT">Right</option>
                            <option value="LEFT">Left</option>
                            <option value="ROOF">Roof</option>
                            <option value="MULTIPLE">Multiple</option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Defect:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.defects}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'defects',
                                e.target.value
                              )
                            }
                          >
                            <option value="NONE">None</option>
                            <option value="LIGHTS">Lights</option>
                            <option value="BRAKES">Brakes</option>
                            <option value="STEERING">Steering</option>
                            <option value="TIRES">Tires</option>
                            <option value="MULTIPLE">Multiple</option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Loading:
                          </p>
                          <select
                            className="input-record"
                            value={party.vehicle.loading}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'loading',
                                e.target.value
                              )
                            }
                          >
                            <option value="LEGAL">Legal</option>
                            <option value="OVERLOADED">Overloaded</option>
                            <option value="UNSAFE_LOAD">Unsafe Load</option>
                          </select>

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Insurance Details:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.insuranceDetails}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'insuranceDetails',
                                e.target.value
                              )
                            }
                          />

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Engine number:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.engineNumber}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'engineNumber',
                                e.target.value
                              )
                            }
                          />

                          <p style={{ marginTop: '10px', color: 'black' }}>
                            Chasis number:
                          </p>
                          <input
                            className="input-record"
                            value={party.vehicle.chassisNumber}
                            onChange={(e) =>
                              handleVehicleChange(
                                partyIndex,
                                'chassisNumber',
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>

                      <div
                        className={`dialog-window ${activeWindow1 === 'window5' ? 'active' : ''}`}
                      >
                        <h4>Adults</h4>
                        <button
                          onClick={() => addAdult(partyIndex)}
                          style={{
                            backgroundColor: '#1A73E8',
                            color: 'white',
                            width: '130px',
                            height: '30px',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                          }}
                        >
                          Add Adult Details
                        </button>
                        <br />
                        {party.adults.map((adult, adultIndex) => (
                          <div key={adultIndex}>
                            <button
                              onClick={() => toggleAdult(partyIndex, adultIndex)}
                              style={{
                                backgroundColor: '#1A73E8',
                                fontWeight: 'bold',
                                color: 'white',
                                width: '120px',
                                height: '24px',
                                borderRadius: '5px',
                                marginBottom: '5px',
                                marginTop: '10px',
                                cursor: 'pointer',
                              }}
                            >
                              {expandedAdult[`${partyIndex}-${adultIndex}`]
                                ? `Hide Adult ${adultIndex + 1}`
                                : `Show Adult ${adultIndex + 1}`}
                            </button>

                            {expandedAdult[`${partyIndex}-${adultIndex}`] && (
                              <>
                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Involvement:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.involvement}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'involvement',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="PEDESTRIAN">Pedestrian</option>
                                  <option value="WITNESS">Witness</option>
                                  <option value="PASSENGER">Passenger</option>
                                  <option value="DRIVER">Driver</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  First Name:
                                </p>
                                <input
                                  className="input-record"
                                  value={adult.firstName}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'firstName',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Last Name:
                                </p>
                                <input
                                  className="input-record"
                                  value={adult.lastName}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'lastName',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Address:
                                </p>
                                <input
                                  className="input-record"
                                  value={adult.address}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'address',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Sex (assigned at birth):
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.gender}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'gender',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="MALE">Male</option>
                                  <option value="FEMALE">Female</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  License Number:
                                </p>
                                <input
                                  className="input-record"
                                  value={adult.license_number}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'license_number',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Age:
                                </p>
                                <input
                                  className="input-record"
                                  type="number"
                                  value={adult.age}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'age',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Driver Error:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.driverError}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'driverError',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="FATIGUED_OR_ASLEEP">
                                    Fatigue/asleep
                                  </option>
                                  <option value="INATTENTIVE">Inattentive</option>
                                  <option value="TOO_FAST">Too Fast</option>
                                  <option value="TOO_CLOSE">Too Close</option>
                                  <option value="NO_SIGNAL">No Signal</option>
                                  <option value="BAD_OVERTAKING">
                                    Bad overtaking
                                  </option>
                                  <option value="BAD_TURNING">Bad turning</option>
                                  <option value="USING_CELLPHONE">
                                    Using cell phone
                                  </option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Injury:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.injury}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'injury',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="FATAL">Fatal</option>
                                  <option value="SERIOUS">Serious</option>
                                  <option value="MINOR">Minor</option>
                                  <option value="NOT_INJURED">Not Injured</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Alcohol Suspicion:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.alchoholSuspicion}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'alchoholSuspicion',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="true">Yes</option>
                                  <option value="false">No</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Drug Suspicion:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.drugsSuspicion}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'drugsSuspicion',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="true">Yes</option>
                                  <option value="false">No</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Seat belt/helmet:
                                </p>
                                <select
                                  className="input-record"
                                  value={adult.seatbeltState}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'seatbeltState',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="WORN_CORRECTLY">
                                    Seat belt/helmet worn
                                  </option>
                                  <option value="NOT_WORN">Not worn</option>
                                  <option value="NOT_WORN_CORRECTLY">
                                    Not worn correctly
                                  </option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Hospital:
                                </p>
                                <input
                                  className="input-record"
                                  value={adult.hospital}
                                  onChange={(e) =>
                                    handleAdultChange(
                                      partyIndex,
                                      adultIndex,
                                      'hospital',
                                      e.target.value
                                    )
                                  }
                                />

                                <hr
                                  style={{
                                    borderTop: '1px solid black',
                                    marginTop: '20px',
                                  }}
                                />
                              </>
                            )}
                          </div>
                        ))}
                      </div>

                      <div
                        className={`dialog-window ${activeWindow1 === 'window6' ? 'active' : ''}`}
                      >
                        <h4>Minors</h4>
                        <button
                          onClick={() => addMinor(partyIndex)}
                          style={{
                            backgroundColor: '#1A73E8',
                            color: 'white',
                            width: '130px',
                            height: '30px',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                          }}
                        >
                          Add Child Details
                        </button>

                        {party.minors.map((minor, minorIndex) => (
                          <div key={minorIndex}>
                            <button
                              onClick={() => toggleMinor(partyIndex, minorIndex)}
                              style={{
                                backgroundColor: '#1A73E8',
                                fontWeight: 'bold',
                                color: 'white',
                                width: '120px',
                                height: '24px',
                                borderRadius: '5px',
                                marginBottom: '5px',
                                marginTop: '10px',
                                cursor: 'pointer',
                              }}
                            >
                              {expandedMinor[`${partyIndex}-${minorIndex}`]
                                ? `Hide Minor ${minorIndex + 1}`
                                : `Show Minor ${minorIndex + 1}`}
                            </button>

                            {expandedMinor[`${partyIndex}-${minorIndex}`] && (
                              <>
                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Grade Level:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.gradeLevel}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'gradeLevel',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="PRESCHOOL">Preschool</option>
                                  <option value="ELEMENTARY">Elementary</option>
                                  <option value="HIGH_SCHOOL">
                                    High School
                                  </option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Involvement:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.involvement}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'involvement',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="PEDESTRIAN">Pedestrian</option>
                                  <option value="WITNESS">Witness</option>
                                  <option value="PASSENGER">Passenger</option>
                                  <option value="DRIVER">Driver</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  First Name:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.firstName}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'firstName',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Last Name:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.lastName}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'lastName',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Address:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.address}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'address',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Sex (assigned at birth):
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.gender}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'gender',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="MALE">Male</option>
                                  <option value="FEMALE">Female</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Age:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.age}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'age',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  License Number:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.license_number}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'license_number',
                                      e.target.value
                                    )
                                  }
                                />

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Driver Error:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.driverError}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'driverError',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="FATIGUED_OR_ASLEEP">
                                    Fatigue/asleep
                                  </option>
                                  <option value="INATTENTIVE">Inattentive</option>
                                  <option value="TOO_FAST">Too Fast</option>
                                  <option value="TOO_CLOSE">Too Close</option>
                                  <option value="NO_SIGNAL">No Signal</option>
                                  <option value="BAD_OVERTAKING">
                                    Bad overtaking
                                  </option>
                                  <option value="BAD_TURNING">Bad turning</option>
                                  <option value="USING_CELLPHONE">
                                    Using cell phone
                                  </option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Injury:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.injury}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'injury',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="FATAL">Fatal</option>
                                  <option value="SERIOUS">Serious</option>
                                  <option value="MINOR">Minor</option>
                                  <option value="NOT_INJURED">Not Injured</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Alcohol Suspicion:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.alchoholSuspicion}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'alchoholSuspicion',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="true">Yes</option>
                                  <option value="false">No</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Drug Suspicion:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.drugsSuspicion}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'drugsSuspicion',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="true">Yes</option>
                                  <option value="false">No</option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Seat belt/helmet:
                                </p>
                                <select
                                  className="input-record"
                                  value={minor.seatbeltState}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'seatbeltState',
                                      e.target.value
                                    )
                                  }
                                >
                                  <option value="WORN_CORRECTLY">
                                    Seat belt/helmet worn
                                  </option>
                                  <option value="NOT_WORN">Not worn</option>
                                  <option value="NOT_WORN_CORRECTLY">
                                    Not worn correctly
                                  </option>
                                </select>

                                <p style={{ marginTop: '10px', color: 'black' }}>
                                  Hospital:
                                </p>
                                <input
                                  className="input-record"
                                  value={minor.hospital}
                                  onChange={(e) =>
                                    handleMinorChange(
                                      partyIndex,
                                      minorIndex,
                                      'hospital',
                                      e.target.value
                                    )
                                  }
                                />

                                <hr
                                  style={{
                                    borderTop: '1px solid black',
                                    marginTop: '20px',
                                  }}
                                />
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
          <br />
          <br />
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button>Delete</Button>
        <Button autoFocus onClick={handleSubmit}>
          Save
        </Button>
        {isPopupOpen && <Popup onClose={togglePopup} />}
        <Button onClick={handleDialogClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default RecordDialog;


// Make sure `MovementCodePicker.js` is in the same folder (`src/components/MovementCodePicker.js`), 
// save `RecordDialog.js`, and test selecting a Movement Code under the **Crash Diagram** tab[cite: 15].