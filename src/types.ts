export type CodeStatus = 'Full Code' | 'DNI' | 'DNR' | 'DNI/DNR';
export type OxygenationStatus = 'Room Air' | 'Oxygenated' | 'Intubated' | 'Tracheostomy';
export type PatientStatus = 'Stable' | 'Unstable' | 'Critical' | 'Deceased';

export interface Note {
  id: string;
  text: string;
  timestamp: string;
}

export interface Task {
  id: string;
  text: string;
  timestamp: string;
  completed: boolean;
  alarmTime?: string;
}

export interface Medication {
  id: string;
  name: string;
}

export interface Share {
  id: string;
  ownerId: string;
  ownerEmail: string;
  sharedWithEmail: string;
  createdAt?: unknown;
}

export interface Unit {
  id: string;
  userId?: string;
  name: string;
  totalBeds?: number;
  tasks?: Task[];
}

export interface Patient {
  id: string;
  unitId?: string;
  name: string;
  mrn: string;
  admissionDate?: string;
  dob: string;
  age: number;
  physician: string;
  diagnosis: string;
  codeStatus: CodeStatus;
  oxygenationStatus: OxygenationStatus;
  status: PatientStatus;
  notes: Note[];
  tasks: Task[];
  medications?: Medication[];
  history?: string;
  allergies?: string;
  consultants?: string;
  cardNote?: string;
  nurse?: string;
  bedNumber?: string;
  isDischarged?: boolean;
  createdAt?: unknown;
}
