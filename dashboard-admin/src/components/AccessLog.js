import React, { useState, useEffect } from "react";
import { ListGroup, Button, Badge, Row, Col, Card, Form, InputGroup, Alert, Modal, Table } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./AccessLog.css";
import {
  faHistory,
  faCheck,
  faTimes,
  faTrash,
  faSearch,
  faExclamationTriangle,
  faInfoCircle,
  faCheckCircle,
  faClock,
  faFilter,
  faEnvelope,
  faUser,
  faDoorOpen,
  faShieldAlt,
  faDownload,
  faEye,
  faCalendarAlt,
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";

import { fetchAccessLogs, markAsRead, deleteAccessLog, exportAccessLogs, getAccessStatistics } from "../services/AccessLogService";
// AccessCalendar was replaced with an inline calendar UI to restore the original look

const AccessLog = () => {
  const [accessLogs, setAccessLogs] = useState([]);
  const todayIso = new Date().toISOString().slice(0,10);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  // default to show all dates
  const [dateRange, setDateRange] = useState("all");
  const [specificDate, setSpecificDate] = useState(todayIso);
  const [specificMonth, setSpecificMonth] = useState('');
  const [specificYear, setSpecificYear] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("table"); // table atau card

  // Load real-time data dari Firebase
  useEffect(() => {
    const unsubscribe = fetchAccessLogs((data) => {
      setAccessLogs(data);
      setLoading(false);
    });

    return () => {
      if (unsubscribe && typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const handleDeleteLog = async (id) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus log akses ini?")) {
      try {
        await deleteAccessLog(id);
      } catch (error) {
        console.error("Error deleting access log:", error);
        alert("Gagal menghapus log akses");
      }
    }
  };

  const handleViewLog = (log) => {
    setSelectedLog(log);
    setShowModal(true);
    if (!log.read) {
      markAsRead(log.id);
    }
  };

  // Format timestamp menjadi tanggal yang lebih readable
  const formatTimestamp = (timestamp) => {
    if (!timestamp && timestamp !== 0) return "Unknown time";
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return "Unknown time";
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // Format tanggal untuk filter
  const formatDate = (timestamp) => {
    if (!timestamp && timestamp !== 0) return "-";
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID");
  };

  // Extract user/device name dari message
  const extractAccessTarget = (message) => {
    if (message.includes("Access granted to:")) {
      return message.split("Access granted to:")[1]?.trim() || "Unknown";
    } else if (message.includes("Akses diberikan kepada:")) {
      return message.split("Akses diberikan kepada:")[1]?.trim() || "Unknown";
    }
    return "Unknown";
  };

  // Filter data
  const filteredLogs = accessLogs.filter((log) => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) || extractAccessTarget(log.message).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || log.type === filterType;
    const matchesStatus = filterStatus === "all" || (filterStatus === "read" ? log.read : !log.read);
    let matchesDate = true;
    if (dateRange !== "all") {
      // helper to get YYYY-MM-DD from timestamp
      const toYmd = (ts) => {
        if (!ts && ts !== 0) return null;
        const d = new Date(ts);
        if (isNaN(d.getTime())) return null;
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dd}`;
      };

      const logYmd = toYmd(log.timestamp);
      const today = new Date();
      const todayYmd = toYmd(today);

      if (dateRange === 'today') {
        matchesDate = logYmd === todayYmd;
      } else if (dateRange === 'yesterday') {
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        matchesDate = logYmd === toYmd(yesterday);
      } else if (dateRange === 'lastweek') {
        const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
        matchesDate = log.timestamp && new Date(log.timestamp) >= weekAgo;
      } else if (dateRange === 'specific') {
        if (specificDate && logYmd) {
          matchesDate = logYmd === specificDate;
        } else {
          matchesDate = false;
        }
      } else if (dateRange === 'month') {
        if (specificMonth && logYmd) {
          const [ymYear, ymMonth] = specificMonth.split('-');
          const [ly, lm] = [logYmd.slice(0,4), logYmd.slice(5,7)];
          matchesDate = ly === ymYear && lm === ymMonth.padStart(2,'0');
        } else matchesDate = false;
      } else if (dateRange === 'year') {
        if (specificYear && logYmd) {
          matchesDate = logYmd.slice(0,4) === String(specificYear);
        } else matchesDate = false;
      }
    }

    return matchesSearch && matchesType && matchesStatus && matchesDate;
  });

  // Calendar helpers
  const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

  const buildCalendar = (forMonth) => {
    const start = startOfMonth(forMonth);
    const end = endOfMonth(forMonth);
    // find first day of week for the calendar (Sun=0)
    const startDay = start.getDay();
    const days = [];
    // previous month padding
    const prevEnd = new Date(forMonth.getFullYear(), forMonth.getMonth(), 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      days.push({ date: new Date(forMonth.getFullYear(), forMonth.getMonth() - 1, prevEnd - i), inMonth: false });
    }
    // current month days
    for (let d = 1; d <= end.getDate(); d++) {
      days.push({ date: new Date(forMonth.getFullYear(), forMonth.getMonth(), d), inMonth: true });
    }
    // next month padding to fill 42 cells
    while (days.length % 7 !== 0) {
      const nextIndex = days.length - (startDay + end.getDate()) + 1;
      days.push({ date: new Date(forMonth.getFullYear(), forMonth.getMonth() + 1, days.length - (startDay + end.getDate()) + 1), inMonth: false });
    }
    return days;
  };

  const calendarDays = buildCalendar(calendarMonth);

  // counts per day to show badges on calendar
  const dateCounts = accessLogs.reduce((acc, l) => {
    try {
    const toYmd = (ts) => {
      if (!ts && ts !== 0) return null;
      const d = new Date(ts);
      if (isNaN(d.getTime())) return null;
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${dd}`;
    };
    const k = toYmd(l.timestamp) || '-';
    acc[k] = (acc[k] || 0) + 1;
    } catch (e) {}
    return acc;
  }, {});

  const prevMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  const nextMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));

  const onSelectDate = (d) => {
    // set specificDate in YYYY-MM-DD (local date)
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${dd}`;
    setSpecificDate(iso);
    setDateRange('specific');
  };

  const filterDataByDate = (dateIso) => {
    // dateIso may be null/empty to clear
    if (!dateIso) {
      setSpecificDate('');
      setDateRange('all');
      return;
    }
    setSpecificDate(dateIso);
    setDateRange('specific');
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilterType('all');
    setFilterStatus('all');
    setDateRange('all');
    setSpecificDate('');
    setSpecificMonth('');
    setSpecificYear('');
  }

  // Icon berdasarkan tipe akses
  const getAccessIcon = (message) => {
    if (!message) return faShieldAlt;
    if (message.includes("Touch Sensor") || message.includes("Touch 2") || message.includes("TOUCH")) {
      return faDoorOpen;
    } else if (message.toLowerCase().includes("employee") || message.toLowerCase().includes("sulthan")) {
      return faUser;
    }
    return faShieldAlt;
  };

  // Warna badge berdasarkan status
  const getStatusBadgeVariant = (read) => {
    return read ? "success" : "warning";
  };

  const getStatusText = (read) => {
    return read ? "Processed" : "New";
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "200px" }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="access-log-container">
      <div className="access-log-header">
        <h2 className="access-log-title">
          <FontAwesomeIcon icon={faHistory} className="me-2" />
          Log Akses
          <Badge bg="info" className="access-log-badge">
            {accessLogs.length}
          </Badge>
        </h2>
        <div className="view-mode-toggle">
          <Button className={`view-mode-btn ${viewMode === "table" ? "active" : ""}`} onClick={() => setViewMode("table")}>
            <FontAwesomeIcon icon={faEye} className="me-1" />
            Tabel
          </Button>
          <Button className={`view-mode-btn ${viewMode === "card" ? "active" : ""}`} onClick={() => setViewMode("card")}>
            <FontAwesomeIcon icon={faEnvelope} className="me-1" />
            Kartu
          </Button>
        </div>
      </div>

      {/* Search & Filter Section */}
      <Card className="filter-section">
        <Card.Body>
          <Row>
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text>
                  <FontAwesomeIcon icon={faSearch} />
                </InputGroup.Text>
                <Form.Control type="text" placeholder="Cari berdasarkan user atau device..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </InputGroup>
            </Col>
            <Col md={2}>
              <Form.Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="all">Semua Tipe</option>
                <option value="access">Akses Diberikan</option>
                <option value="system">Sistem</option>
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">Semua Status</option>
                <option value="read">Sudah Diproses</option>
                <option value="unread">Baru</option>
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Select value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
                <option value="all">Semua Waktu</option>
                <option value="today">Hari Ini</option>
                <option value="yesterday">Kemarin</option>
                <option value="lastweek">Minggu Lalu</option>
                <option value="specific">Pilih Tanggal</option>
                <option value="month">Bulan</option>
                <option value="year">Tahun</option>
              </Form.Select>

              {/* inline inputs shown under the select to keep grid tidy */}
              {/* calendar UI will control specific date/month/year selection; inline inputs removed */}
            </Col>
            <Col md={2} className="d-flex align-items-start justify-content-end">
              <Button className="export-btn" onClick={() => exportAccessLogs(filteredLogs)}>
                <FontAwesomeIcon icon={faDownload} className="me-1" />
                Export
              </Button>
            &nbsp;
            <Button variant="outline-secondary" onClick={resetFilters} className="ms-2">Reset Filters</Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Inline interactive calendar (restored) */}
      <div className="access-calendar-inline card mt-3 p-2">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <Button variant="light" size="sm" onClick={prevMonth} title="Bulan sebelumnya">
            <FontAwesomeIcon icon={faChevronLeft} />
          </Button>
          <strong>{calendarMonth.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}</strong>
          <Button variant="light" size="sm" onClick={nextMonth} title="Bulan berikutnya">
            <FontAwesomeIcon icon={faChevronRight} />
          </Button>
        </div>

        {/* Weekday headers */}
        <div className="calendar-grid"> 
          {['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map((wd) => (
            <div key={wd} className="calendar-day-name text-center small">
              {wd}
            </div>
          ))}

          {calendarDays.map((cell, idx) => {
            const d = cell.date;
            // local YYYY-MM-DD to match toYmd used elsewhere
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const iso = `${y}-${m}-${dd}`;
            const today = new Date();
            const isToday = d.toDateString() === today.toDateString();
            const isSelected = specificDate && iso === specificDate;
            // disable future dates
            const cellDateZero = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
            const todayZero = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
            const isFuture = cellDateZero > todayZero;

            return (
              <div key={idx} className={`calendar-cell text-center ${cell.inMonth ? '' : 'muted'}`}>
                <Button
                  variant={isSelected ? 'primary' : 'light'}
                  size="sm"
                  disabled={isFuture}
                  onClick={() => { if (!isFuture) onSelectDate(d); }}
                  title={iso}
                >
                  <div>{d.getDate()}</div>
                  {dateCounts[iso] && <Badge bg="info" pill style={{ fontSize: '0.65em', marginTop: 4 }}>{dateCounts[iso]}</Badge>}
                </Button>
                {isToday && <div className="today-dot" style={{height:6,width:6,background:'#4CAF50',borderRadius:6,margin:'4px auto'}}></div>}
              </div>
            );
          })}
        </div>

        <div className="d-flex justify-content-center mt-2">
          <Button variant="outline-secondary" size="sm" onClick={() => filterDataByDate('')}>
            Clear
          </Button>
        </div>
      </div>

      {/* Access Logs Display */}
      <div className="results-fade">
      {filteredLogs.length === 0 ? (
        <Alert variant="info">
          <FontAwesomeIcon icon={faInfoCircle} className="me-2" />
          {accessLogs.length === 0 ? "Tidak ada log akses" : "Tidak ada log akses yang sesuai dengan filter"}
        </Alert>
      ) : viewMode === "table" ? (
        // Table View
        <Card className="access-log-table">
          <Card.Body className="p-0">
            <Table responsive hover>
              <thead className="table-dark">
                <tr>
                  <th>Waktu</th>
                  <th>Target / Sensor</th>
                  <th>Sensor ID</th>
                  <th>Jenis</th>
                  <th>Status</th>
                  <th>Pesan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id} className={!log.read ? "unread" : ""}>
                    <td>
                      <div className="d-flex align-items-center">
                        <FontAwesomeIcon icon={faClock} className="me-1 text-muted" />
                        <small>{formatTimestamp(log.timestamp)}</small>
                      </div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center">
                        <FontAwesomeIcon icon={getAccessIcon(log.message || log.device || log.type)} className="me-2 text-primary" />
                        <strong>{log.target || extractAccessTarget(log.message)}</strong>
                      </div>
                    </td>
                    <td>
                      <div>
                        <small className="text-muted">{log.device || log.sensor_id || '-'}</small>
                      </div>
                    </td>
                    <td>
                      <Badge className={`type-badge ${log.type || ''}`}>
                        {log.type === 'access_granted' ? 'Akses Diberikan' : log.type === 'access_denied' ? 'Akses Ditolak' : log.type === 'security_breach' ? 'Pelanggaran' : 'Sistem'}
                      </Badge>
                    </td>
                    <td>
                      <Badge className={`status-badge ${getStatusBadgeVariant(log.read)}`}>{getStatusText(log.read)}</Badge>
                    </td>
                    <td>
                      <small className="text-muted">{log.message}</small>
                      {log.rfid_uid && <div><small className="text-muted">RFID UID: {log.rfid_uid}{log.rfid_name ? ` (${log.rfid_name})` : ''}</small></div>}
                      {log.face_uid && <div><small className="text-muted">Face UID: {log.face_uid}{log.face_name ? ` (${log.face_name})` : ''}</small></div>}
                    </td>
                    <td>
                      <div className="access-log-card-actions">
                        <Button className="action-btn info" onClick={() => handleViewLog(log)} title="Lihat detail">
                          <FontAwesomeIcon icon={faEye} />
                        </Button>
                        <Button className="action-btn danger" onClick={() => handleDeleteLog(log.id)} title="Hapus log">
                          <FontAwesomeIcon icon={faTrash} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
  ) : (
        // Card View
        <div>
          {filteredLogs.map((log) => (
            <div key={log.id} className={`access-log-card ${!log.read ? "unread" : ""}`} onClick={() => handleViewLog(log)}>
              <div className="access-log-card-content">
                <div className="access-log-card-header">
                  <div className="access-log-card-title">
                    <FontAwesomeIcon icon={getAccessIcon(log.message || log.device || log.type)} className={`me-2 ${log.read ? "text-muted" : "text-primary"}`} />
                    {log.type === 'access_granted' ? 'Akses diberikan kepada:' : log.type === 'access_denied' ? 'Akses ditolak untuk:' : log.type === 'security_breach' ? 'Pelanggaran terdeteksi:' : 'Notifikasi:'}
                    <strong> {log.target || extractAccessTarget(log.message)}</strong>
                    {!log.read && <FontAwesomeIcon icon={faEnvelope} className="text-primary ms-2" title="Belum diproses" />}
                  </div>
                  <div className="access-log-card-actions">
                    <Badge className={`status-badge ${getStatusBadgeVariant(log.read)}`}>{getStatusText(log.read)}</Badge>
                    <Button
                      className="action-btn danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteLog(log.id);
                      }}
                      title="Hapus log akses"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </Button>
                  </div>
                </div>
                <div className="access-log-card-message">{log.message}</div>
                <div className="access-log-card-meta">
                  <div>
                    <FontAwesomeIcon icon={faClock} className="me-1" />
                    {formatTimestamp(log.timestamp)}
                  </div>
                  <div>
                    <small className="text-muted">Sensor: {log.device || log.sensor_id || '-'}</small>
                  </div>
                  <Badge className="type-badge access_granted">Akses Diberikan</Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
  )}
  </div>

      {/* Modal Detail Log */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" className="access-log-modal">
        <Modal.Header closeButton>
          <Modal.Title>
            <FontAwesomeIcon icon={faHistory} className="me-2" />
            Detail Log Akses
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedLog && (
            <div>
              <Row className="mb-3">
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Target Akses:</div>
                    <div className="access-log-detail-value">{selectedLog.target || extractAccessTarget(selectedLog.message)}</div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Status:</div>
                    <div className="access-log-detail-value">
                      <Badge className={`status-badge ${getStatusBadgeVariant(selectedLog.read)}`}>{getStatusText(selectedLog.read)}</Badge>
                    </div>
                  </div>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Waktu:</div>
                    <div className="access-log-detail-value">{formatTimestamp(selectedLog.timestamp)}</div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Jenis:</div>
                    <div className="access-log-detail-value">
                      <Badge className="type-badge access_granted">Akses Diberikan</Badge>
                    </div>
                  </div>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">RFID:</div>
                    <div className="access-log-detail-value">{selectedLog.rfid_name ? `${selectedLog.rfid_name} (${selectedLog.rfid_uid || '-'})` : (selectedLog.rfid_uid || '-')}</div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Face:</div>
                    <div className="access-log-detail-value">{selectedLog.face_name ? `${selectedLog.face_name} (${selectedLog.face_uid || '-'})` : (selectedLog.face_uid || '-')}</div>
                  </div>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Method:</div>
                    <div className="access-log-detail-value">{selectedLog.method || (selectedLog.raw && selectedLog.raw.method) || '-'}</div>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="access-log-detail-row">
                    <div className="access-log-detail-label">Ambiguity:</div>
                    <div className="access-log-detail-value">{selectedLog.is_ambiguous ? 'Yes' : 'No'}</div>
                  </div>
                </Col>
              </Row>
              <div className="access-log-detail-row">
                <div className="access-log-detail-label">Pesan Lengkap:</div>
                <div className="access-log-detail-value">{selectedLog.message}</div>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Tutup
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AccessLog;
