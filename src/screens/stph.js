import "./list.css";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import * as React from "react";
import { useQuery, useApolloClient, gql, useMutation } from "@apollo/client";
import ViewRecord from "../components/ViewRecord";
import { UPDATE_POST as VIEW_INCIDENT_BY_ID } from "../query_and_mutations/view_record";
import { UPDATE_POST } from "../query_and_mutations/update_record";

const GET_REVIEW_INCIDENTS = gql`
  query reviewFindAll($page: Float!) {
    incident_findAllByFilterWithPagination(
      filters: { isVerified: false }
      options: {
        paginationOption: { page: $page, resultsPerPage: 100 }
        sortOptions: { by: "createdAt", direction: "DESC" }
      }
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
          collisionType
          description
          encoderEmail
          light
          locationApproximate
          mainCause
          reportingAgency
          severities
          weather
          fromDateTime
          toDateTime
        }
      }
    }
  }
`;

const DELETE_INCIDENT_MUTATION = gql`
  mutation DeleteIncident($id: ID!) {
    incident_delete(id: $id)
  }
`;

function readSessionIdArray(key) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function getReviewStatus(incident, deniedIdsSet) {
  const noteStr = String(incident?.notes || "").toUpperCase();
  if (
    deniedIdsSet.has(String(incident?.id)) ||
    noteStr.includes("[DENIED]") ||
    noteStr.startsWith("DENIED:")
  ) {
    return {
      key: "DENIED",
      label: "Denied",
      bg: "#fdecea",
      color: "#c62828",
      border: "#ef9a9a",
    };
  }
  if (incident?.isVerified === true) {
    return {
      key: "VERIFIED",
      label: "Verified",
      bg: "#e6f4ea",
      color: "#137333",
      border: "#81c995",
    };
  }
  return {
    key: "PENDING",
    label: "Pending Review",
    bg: "#fef7e0",
    color: "#e37400",
    border: "#fdd663",
  };
}

