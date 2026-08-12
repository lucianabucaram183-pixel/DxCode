import React from 'react';

interface DateRangePickerProps {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({ start, end, onChange }) => {
  return (
    <div className="flex items-center gap-2 w-full">
      <input
        type="date"
        value={start}
        onChange={(e) => onChange(e.target.value, end)}
        className="border border-gray-300 rounded px-2 py-1 text-sm outline-none flex-1 focus:border-blue-500"
      />
      <span className="text-gray-400">至</span>
      <input
        type="date"
        value={end}
        onChange={(e) => onChange(start, e.target.value)}
        className="border border-gray-300 rounded px-2 py-1 text-sm outline-none flex-1 focus:border-blue-500"
      />
    </div>
  );
};
