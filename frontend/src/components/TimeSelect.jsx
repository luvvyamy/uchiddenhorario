const HOURS = Array.from({ length: 12 }, (_, idx) => String(idx + 1).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export function TimeSelect({ labelPrefix, value, onChange }) {
  const update = (patch) => {
    const next = { ...value, ...patch };
    onChange(next.hour || next.min || next.ampm ? next : undefined);
  };

  return (
    <span className="time-select">
      <select
        aria-label={`${labelPrefix}: hora`}
        value={value.hour}
        onChange={(event) => update({ hour: event.target.value })}
      >
        <option value="" />
        {HOURS.map((hour) => (
          <option key={hour} value={hour}>
            {hour}
          </option>
        ))}
      </select>
      :
      <select
        aria-label={`${labelPrefix}: minutos`}
        value={value.min}
        onChange={(event) => update({ min: event.target.value })}
      >
        <option value="" />
        {MINUTES.map((minute) => (
          <option key={minute} value={minute}>
            {minute}
          </option>
        ))}
      </select>
      <select
        aria-label={`${labelPrefix}: AM o PM`}
        value={value.ampm}
        onChange={(event) => update({ ampm: event.target.value })}
      >
        <option value="" />
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </span>
  );
}
