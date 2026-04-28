import { Patient } from './types';

export const mockPatients: Patient[] = [
  // 5 ICU Patients
  {
    id: 'icu-1',
    unitId: 'icu',
    name: 'Emily Chen',
    mrn: 'MRN-84729',
    admissionDate: '2026-04-20',
    dob: '1982-07-14',
    age: 43,
    physician: 'Dr. R. Sterling',
    diagnosis: 'Severe Sepsis secondary to Pneumonia',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Intubated',
    status: 'Critical',
    bedNumber: 'ICU-01',
    history: 'Type 2 Diabetes, Hypertension',
    consultants: 'Infectious Disease',
    nurse: 'J. Adams',
    medications: [
      { id: 'm1', name: 'Norepinephrine 0.1 mcg/kg/min' },
      { id: 'm2', name: 'Meropenem 1g IV q8h' },
      { id: 'm3', name: 'Propofol 20 mcg/kg/min' }
    ],
    notes: [
      { id: 'n1', text: 'Patient remains hemodynamically unstable. Titrating pressors.', timestamp: new Date(Date.now() - 3600000).toISOString() },
      { id: 'n2', text: 'Sputum culture pending.', timestamp: new Date(Date.now() - 7200000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Titrate pressors to MAP > 65', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Check ABG', timestamp: new Date().toISOString(), completed: false }
    ],
  },
  {
    id: 'icu-2',
    unitId: 'icu',
    name: 'Michael Torres',
    mrn: 'MRN-39281',
    admissionDate: '2026-04-25',
    dob: '1955-11-03',
    age: 70,
    physician: 'Dr. L. Vance',
    diagnosis: 'Acute Respiratory Distress Syndrome',
    codeStatus: 'DNI/DNR',
    oxygenationStatus: 'Tracheostomy',
    status: 'Unstable',
    bedNumber: 'ICU-02',
    history: 'COPD, Ischemic Heart Disease',
    consultants: 'Pulmonology',
    nurse: 'S. Jenkins',
    medications: [
      { id: 'm1', name: 'Methylprednisolone 40mg IV q12h' },
      { id: 'm2', name: 'Albuterol nebulizer 2.5mg q4h' }
    ],
    notes: [
      { id: 'n1', text: 'Weaning trials unsuccessful today. Patient fatigued.', timestamp: new Date(Date.now() - 14400000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'SBT in morning', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Update family on prognosis', timestamp: new Date().toISOString(), completed: true }
    ],
  },
  {
    id: 'icu-3',
    unitId: 'icu',
    name: 'Sarah Connor',
    mrn: 'MRN-11029',
    admissionDate: '2026-04-26',
    dob: '1985-08-29',
    age: 40,
    physician: 'Dr. S. Silberman',
    diagnosis: 'Post-operative Observation (Craniotomy)',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Oxygenated',
    status: 'Stable',
    bedNumber: 'ICU-03',
    history: 'Meningioma',
    consultants: 'Neurosurgery',
    nurse: 'A. Miller',
    medications: [
      { id: 'm1', name: 'Dexamethasone 4mg IV q6h' },
      { id: 'm2', name: 'Levetiracetam 500mg IV q12h' },
      { id: 'm3', name: 'Acetaminophen 1g IV q6h PRN' }
    ],
    notes: [
      { id: 'n1', text: 'Neuro checks stable, GCS 15.', timestamp: new Date(Date.now() - 3600000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Neuro checks q1h', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Remove Foley catheter', timestamp: new Date().toISOString(), completed: false },
      { id: 't3', text: 'Physical therapy eval', timestamp: new Date().toISOString(), completed: true }
    ],
  },
  {
    id: 'icu-4',
    unitId: 'icu',
    name: 'David Bowman',
    mrn: 'MRN-00192',
    admissionDate: '2026-04-24',
    dob: '1990-11-20',
    age: 35,
    physician: 'Dr. H. Chandra',
    diagnosis: 'Polytrauma / MVA',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Intubated',
    status: 'Critical',
    bedNumber: 'ICU-04',
    history: 'None',
    consultants: 'Orthopedics, General Surgery',
    nurse: 'B. Lewis',
    medications: [
      { id: 'm1', name: 'Fentanyl 50 mcg/hr' },
      { id: 'm2', name: 'Midazolam 2 mg/hr' },
      { id: 'm3', name: 'Cefazolin 2g IV q8h' }
    ],
    notes: [
      { id: 'n1', text: 'Status post ex-lap and ex-fix of B/L femurs. Hemoglobin dropped to 7.2.', timestamp: new Date(Date.now() - 10800000).toISOString() },
      { id: 'n2', text: 'Transfused 1 unit PRBCs.', timestamp: new Date(Date.now() - 5400000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Draw repeat CBC at 16:00', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Check pulses in lower extremities q2h', timestamp: new Date().toISOString(), completed: false }
    ],
  },
  {
    id: 'icu-5',
    unitId: 'icu',
    name: 'Eleanor Rigby',
    mrn: 'MRN-48291',
    admissionDate: '2026-04-27',
    dob: '1945-12-04',
    age: 80,
    physician: 'Dr. J. McKenzie',
    diagnosis: 'Diabetic Ketoacidosis',
    codeStatus: 'DNI',
    oxygenationStatus: 'Room Air',
    status: 'Stable',
    bedNumber: 'ICU-05',
    history: 'Type 1 Diabetes, Chronic Kidney Disease',
    consultants: 'Endocrinology',
    nurse: 'K. Davis',
    medications: [
      { id: 'm1', name: 'Insulin regular infusion per protocol' },
      { id: 'm2', name: 'Normal Saline 150 cc/hr' }
    ],
    notes: [
      { id: 'n1', text: 'Anion gap closing, currently 14. BG 180.', timestamp: new Date(Date.now() - 1800000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Accuchecks q1h', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'BMP at 18:00', timestamp: new Date().toISOString(), completed: false }
    ],
  },
  
  // 5 CCU Patients
  {
    id: 'ccu-1',
    unitId: 'ccu',
    name: 'Robert Ford',
    mrn: 'MRN-55932',
    admissionDate: '2026-04-26',
    dob: '1962-02-18',
    age: 64,
    physician: 'Dr. A. Lowe',
    diagnosis: 'NSTEMI',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Room Air',
    status: 'Stable',
    bedNumber: 'CCU-01',
    history: 'Hyperlipidemia, former smoker',
    consultants: 'Cardiology',
    nurse: 'M. Chen',
    medications: [
      { id: 'm1', name: 'Aspirin 81mg' },
      { id: 'm2', name: 'Atorvastatin 80mg' },
      { id: 'm3', name: 'Heparin drip per protocol' }
    ],
    notes: [
      { id: 'n1', text: 'Pain free since arrival. Pending cardiac cath tomorrow.', timestamp: new Date(Date.now() - 4000000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'NPO past midnight', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Trend Troponins q6h', timestamp: new Date().toISOString(), completed: false }
    ],
  },
  {
    id: 'ccu-2',
    unitId: 'ccu',
    name: 'Martha Wayne',
    mrn: 'MRN-22104',
    admissionDate: '2026-04-20',
    dob: '1950-05-12',
    age: 75,
    physician: 'Dr. F. Castillo',
    diagnosis: 'Cardiogenic Shock',
    codeStatus: 'DNI',
    oxygenationStatus: 'Oxygenated',
    status: 'Critical',
    bedNumber: 'CCU-02',
    history: 'Severe Aortic Stenosis, HFrEF',
    consultants: 'Cardiothoracic Surgery',
    nurse: 'T. Wright',
    medications: [
      { id: 'm1', name: 'Dobutamine 5 mcg/kg/min' },
      { id: 'm2', name: 'Milrinone 0.25 mcg/kg/min' },
      { id: 'm3', name: 'Furosemide 40mg IV BID' }
    ],
    notes: [
      { id: 'n1', text: 'CI improved to 2.2 after starting Dobutamine. UOP 40cc/hr.', timestamp: new Date(Date.now() - 3600000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Strict I/Os', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Echocardiogram follow up mapping', timestamp: new Date().toISOString(), completed: true }
    ],
  },
  {
    id: 'ccu-3',
    unitId: 'ccu',
    name: 'Tyrell Wellick',
    mrn: 'MRN-33492',
    admissionDate: '2026-04-27',
    dob: '1988-04-12',
    age: 38,
    physician: 'Dr. E. Anderson',
    diagnosis: 'Acute Ventricular Tachycardia',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Room Air',
    status: 'Unstable',
    bedNumber: 'CCU-03',
    history: 'Family history of sudden cardiac death',
    consultants: 'Electrophysiology',
    nurse: 'P. Gomez',
    medications: [
      { id: 'm1', name: 'Amiodarone 1mg/min IV' },
      { id: 'm2', name: 'Metoprolol Tartrate 25mg PO BID' }
    ],
    notes: [
      { id: 'n1', text: 'Multiple runs of NSVT overnight. Amiodarone drip started.', timestamp: new Date(Date.now() - 10800000).toISOString() },
      { id: 'n2', text: 'EP scheduled for ablation.', timestamp: new Date(Date.now() - 2400000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Continuous telemetry monitoring', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Replace K and Mg to >4.0 and >2.0', timestamp: new Date().toISOString(), completed: false }
    ],
  },
  {
    id: 'ccu-4',
    unitId: 'ccu',
    name: 'Bruce Banner',
    mrn: 'MRN-88123',
    admissionDate: '2026-04-23',
    dob: '1970-12-01',
    age: 55,
    physician: 'Dr. M. Cho',
    diagnosis: 'Heart Failure Exacerbation',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Room Air',
    status: 'Stable',
    bedNumber: 'CCU-04',
    history: 'Dilated Cardiomyopathy, Alcohol abuse',
    consultants: 'Heart Failure Team',
    nurse: 'R. Simmons',
    medications: [
      { id: 'm1', name: 'Bumetanide 2mg IV q12h' },
      { id: 'm2', name: 'Lisinopril 10mg PO Daily' },
      { id: 'm3', name: 'Carvedilol 6.25mg PO BID' }
    ],
    notes: [
      { id: 'n1', text: 'Patient net negative 1.5L since yesterday. Breathing improved.', timestamp: new Date(Date.now() - 86400000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Daily weights', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'Fluid restriction 1.5L', timestamp: new Date().toISOString(), completed: false },
      { id: 't3', text: 'Sodium restriction diet', timestamp: new Date().toISOString(), completed: true }
    ],
  },
  {
    id: 'ccu-5',
    unitId: 'ccu',
    name: 'Diana Prince',
    mrn: 'MRN-90998',
    admissionDate: '2026-04-21',
    dob: '1980-03-22',
    age: 46,
    physician: 'Dr. C. Kent',
    diagnosis: 'Infective Endocarditis',
    codeStatus: 'Full Code',
    oxygenationStatus: 'Room Air',
    status: 'Stable',
    bedNumber: 'CCU-05',
    history: 'IVDU, Mitral Valve Prolapse',
    consultants: 'Infectious Disease, Cardiothoracic Surgery',
    nurse: 'L. Lane',
    medications: [
      { id: 'm1', name: 'Vancomycin 1.5g IV q12h' },
      { id: 'm2', name: 'Ceftriaxone 2g IV q24h' }
    ],
    notes: [
      { id: 'n1', text: 'Blood cultures grew MRSA. Vanc trough 16.5.', timestamp: new Date(Date.now() - 172800000).toISOString() },
      { id: 'n2', text: 'Awaiting TEE to assess vegetation size.', timestamp: new Date(Date.now() - 43200000).toISOString() }
    ],
    tasks: [
      { id: 't1', text: 'Check Vanc trough before next dose', timestamp: new Date().toISOString(), completed: false },
      { id: 't2', text: 'NPO for TEE at 13:00', timestamp: new Date().toISOString(), completed: false }
    ],
  }
];