function Stph() {
  const client = useApolloClient();
  const [dialogIsOpen1, setDialogIsOpen1] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const pageSize = 20;
  const [isPopupOpen, setIsPopupOpen] = React.useState(false);
  const [sortDirection, setSortDirection] = React.useState("DESC");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const [newIncidentIds, setNewIncidentIds] = React.useState(() =>
    readSessionIdArray("newly-added-incident-ids")
  );
  const [fetchedNewIncidents, setFetchedNewIncidents] = React.useState({});
  const [localEdits, setLocalEdits] = React.useState({});
  const [deniedIds, setDeniedIds] = React.useState(() =>
    readSessionIdArray("denied-incident-ids")
  );
  const [removedIds, setRemovedIds] = React.useState(() =>
    readSessionIdArray("removed-incident-ids")
  );

  const [editingIncident, setEditingIncident] = React.useState(null);
  const [editForm, setEditForm] = React.useState({
    address: "",
    mainCause: "",
    collisionType: "",
    weather: "",
    light: "",
    description: "",
    notes: "",
    statusAction: "PENDING",
  });

  const [pendingDeleteIncident, setPendingDeleteIncident] = React.useState(null);

  React.useEffect(() => {
    const syncNewIds = () => {
      setNewIncidentIds(readSessionIdArray("newly-added-incident-ids"));
    };
    window.addEventListener("newIncidentAdded", syncNewIds);
    window.addEventListener("storage", syncNewIds);
    return () => {
      window.removeEventListener("newIncidentAdded", syncNewIds);
      window.removeEventListener("storage", syncNewIds);
    };
  }, []);

  const openDialog1 = () => setDialogIsOpen1(true);
  const togglePopup = () => setIsPopupOpen((prev) => !prev);

  const closeDialog1 = () => {
    setDialogIsOpen1(false);
    sessionStorage.removeItem("incident-id");
  };

  const { loading, error, data, refetch } = useQuery(GET_REVIEW_INCIDENTS, {
    fetchPolicy: "network-only",
    variables: { page },
  });

  // Fetch any newly added IDs not present in the first paginated batch
  React.useEffect(() => {
    const rawEntities =
      data?.incident_findAllByFilterWithPagination?.entities || [];
    const rawIdSet = new Set(rawEntities.map((item) => String(item.id)));
    const removedSet = new Set(removedIds.map(String));

    const missingIds = newIncidentIds
      .map(String)
      .filter(
        (id) =>
          !removedSet.has(id) &&
          !rawIdSet.has(id) &&
          !fetchedNewIncidents[id]
      );

    if (missingIds.length === 0) return;

    let cancelled = false;
    Promise.all(
      missingIds.map(async (id) => {
        try {
          const res = await client.query({
            query: VIEW_INCIDENT_BY_ID,
            variables: { id },
            fetchPolicy: "network-only",
          });
          return res?.data?.incident_findOneById || null;
        } catch (err) {
          console.warn("Could not fetch new incident by ID:", id, err);
          return null;
        }
      })
    ).then((results) => {
      if (cancelled) return;
      const updates = {};
      results.forEach((inc) => {
        if (inc?.id != null) {
          updates[String(inc.id)] = inc;
        }
      });
      if (Object.keys(updates).length > 0) {
        setFetchedNewIncidents((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [data, newIncidentIds, removedIds, fetchedNewIncidents, client]);

  const [runDeleteMutation] = useMutation(DELETE_INCIDENT_MUTATION, {
    onError: (err) => {
      console.warn(
        "Backend delete mutation skipped/errored, applied local removal:",
        err.message
      );
    },
  });

  const newIdsSet = React.useMemo(
    () => new Set(newIncidentIds.map(String)),
    [newIncidentIds]
  );
  const deniedIdsSet = React.useMemo(
    () => new Set(deniedIds.map(String)),
    [deniedIds]
  );
  const removedIdsSet = React.useMemo(
    () => new Set(removedIds.map(String)),
    [removedIds]
  );

  const newOnlyIncidents = React.useMemo(() => {
    const raw = data?.incident_findAllByFilterWithPagination?.entities || [];
    const byId = new Map();

    Object.values(fetchedNewIncidents).forEach((inc) => {
      if (inc?.id != null) byId.set(String(inc.id), inc);
    });
    raw.forEach((inc) => {
      if (inc?.id != null) byId.set(String(inc.id), inc);
    });

    // Only include IDs tracked in newly-added-incident-ids
const filtered = Array.from(byId.values())
  .filter((inc) => {
    const idStr = String(inc.id);
    if (removedIdsSet.has(idStr)) return false;
    return newIdsSet.has(idStr) || inc.isVerified === false;
  })
      .map((inc) => {
        const override = localEdits[inc.id];
        if (!override) return inc;
        return {
          ...inc,
          isVerified:
            typeof override.isVerified === "boolean"
              ? override.isVerified
              : inc.isVerified,
          notes: override.notes !== undefined ? override.notes : inc.notes,
          incidentDetails: {
            ...inc.incidentDetails,
            mainCause: override.mainCause ?? inc.incidentDetails?.mainCause,
            collisionType:
              override.collisionType ?? inc.incidentDetails?.collisionType,
            weather: override.weather ?? inc.incidentDetails?.weather,
            light: override.light ?? inc.incidentDetails?.light,
            description:
              override.description ?? inc.incidentDetails?.description,
            location: {
              ...inc.incidentDetails?.location,
              address:
                override.address ?? inc.incidentDetails?.location?.address,
            },
          },
        };
      })
      .filter((inc) => {
        if (statusFilter === "ALL") return true;
        return getReviewStatus(inc, deniedIdsSet).key === statusFilter;
      });

    return sortDirection === "DESC" ? [...filtered].reverse() : filtered;
  }, [
    data,
    fetchedNewIncidents,
    newIdsSet,
    removedIdsSet,
    localEdits,
    deniedIdsSet,
    statusFilter,
    sortDirection,
  ]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  const totalPages = Math.max(1, Math.ceil(newOnlyIncidents.length / pageSize));
  const paginatedIncidents = newOnlyIncidents.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const handlePageChange = (event) => {
    const newPage = Number(event.target.value);
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handleSortChange = (direction) => {
    setSortDirection(direction);
    setPage(1);
    refetch({ page: 1 });
  };


  const openEditModal = (incident) => {
    const status = getReviewStatus(incident, deniedIdsSet);
    const d = incident.incidentDetails || {};
    setEditingIncident(incident);
    setEditForm({
      address: d.location?.address || "",
      mainCause: d.mainCause || "",
      collisionType: d.collisionType || "",
      weather: d.weather || "",
      light: d.light || "",
      description: d.description || "",
      notes: incident.notes || "",
      statusAction: status.key,
    });
  };

  const saveEditModal = (e) => {
    e.preventDefault();
    if (!editingIncident) return;
    const id = String(editingIncident.id);

    const nextDenied = new Set(deniedIds.map(String));
    let nextIsVerified = editingIncident.isVerified;
    let nextNotes = editForm.notes;

    if (editForm.statusAction === "DENIED") {
      nextDenied.add(id);
      nextIsVerified = false;
      if (!String(nextNotes || "").toUpperCase().includes("[DENIED]")) {
        nextNotes = nextNotes ? `[DENIED] ${nextNotes}` : "[DENIED]";
      }
    } else if (editForm.statusAction === "VERIFIED") {
      nextDenied.delete(id);
      nextIsVerified = true;
      nextNotes = String(nextNotes || "").replace(/^\[DENIED\]\s*/i, "");
    } else {
      nextDenied.delete(id);
      nextIsVerified = false;
      nextNotes = String(nextNotes || "").replace(/^\[DENIED\]\s*/i, "");
    }

    const updatedDeniedArr = Array.from(nextDenied);
    setDeniedIds(updatedDeniedArr);
    sessionStorage.setItem("denied-incident-ids", JSON.stringify(updatedDeniedArr));

    setLocalEdits((prev) => ({
      ...prev,
      [id]: {
        address: editForm.address,
        mainCause: editForm.mainCause,
        collisionType: editForm.collisionType,
        weather: editForm.weather,
        light: editForm.light,
        description: editForm.description,
        notes: nextNotes,
        isVerified: nextIsVerified,
      },
    }));

    setEditingIncident(null);
  };

  const confirmRemoveIncident = async () => {
    if (!pendingDeleteIncident) return;
    const id = String(pendingDeleteIncident.id);

    try {
      await runDeleteMutation({ variables: { id } });
    } catch {
      // Ignore if backend delete mutation is not wired
    }

    const nextRemoved = Array.from(new Set([...removedIds.map(String), id]));
    setRemovedIds(nextRemoved);
    sessionStorage.setItem("removed-incident-ids", JSON.stringify(nextRemoved));

    const nextNewIds = newIncidentIds.filter((item) => String(item) !== id);
    setNewIncidentIds(nextNewIds);
    sessionStorage.setItem("newly-added-incident-ids", JSON.stringify(nextNewIds));

    setPendingDeleteIncident(null);
  };

  const Popup = ({ onClose }) => {
    const [createPost_1] = useMutation(UPDATE_POST, {
      fetchPolicy: "network-only",
      onCompleted: (resData) => {
        if (resData) {
          alert("Data has been added to the DRIVER database");
          window.location.reload();
        }
      },
      onError: (err) => {
        console.error("Mutation error:", err);
        alert("An error occurred while submitting the form. Please try again.");
      },
    });

    return (
      <div className="popup">
        <div className="popup-inner">
          <h2>Are you sure you want to add this data to the DRIVER database?</h2>
          <button
            className="yes-btn"
            onClick={() => {
              const id = sessionStorage.getItem("incident-id");
              const description = sessionStorage.getItem("description");
              const encodeEmail = sessionStorage.getItem("email");
              const collisionType = sessionStorage.getItem("collision");
              const dateTime = sessionStorage.getItem("fromDate");
              const weather = sessionStorage.getItem("weather");
              const light = sessionStorage.getItem("light");
              const lat = sessionStorage.getItem("lat");
              const lng = sessionStorage.getItem("lng");
              const loc = sessionStorage.getItem("address");
              let locationApproximate = sessionStorage.getItem("approximate");
              const mainCause = sessionStorage.getItem("maincause");
              const reportingAgency = sessionStorage.getItem("agency");

              const lat_convert = parseFloat(lat);
              const lng_convert = parseFloat(lng);
              locationApproximate = locationApproximate === "true";

              createPost_1({
                variables: {
                  id,
                  description,
                  encodeEmail,
                  collisionType,
                  dateTime,
                  weather,
                  light,
                  lat_convert,
                  lng_convert,
                  loc,
                  locationApproximate,
                  mainCause,
                  reportingAgency,
                },
              });

              onClose();
            }}
          >
            Yes
          </button>
          <button className="no-btn" onClick={onClose}>
            No
          </button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <Header />
      <div style={{ padding: "12px 16px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "12px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "14px", fontWeight: 700 }}>
            </span>

            <label style={{ fontSize: "14px", fontWeight: 600 }}>
              Status Filter:{" "}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                style={{ padding: "4px 8px", borderRadius: "4px" }}
              >
                <option value="ALL">All Status</option>
                <option value="PENDING">Pending Review</option>
                <option value="VERIFIED">Verified</option>
                <option value="DENIED">Denied</option>
              </select>
            </label>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style={{ fontSize: "14px" }}>Date and Time</th>
              <th style={{ fontSize: "14px" }}>Location</th>
              <th style={{ fontSize: "14px" }}>Status</th>
              <th style={{ fontSize: "14px" }}>Validated Record?</th>
              <th style={{ fontSize: "14px" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedIncidents.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "16px" }}>
                  No newly added incident records to review yet.
                </td>
              </tr>
            ) : (
              paginatedIncidents.map((incident) => {
                const status = getReviewStatus(incident, deniedIdsSet);
                const d = incident.incidentDetails || {};

                return (
                  <tr key={incident.id}>
                    <td>
                      <button
                        type="button"
                        className="date-time-button"
                        onClick={() => {
                          sessionStorage.setItem("incident-id", incident.id);
                          openDialog1();
                        }}
                      >
                        {d.fromDateTime || "N/A"}
                      </button>
                    </td>
                    <td>{d.location?.address || "No address"}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 10px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: 700,
                          backgroundColor: status.bg,
                          color: status.color,
                          border: `1px solid ${status.border}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="database-btn"
                        onClick={() => {
                          sessionStorage.setItem("incident-id", incident.id);
                          sessionStorage.setItem(
                            "lat",
                            d.location?.latitude ?? ""
                          );
                          sessionStorage.setItem(
                            "lng",
                            d.location?.longitude ?? ""
                          );
                          sessionStorage.setItem(
                            "address",
                            d.location?.address ?? ""
                          );
                          sessionStorage.setItem(
                            "fromDate",
                            d.fromDateTime ?? ""
                          );
                          sessionStorage.setItem("toDate", d.toDateTime ?? "");
                          sessionStorage.setItem("weather", d.weather ?? "");
                          sessionStorage.setItem("light", d.light ?? "");
                          sessionStorage.setItem(
                            "severities",
                            d.severities ?? ""
                          );
                          sessionStorage.setItem(
                            "maincause",
                            d.mainCause ?? ""
                          );
                          sessionStorage.setItem(
                            "collision",
                            d.collisionType ?? ""
                          );
                          sessionStorage.setItem(
                            "agency",
                            d.reportingAgency ?? ""
                          );
                          sessionStorage.setItem("email", d.encoderEmail ?? "");
                          sessionStorage.setItem(
                            "description",
                            d.description ?? ""
                          );
                          sessionStorage.setItem(
                            "approximate",
                            String(Boolean(d.locationApproximate))
                          );
                          togglePopup();
                        }}
                      >
                        ADD to DRIVER dbase
                      </button>
                      {isPopupOpen && <Popup onClose={togglePopup} />}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(incident)}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "4px",
                            border: "1px solid #1a73e8",
                            backgroundColor: "#e8f0fe",
                            color: "#174ea6",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteIncident(incident)}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "4px",
                            border: "1px solid #d93025",
                            backgroundColor: "#fdecea",
                            color: "#c62828",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div style={{ marginTop: "12px" }}>
          <button
            type="button"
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
            style={{ width: "60px", marginLeft: "5px" }}
          />
          <span>&nbsp;&nbsp; / {totalPages}&nbsp;&nbsp;</span>
          <button
            type="button"
            className="next-button"
            onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={page === totalPages}
          >
            Next
          </button>

          <button
            type="button"
            className="asc-button"
            onClick={() => handleSortChange("ASC")}
          >
            Sort Ascending
          </button>
          <button
            type="button"
            className="desc-button"
            onClick={() => handleSortChange("DESC")}
          >
            Sort Descending
          </button>
        </div>
      </div>

      {/* Edit Record & Status Modal */}
      {editingIncident && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.45)",
            zIndex: 1400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onSubmit={saveEditModal}
            style={{
              backgroundColor: "#fff",
              borderRadius: "8px",
              padding: "20px",
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <h3 style={{ margin: 0 }}>Edit Review Record</h3>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Review Status
              <select
                value={editForm.statusAction}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    statusAction: e.target.value,
                  }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              >
                <option value="PENDING">Pending Review (Orange)</option>
                <option value="VERIFIED">Verified (Green)</option>
                <option value="DENIED">Denied (Red)</option>
              </select>
            </label>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Location Address
              <input
                type="text"
                value={editForm.address}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, address: e.target.value }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              />
            </label>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Main Cause
              <input
                type="text"
                value={editForm.mainCause}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, mainCause: e.target.value }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              />
            </label>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Collision Type
              <input
                type="text"
                value={editForm.collisionType}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    collisionType: e.target.value,
                  }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              />
            </label>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Description
              <input
                type="text"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              />
            </label>

            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Notes
              <textarea
                rows={3}
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                style={{ width: "100%", padding: "6px", marginTop: "4px" }}
              />
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
                marginTop: "8px",
              }}
            >
              <button
                type="button"
                onClick={() => setEditingIncident(null)}
                style={{ padding: "6px 12px", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "6px 14px",
                  backgroundColor: "#1a73e8",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Remove Confirmation Modal */}
      {pendingDeleteIncident && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.45)",
            zIndex: 1400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              borderRadius: "8px",
              padding: "20px",
              width: "100%",
              maxWidth: "400px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Remove Record?</h3>
            <p style={{ fontSize: "14px", color: "#3c4043" }}>
              Remove record{" "}
              <strong>
                {pendingDeleteIncident.incidentDetails?.location?.address ||
                  pendingDeleteIncident.id}
              </strong>{" "}
              from the review list?
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              <button
                type="button"
                onClick={() => setPendingDeleteIncident(null)}
                style={{ padding: "6px 12px", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRemoveIncident}
                style={{
                  padding: "6px 14px",
                  backgroundColor: "#c62828",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <ViewRecord open={dialogIsOpen1} onClose={closeDialog1} />
      <Outlet />
    </div>
  );
}

export default Stph;