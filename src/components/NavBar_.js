import { menuItemsData } from '../MenuItemsData';
import MenuItems from './MenuItems';
import { CiFilter } from 'react-icons/ci';
import { BsFillPinMapFill, BsListNested } from 'react-icons/bs';
import { useNavigate } from 'react-router-dom';
import * as React from 'react';
import DateFilter from './DateFilter';
import ReportDialog from './ReportDialog';
import { List } from '@mui/material';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import { gql, useQuery } from '@apollo/client';

const GET_LOCATIONS = gql`
  query sampleFindAllValidated {
    incident_findAllByFilterWithPagination(
      filters: { isVerified: true }
      options: { paginationOption: { page: 1, resultsPerPage: 1 } }
    ) {
      paginationDetails {
        totalCount
      }
    }
  }
`;

const GET_LOCATIONS_1 = gql`
  query sampleFindAllUnvalidated {
    incident_findAllByFilterWithPagination(
      filters: { isVerified: false }
      options: { paginationOption: { page: 1, resultsPerPage: 1 } }
    ) {
      paginationDetails {
        totalCount
      }
    }
  }
`;

const PIN_CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#d93025" stroke="#ffffff" stroke-width="1.5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`
);

function applyPinCursorStyle(active) {
  const cursorValue = active
    ? `url("data:image/svg+xml,${PIN_CURSOR_SVG}") 16 30, crosshair`
    : '';

  document.body.style.cursor = cursorValue;

  const mapContainers = document.querySelectorAll(
    '.leaflet-container, .gm-style'
  );
  mapContainers.forEach((el) => {
    el.style.cursor = cursorValue;
  });

  // Override Leaflet's .leaflet-grab cursor while pin mode is active
  let styleTag = document.getElementById('driver-pin-cursor-style');
  if (active) {
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'driver-pin-cursor-style';
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
      body, .leaflet-container, .leaflet-grab, .leaflet-interactive, .gm-style {
        cursor: ${cursorValue} !important;
      }
    `;
  } else if (styleTag) {
    styleTag.remove();
  }
}

function Navbar() {
  const item_value = sessionStorage.getItem('login_user');
  const selected_menu = sessionStorage.getItem('selected_menu');
  const navigate = useNavigate();

  const [openhelp, setOpen] = React.useState(false);
  const [dialogIsOpen, setDialogIsOpen] = React.useState(false);
  const [dialogIsOpen2, setDialogIsOpen2] = React.useState(false);
  const [isPinMode, setIsPinMode] = React.useState(
    () => sessionStorage.getItem('record-button') === 'clicked'
  );

  React.useEffect(() => {
    const syncPinState = () => {
      const active = sessionStorage.getItem('record-button') === 'clicked';
      setIsPinMode(active);
      applyPinCursorStyle(active);
    };

    syncPinState();
    window.addEventListener('pin-mode-changed', syncPinState);
    return () => {
      window.removeEventListener('pin-mode-changed', syncPinState);
      applyPinCursorStyle(false);
    };
  }, []);

  const {
    data: data1,
    loading: loading1,
    error: error1,
    refetch: refetch1,
  } = useQuery(GET_LOCATIONS);

  const {
    data: data2,
    loading: loading2,
    error: error2,
    refetch: refetch2,
  } = useQuery(GET_LOCATIONS_1);

  const handleClickOpen = () => {
    refetch1().catch(() => {});
    refetch2().catch(() => {});
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const handleChange_privacy = () => {
    sessionStorage.setItem('selected_menu', 'Privacy');
    navigate('/privacy');
  };

  const handleChange_stph = () => {
    sessionStorage.setItem('selected_menu', 'Data-review');
    navigate('/data-review');
  };

  const openDialog = () => setDialogIsOpen(true);
  const closeDialog = () => setDialogIsOpen(false);

  const openDialog1 = () => {
    const nextPinMode = !isPinMode;
    sessionStorage.setItem(
      'record-button',
      nextPinMode ? 'clicked' : 'not-clicked'
    );
    setIsPinMode(nextPinMode);
    applyPinCursorStyle(nextPinMode);
    window.dispatchEvent(new Event('pin-mode-changed'));
  };

  const openDialog2 = () => setDialogIsOpen2(true);
  const closeDialog2 = () => setDialogIsOpen2(false);

  const hideAdminTools = item_value !== 'false';
  const hideReportFilter =
    selected_menu !== 'Reports' &&
    selected_menu !== 'Reports & Charts' &&
    window.location.pathname !== '/reports';
  const hideSummaryButton = selected_menu !== 'Data-review';

  const isOffline = Boolean(error1 || error2);
  const isLoadingCounts = loading1 || loading2;

  const totalCount_validated = isOffline
    ? 'Offline'
    : isLoadingCounts
      ? 'Loading...'
      : (data1?.incident_findAllByFilterWithPagination?.paginationDetails
          ?.totalCount ?? 0);

  const totalCount_not_validated = isOffline
    ? 'Offline'
    : isLoadingCounts
      ? 'Loading...'
      : (data2?.incident_findAllByFilterWithPagination?.paginationDetails
          ?.totalCount ?? 0);

  const depthLevel = 0;

  return (
    <nav className="desktop-nav">
      <ul className="menus">
        {menuItemsData.map((menu, index) => (
          <MenuItems items={menu} key={index} depthLevel={depthLevel} />
        ))}

        <List>
          <button className="filter-box" onClick={openDialog}>
            <div style={{ marginTop: '5px' }}>
              <CiFilter />
            </div>
          </button>
          <DateFilter open={dialogIsOpen} onClose={closeDialog} />
        </List>

        <List>
          <button
            className="record-box"
            onClick={openDialog1}
            hidden={hideAdminTools}
            title={
              isPinMode
                ? 'Pin Mode Active — Click on map to add record, or click here again to cancel'
                : 'Add New Record Pin'
            }
            style={{
              backgroundColor: isPinMode ? '#d93025' : undefined,
              color: isPinMode ? '#ffffff' : undefined,
              border: isPinMode ? '2px solid #ffffff' : undefined,
              borderRadius: '4px',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ marginTop: '5px' }}>
              <BsFillPinMapFill />
            </div>
          </button>
        </List>


        <button className="privacy-box" onClick={handleChange_privacy}>
          <p>Privacy</p>
        </button>

        <button
          className="stph-box"
          onClick={handleChange_stph}
          hidden={hideAdminTools}
        >
          <p>Data Review</p>
        </button>

        <button
          className="privacy-box"
          onClick={handleClickOpen}
          hidden={hideSummaryButton}
        >
          <p>Summary</p>
        </button>

        <Dialog
          open={openhelp}
          onClose={handleClose}
          PaperProps={{
            sx: { width: '500px', height: '250px' },
          }}
        >
          <DialogContent>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h3 style={{ margin: 0 }}>Data Summary</h3>
              <span
                style={{
                  fontSize: '12px',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  backgroundColor: isOffline ? '#fdecea' : '#e6f4ea',
                  color: isOffline ? '#b71c1c' : '#137333',
                  fontWeight: 600,
                }}
              >
                {isOffline ? '● API Offline' : '● API Connected'}
              </span>
            </div>
            <br />
            <br />
            <div>
              <h4 style={{ display: 'inline' }}>Validated Data: </h4>
              <p style={{ display: 'inline' }}>
                &nbsp;&nbsp;{totalCount_validated}
              </p>
            </div>
            <br />
            <div>
              <h4 style={{ display: 'inline' }}>Unvalidated Data: </h4>
              <p style={{ display: 'inline' }}>
                &nbsp;&nbsp;{totalCount_not_validated}
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </ul>
    </nav>
  );
}

export default Navbar;