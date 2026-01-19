import React, { useState, useEffect } from 'react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import './AccessCalendar.css';

// Props:
// - selected: ISO date string YYYY-MM-DD or null
// - onSelect(dateISO)
// - disableFuture: boolean
// - todayIndicator: boolean (show small dot on today)

const AccessCalendar = ({ selected, onSelect, disableFuture = true, todayIndicator = true }) => {
  const [selectedDate, setSelectedDate] = useState(selected ? new Date(selected) : new Date());
  const today = new Date();

  useEffect(() => {
    if (selected) setSelectedDate(new Date(selected));
  }, [selected]);

  const handleSelect = (date) => {
    if (!date) return;
    // if future disabled, ignore selecting future dates
    if (disableFuture && date.setHours(0,0,0,0) > today.setHours(0,0,0,0)) return;
    setSelectedDate(date);
    if (onSelect) {
      onSelect(date.toISOString().slice(0,10));
    }
  };

  // Disable days after today if requested
  const disabled = disableFuture ? { after: today } : undefined;

  // modifiers for styling
  const modifiers = {
    selected: selectedDate,
    today: today,
  };

  return (
    <div className="access-calendar-wrapper">
      <DayPicker
        mode="single"
        selected={selectedDate}
        onSelect={handleSelect}
        disabled={disabled}
        modifiers={modifiers}
      />
      {todayIndicator && <div className="today-indicator-note">Hari ini</div>}
    </div>
  );
};

export default AccessCalendar;
