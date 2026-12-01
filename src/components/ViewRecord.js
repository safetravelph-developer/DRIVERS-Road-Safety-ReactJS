import {
  Tabs,
  Tab,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Divider,
} from '@mui/material';
import { useState, useEffect } from 'react';
import { UPDATE_POST } from '../query_and_mutations/view_record';
import { useQuery } from '@apollo/client';
import { MovementCodeSvg } from './MovementCodePicker';

function ViewRecord(props) {
  const { open, onClose } = props;

  const [isHidden, setIsHidden] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [partiesTabValue, setPartiesTabValue] = useState(0);
  const [collectionNote, setCollectionNote] = useState('');

  useEffect(() => {
    const sessionName = sessionStorage.getItem('login_user');
    if (sessionName === 'true') {
      setIsHidden(true);
    }
  }, []);

  const id = sessionStorage.getItem('incident-id');
  const savedDiagramUrl = id
    ? localStorage.getItem(`crash_diagram_${id}`)
    : null;

  const { loading, error, data } = useQuery(UPDATE_POST, {
    skip: !id,
    fetchPolicy: 'network-only',
    variables: { id },
  });

  // Load note by record_id from the `notes` collection (API/REST if configured, plus local fallback)
  useEffect(() => {
    if (!open || !id) {
      setCollectionNote('');
      return;
    }

    const cachedNote =
      localStorage.getItem(`notes_${id}`) ||
      localStorage.getItem(`record_note_${id}`) ||
      '';
    setCollectionNote(cachedNote);

    const notesApiBase = process.env.REACT_APP_NOTES_API_URL;
    if (!notesApiBase) return;

    let cancelled = false;
    fetch(`${notesApiBase.replace(/\/$/, '')}?record_id=${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload) return;
        const doc = Array.isArray(payload) ? payload[0] : payload;
        const fetchedText =
          doc?.note ?? doc?.notes ?? doc?.text ?? doc?.content ?? '';
        if (fetchedText) {
          setCollectionNote(String(fetchedText));
        }
      })
      .catch((err) => {
        console.error('Failed to fetch from notes collection by record_id:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [open, id]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handlePartiesTabChange = (event, newValue) => {
    setPartiesTabValue(newValue);
  };

  const incident = data?.incident_findOneById;
  const resolvedNote =
    incident?.notes ||
    incident?.incidentDetails?.notes ||
    collectionNote ||
    'No notes found for this record.';
  const currentMovementCode =
  incident?.crashDiagram?.movementCode ||
  incident?.incidentDetails?.movementCode ||
  '';
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
      className="dialog-filter1"
      sx={{ '& .MuiDialog-paper': { width: '90%' } }}
      maxWidth="md"
    >
      <DialogTitle id="alert-dialog-title">{'Record'}</DialogTitle>
      <hr
        style={{
          background: 'lightgrey',
          color: 'lightgrey',
          borderColor: 'lightgrey',
          height: '1px',
        }}
      />
      <DialogContent>
        <Box
          className="responsive-box"
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            '@media (max-width: 600px)': {
              padding: '8px',
            },
          }}
        >
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            aria-label="basic tabs example"
          >
            <Tab label="Incident Details" />
            <Tab label="Notes" />
            <Tab label="Crash Diagram" />
            <Tab label="Parties" />
          </Tabs>
        </Box>
        <DialogContentText id="alert-dialog-description" component="div">
          {loading && <p>Loading record...</p>}
          {error && <p>Error: {error.message}</p>}

          {!loading && !error && incident && tabValue === 0 && (
            <div>
              <br />
              <h3>Incident Details</h3>
              <br />
              <p>
                <strong>Address:</strong>{' '}
                {incident.incidentDetails?.location?.address}
              </p>
              <p>
                <strong>Date and Time:</strong>{' '}
                {incident.incidentDetails?.fromDateTime}
              </p>
              <p>
                <strong>Weather:</strong> {incident.incidentDetails?.weather}
              </p>
              <p>
                <strong>Light:</strong> {incident.incidentDetails?.light}
              </p>
              <p>
                <strong>Severities:</strong>{' '}
                {incident.incidentDetails?.severities}
              </p>
              <p>
                <strong>Main Cause:</strong> {incident.incidentDetails?.mainCause}
              </p>
              <p>
                <strong>Collision Type:</strong>{' '}
                {incident.incidentDetails?.collisionType}
              </p>
              <p>
                <strong>Reporting Agency:</strong>{' '}
                {incident.incidentDetails?.reportingAgency}
              </p>
              <p>
                <strong>Encoder Email:</strong>{' '}
                {incident.incidentDetails?.encoderEmail}
              </p>
              <p>
                <strong>Description:</strong>{' '}
                {incident.incidentDetails?.description}
              </p>
            </div>
          )}

          {!loading && !error && tabValue === 1 && (
            <div>
              <br />
              <h3>Notes</h3>
              <p style={{ fontSize: '12px', color: '#5f6368' }}>
                Record ID: {id || 'N/A'}
              </p>
              <br />
              <p>{resolvedNote}</p>
            </div>
          )}

          {!loading && !error && incident && tabValue === 2 && (
            <div>
              <br />
              <h3>Crash Diagram</h3>
              <br />
              {currentMovementCode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <MovementCodeSvg code={currentMovementCode} size={48} />
              <span>Code: <strong>{currentMovementCode}</strong></span>
              </div>
              )}
              <p>
                <strong>Crash Type:</strong>{' '}
                {incident.crashDiagram?.crashType ||
                  incident.incidentDetails?.crashType ||
                  'N/A'}
              </p>
              <p>
                <strong>Movement Code:</strong>{' '}
                {incident.crashDiagram?.movementCode ||
                  incident.incidentDetails?.movementCode ||
                  'N/A'}
              </p>
              {savedDiagramUrl && (
                <div style={{ marginTop: '14px' }}>
                  <strong>Diagram Image:</strong>
                  <img
                    src={savedDiagramUrl}
                    alt="Crash Diagram"
                    style={{
                      display: 'block',
                      maxWidth: '100%',
                      maxHeight: '300px',
                      marginTop: '8px',
                      borderRadius: '6px',
                      border: '1px solid #dadce0',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {!loading && !error && incident && tabValue === 3 && (
            <div>
              <br />
              <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs
                  value={partiesTabValue}
                  onChange={handlePartiesTabChange}
                  aria-label="parties tabs"
                >
                  <Tab label="Party Overview" />
                  <Tab label="Adult" />
                  <Tab label="Minor" />
                </Tabs>
              </Box>
              <br />
              {partiesTabValue === 0 && (
                <div>
                  <h3>Party Overview</h3>
                  {(incident.parties || []).map((party, index) => (
                    <div key={index}>
                      <p>
                        <strong>Party Index:</strong> {party.partyIndex}
                      </p>

                      <h4>Vehicle Details:</h4>
                      {party.vehicle ? (
                        <>
                          <p>
                            Classification:{' '}
                            {party.vehicle?.classification || 'N/A'}
                          </p>
                          <p>
                            Vehicle Type: {party.vehicle?.vehicleType || 'N/A'}
                          </p>
                          <p>Make: {party.vehicle?.make || 'N/A'}</p>
                          <p>
                            Plate Number: {party.vehicle?.plateNumber || 'N/A'}
                          </p>
                          <p>Model: {party.vehicle?.model || 'N/A'}</p>
                          <p>Maneuver: {party.vehicle?.maneuver || 'N/A'}</p>
                          <p>Damages: {party.vehicle?.damages || 'N/A'}</p>
                          <p>Defects: {party.vehicle?.defects || 'N/A'}</p>
                          <p>Loading: {party.vehicle?.loading || 'N/A'}</p>
                          <p>
                            Insurance Details:{' '}
                            {party.vehicle?.insuranceDetails || 'N/A'}
                          </p>
                          <p>
                            Engine Number:{' '}
                            {party.vehicle?.engineNumber || 'N/A'}
                          </p>
                          <p>
                            Chassis Number:{' '}
                            {party.vehicle?.chassisNumber || 'N/A'}
                          </p>
                        </>
                      ) : (
                        <p>No vehicle details recorded for this party.</p>
                      )}

                      <Divider sx={{ margin: '20px 0' }} />
                    </div>
                  ))}
                </div>
              )}
              {partiesTabValue === 1 && (
                <div>
                  <h3>Adult</h3>
                  {(incident.parties || []).map((party, partyIndex) => (
                    <div key={partyIndex}>
                      <h5>Party Index: {party.partyIndex}</h5>
                      {party.adults && party.adults.length > 0 ? (
                        party.adults.map((adult, adultIndex) => (
                          <div key={adultIndex}>
                            <p>
                              <strong>Involvement:</strong> {adult.involvement}
                            </p>
                            <p>
                              <strong>First Name:</strong> {adult.firstName}
                            </p>
                            <p>
                              <strong>Last Name:</strong> {adult.lastName}
                            </p>
                            <p>
                              <strong>Address:</strong> {adult.address}
                            </p>
                            <p>
                              <strong>Gender:</strong> {adult.gender}
                            </p>
                            <p>
                              <strong>License Number:</strong>{' '}
                              {adult.licenseNumber}
                            </p>
                            <p>
                              <strong>Age:</strong> {adult.age}
                            </p>
                            <p>
                              <strong>Driver Error:</strong> {adult.driverError}
                            </p>
                            <p>
                              <strong>Injury:</strong> {adult.injury}
                            </p>
                            <p>
                              <strong>Alcohol Suspicion:</strong>{' '}
                              {adult.alchoholSuspicion}
                            </p>
                            <p>
                              <strong>Drugs Suspicion:</strong>{' '}
                              {adult.drugsSuspicion}
                            </p>
                            <p>
                              <strong>Seatbelt State:</strong>{' '}
                              {adult.seatbeltState}
                            </p>
                            <p>
                              <strong>Hospital:</strong> {adult.hospital}
                            </p>
                            <Divider sx={{ margin: '20px 0' }} />
                          </div>
                        ))
                      ) : (
                        <p>No Adults Details available for this party.</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {partiesTabValue === 2 && (
                <div>
                  <h3>Minor</h3>
                  {(incident.parties || []).map((party, partyIndex) => (
                    <div key={partyIndex}>
                      <h5>Party Index: {party.partyIndex}</h5>
                      {party.minors && party.minors.length > 0 ? (
                        party.minors.map((minor, minorIndex) => (
                          <div key={minorIndex}>
                            <p>
                              <strong>Grade Level:</strong> {minor.gradeLevel}
                            </p>
                            <p>
                              <strong>Involvement:</strong> {minor.involvement}
                            </p>
                            <p>
                              <strong>First Name:</strong> {minor.firstName}
                            </p>
                            <p>
                              <strong>Last Name:</strong> {minor.lastName}
                            </p>
                            <p>
                              <strong>Address:</strong> {minor.address}
                            </p>
                            <p>
                              <strong>Gender:</strong> {minor.gender}
                            </p>
                            <p>
                              <strong>License Number:</strong>{' '}
                              {minor.licenseNumber}
                            </p>
                            <p>
                              <strong>Age:</strong> {minor.age}
                            </p>
                            <p>
                              <strong>Driver Error:</strong> {minor.driverError}
                            </p>
                            <p>
                              <strong>Injury:</strong> {minor.injury}
                            </p>
                            <p>
                              <strong>Alcohol Suspicion:</strong>{' '}
                              {minor.alchoholSuspicion}
                            </p>
                            <p>
                              <strong>Drugs Suspicion:</strong>{' '}
                              {minor.drugsSuspicion}
                            </p>
                            <p>
                              <strong>Seatbelt State:</strong>{' '}
                              {minor.seatbeltState}
                            </p>
                            <p>
                              <strong>Hospital:</strong> {minor.hospital}
                            </p>
                            <Divider sx={{ margin: '20px 0' }} />
                          </div>
                        ))
                      ) : (
                        <p>No Child Details available for this party.</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        {!isHidden && <Button onClick={onClose}>Close</Button>}
        {isHidden && <Button onClick={onClose}>Close</Button>}
      </DialogActions>
    </Dialog>
  );
}

export default ViewRecord;
// ```[cite: 15]

// ### If Your `notes` Collection Is Queried via GraphQL Instead of a REST Endpoint
// If your backend exposes a GraphQL query/field for the `notes` collection using `record_id` (for example `notes_findByRecordId(record_id: $id)`), 
// share the GraphQL query name or backend resolver and I can wire `useQuery` directly to that query by `record_id`.