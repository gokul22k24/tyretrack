// Single source of truth for enum labels shared by filters, forms and badges.

export const VEHICLE_TYPES = [
  { value: 'sedan', label: 'Sedan' },
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'suv', label: 'SUV' },
  { value: 'truck', label: 'Truck' },
  { value: 'van', label: 'Van' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'other', label: 'Other' },
];

export const FUEL_TYPES = [
  { value: 'petrol', label: 'Petrol' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'electric', label: 'Electric' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'cng', label: 'CNG' },
  { value: 'lpg', label: 'LPG' },
  { value: 'other', label: 'Other' },
];

// Order matches the physical layout of a typical car.
export const POSITIONS = [
  { value: 'FL', label: 'Front Left (FL)', axle: 'Front' },
  { value: 'FR', label: 'Front Right (FR)', axle: 'Front' },
  { value: 'ML', label: 'Middle Left (ML)', axle: 'Middle' },
  { value: 'MR', label: 'Middle Right (MR)', axle: 'Middle' },
  { value: 'RL', label: 'Rear Left (RL)', axle: 'Rear' },
  { value: 'RR', label: 'Rear Right (RR)', axle: 'Rear' },
  { value: 'RL_OUTER', label: 'Rear Left Outer', axle: 'Rear dual' },
  { value: 'RR_OUTER', label: 'Rear Right Outer', axle: 'Rear dual' },
  { value: 'SPARE', label: 'Spare', axle: 'Spare' },
  { value: 'SPARE_2', label: 'Spare 2', axle: 'Spare' },
];

export const POSITION_LABELS = Object.fromEntries(POSITIONS.map((p) => [p.value, p.label]));

export const TYRE_CATEGORIES = [
  { value: 'all_season', label: 'All season' },
  { value: 'summer', label: 'Summer' },
  { value: 'winter', label: 'Winter' },
  { value: 'all_terrain', label: 'All terrain' },
  { value: 'highway', label: 'Highway / Touring' },
  { value: 'performance', label: 'Performance' },
  { value: 'spare_compact', label: 'Compact spare' },
  { value: 'other', label: 'Other' },
];

export const TYRE_STATUS = [
  { value: 'active', label: 'Active' },
  { value: 'retired', label: 'Retired' },
];

// tone keys are mapped to full class strings in components/ui.jsx (<Badge/>)
export const SERVICE_TYPES = [
  { value: 'rotation', label: 'Rotation', tone: 'sky' },
  { value: 'alignment', label: 'Alignment', tone: 'violet' },
  { value: 'balancing', label: 'Balancing', tone: 'indigo' },
  { value: 'puncture_repair', label: 'Puncture repair', tone: 'orange' },
  { value: 'replacement', label: 'Replacement', tone: 'rose' },
  { value: 'pressure_inspection', label: 'Pressure check', tone: 'cyan' },
  { value: 'tread_inspection', label: 'Tread inspection', tone: 'teal' },
  { value: 'servicing', label: 'Servicing', tone: 'emerald' },
  { value: 'other', label: 'Other', tone: 'slate' },
];

export const SERVICE_TYPE_MAP = Object.fromEntries(SERVICE_TYPES.map((t) => [t.value, t]));

export const SEVERITY_META = {
  critical: { label: 'Critical', tone: 'rose' },
  high: { label: 'High', tone: 'orange' },
  warning: { label: 'Warning', tone: 'amber' },
  info: { label: 'Info', tone: 'sky' },
};

export const LEGAL_TREAD_MM = 1.6;
