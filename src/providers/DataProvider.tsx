import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, listenToAuth, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, query, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, serverTimestamp, getDoc, where, getDocs } from 'firebase/firestore';
import { Patient, Unit, Share } from '../types';
import { Login } from '../components/Login';
import { useNotification } from './NotificationProvider';
import { toast } from 'react-hot-toast';

import { User } from 'firebase/auth';

interface DataContextType {
  user: User | null;
  activeUserId: string | null;
  setActiveUserId: (id: string | null) => void;
  availableShares: Share[];
  units: Unit[];
  patients: Patient[];
  addPatient: (patient: Patient) => void;
  updatePatient: (patient: Patient) => void;
  deletePatient: (id: string) => void;
  addUnit: (unit: Unit) => void;
  updateUnit: (unit: Unit) => void;
  deleteUnit: (id: string) => void;
  hasPendingWrites: boolean;
}

const DataContext = createContext<DataContextType | null>(null);

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};

export const DataProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [availableShares, setAvailableShares] = useState<Share[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingWritesMap, setPendingWritesMap] = useState<Record<string, boolean>>({});
  
  const { notifyError } = useNotification();

  const setPendingWrite = (key: string, hasPending: boolean) => {
    setPendingWritesMap(prev => prev[key] === hasPending ? prev : { ...prev, [key]: hasPending });
  };
  
  const hasPendingWrites = Object.values(pendingWritesMap).some(Boolean);

  // Authentication Listener
  useEffect(() => {
    const unsub = listenToAuth(async (u) => {
      setUser(u);
      if (!u) {
        setActiveUserId(null);
        setAvailableShares([]);
        setPatients([]);
        setUnits([]);
        setLoading(false);
      } else {
        setActiveUserId(u.uid);
      }
    });
    return () => unsub();
  }, []);

  // Fetch available shares
  useEffect(() => {
    const userEmail = user?.email;
    if (!userEmail) return;
    
    // Listen to Shares where we are the recipient
    const sharesQ = query(collection(db, 'shares'), where('sharedWithEmail', '==', userEmail));
    const unsubShares = onSnapshot(sharesQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('shares', snap.metadata.hasPendingWrites);
      const dbShares = snap.docs.map(d => ({ id: d.id, ...d.data() } as Share));
      setAvailableShares(dbShares);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'shares'));

    return () => unsubShares();
  }, [user?.email]);

  // Data initialization based on activeUserId
  useEffect(() => {
    const userId = user?.uid;
    const userEmail = user?.email;
    if (!userId || !activeUserId) return;
    
    const isOwner = userId === activeUserId;

    if (isOwner) {
      // Ensure User config exists
      const userRef = doc(db, 'users', userId);
      getDoc(userRef).then((snap) => {
        if (!snap.exists()) {
          setDoc(userRef, { email: userEmail, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }).catch(err => {
              console.warn("Offline/Sync warning (users):", err);
          });
          const defaultUnitRef = doc(collection(db, 'users', userId, 'units'));
          setDoc(defaultUnitRef, { userId: userId, name: 'General', totalBeds: 20, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }).catch(err => {
              console.warn("Offline/Sync warning (units):", err);
          });

          // Create 5 different patient profiles for the new account
          const mockPatients = [
            {
              name: 'John Doe',
              age: 65,
              dob: '1959-05-12',
              mrn: 'MRN-1001',
              physician: 'Dr. Smith',
              diagnosis: 'Community Acquired Pneumonia',
              codeStatus: 'Full Code',
              oxygenationStatus: 'Room Air',
              status: 'Stable',
              bedNumber: '101A',
              history: 'HTN, HLD',
              allergies: 'NKA',
              consultants: 'Pulmonology',
              nurse: 'Sarah J.',
              tasks: [{ id: 't1', text: 'Check vitals every 4h', timestamp: new Date().toISOString(), completed: false }],
              notes: [{ id: 'n1', text: 'Patient resting comfortably on room air, coughing less today.', timestamp: new Date().toISOString() }],
              medications: [{ id: 'm1', name: 'Ceftriaxone' }, { id: 'm2', name: 'Albuterol PRN' }]
            },
            {
              name: 'Jane Smith',
              age: 72,
              dob: '1952-11-03',
              mrn: 'MRN-1002',
              physician: 'Dr. Adams',
              diagnosis: 'Acute Respiratory Failure',
              codeStatus: 'Full Code',
              oxygenationStatus: 'Intubated',
              status: 'Critical',
              bedNumber: '102B',
              history: 'COPD, CHF',
              consultants: 'Critical Care, Cardiology',
              nurse: 'Mike T.',
              tasks: [{ id: 't2', text: 'Titrate Propofol to RASS -2', timestamp: new Date().toISOString(), completed: false }, { id: 't3', text: 'ABG at 14:00', timestamp: new Date().toISOString(), completed: false }],
              notes: [{ id: 'n2', text: 'Patient remains sedated and paralyzed. Vent settings adjusted.', timestamp: new Date().toISOString() }],
              medications: [{ id: 'm3', name: 'Propofol' }, { id: 'm4', name: 'Fentanyl' }]
            },
            {
              name: 'Robert Brown',
              age: 58,
              dob: '1966-02-21',
              mrn: 'MRN-1003',
              physician: 'Dr. Lee',
              diagnosis: 'Sepsis',
              codeStatus: 'DNR',
              oxygenationStatus: 'Oxygenated',
              status: 'Unstable',
              bedNumber: '103A',
              history: 'Type 2 Diabetes',
              consultants: 'Infectious Disease',
              nurse: 'Emily R.',
              tasks: [{ id: 't4', text: 'Monitor temperature every 2 hours', timestamp: new Date().toISOString(), completed: false }],
              notes: [{ id: 'n3', text: 'Spiking fevers up to 39.2C. Blood cultures drawn. Broad spectrum antibiotics started.', timestamp: new Date().toISOString() }],
              medications: [{ id: 'm5', name: 'Vancomycin' }, { id: 'm6', name: 'Cefepime' }]
            },
            {
              name: 'Emily Davis',
              age: 85,
              dob: '1939-08-15',
              mrn: 'MRN-1004',
              physician: 'Dr. Wilson',
              diagnosis: 'Hip Fracture (Post-op)',
              codeStatus: 'DNI',
              oxygenationStatus: 'Room Air',
              status: 'Stable',
              bedNumber: '104A',
              history: 'Osteoporosis, Dementia (mild)',
              consultants: 'Orthopedics, PT/OT',
              nurse: 'Jessica M.',
              tasks: [{ id: 't5', text: 'Coordinate with Case Management for SNF placement', timestamp: new Date().toISOString(), completed: false }],
              notes: [{ id: 'n4', text: 'Working well with physical therapy. Awaiting placement.', timestamp: new Date().toISOString() }],
              medications: [{ id: 'm7', name: 'Acetaminophen' }, { id: 'm8', name: 'Oxycodone PRN' }]
            },
            {
              name: 'Michael Wilson',
              age: 61,
              dob: '1963-04-09',
              mrn: 'MRN-1005',
              physician: 'Dr. Martinez',
              diagnosis: 'Guillain-Barre Syndrome',
              codeStatus: 'DNI/DNR',
              oxygenationStatus: 'Tracheostomy',
              status: 'Critical',
              bedNumber: '105B',
              history: 'None prior',
              consultants: 'Neurology, Pulmonology',
              nurse: 'David L.',
              tasks: [{ id: 't6', text: 'Strict I&O monitoring', timestamp: new Date().toISOString(), completed: false }, { id: 't7', text: 'Trach care per protocol', timestamp: new Date().toISOString(), completed: false }],
              notes: [{ id: 'n5', text: 'Chronically vent-dependent via trach. Acute decrease in urine output today.', timestamp: new Date().toISOString() }],
              medications: [{ id: 'm9', name: 'IVIG' }, { id: 'm10', name: 'Heparin SQ' }]
            }
          ];

          mockPatients.forEach((p) => {
            const ptRef = collection(db, 'users', userId, 'patients');
            const ptDocRef = doc(ptRef);
            const { notes, ...patientData } = p;
            
            setDoc(ptDocRef, {
              ...patientData,
              userId: userId,
              unitId: defaultUnitRef.id,
              admissionDate: new Date().toISOString().split('T')[0],
              isDischarged: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            }).catch(err => {
              console.warn("Failed to create mock patient:", err);
            });

            if (notes) {
              notes.forEach(note => {
                const noteRef = doc(collection(db, 'users', userId, 'patients', ptDocRef.id, 'notes'));
                setDoc(noteRef, {
                  text: note.text,
                  timestamp: note.timestamp || new Date().toISOString()
                }).catch(err => {
                  console.warn("Failed to create mock note:", err);
                });
              });
            }
          });
        }
      }).catch(err => console.warn("Failed to check user config, might be offline:", err));
    }

    // Listen to Units
    const unitsQ = query(collection(db, 'users', activeUserId, 'units'), where('userId', '==', activeUserId));
    const unsubUnits = onSnapshot(unitsQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('units', snap.metadata.hasPendingWrites);
      const dbUnits = snap.docs.map(d => {
        const data = d.data();
        let tasks = typeof data.tasks === 'string' ? (()=>{try{return JSON.parse(data.tasks)}catch(e){return []}})() : (data.tasks || []);
        return { id: d.id, ...data, tasks } as Unit;
      });
      setUnits(dbUnits);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'units'));

    // Listen to Patients
    const patientsQ = query(collection(db, 'users', activeUserId, 'patients'), where('userId', '==', activeUserId));
    const unsubPatients = onSnapshot(patientsQ, { includeMetadataChanges: true }, (snap) => {
      setPendingWrite('patients', snap.metadata.hasPendingWrites);
      const dbPatients = snap.docs.map(d => {
        const data = d.data();
        let tasks = typeof data.tasks === 'string' ? (()=>{try{return JSON.parse(data.tasks)}catch(e){return []}})() : (data.tasks || []);
        let notes = typeof data.notes === 'string' ? (()=>{try{return JSON.parse(data.notes)}catch(e){return []}})() : (data.notes || []);
        let medications = typeof data.medications === 'string' ? (()=>{try{return JSON.parse(data.medications)}catch(e){return []}})() : (data.medications || []);
        
        return {
          ...data,
          id: d.id,
          tasks,
          notes,
          medications
        } as Patient;
      });
      setPatients(dbPatients);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'patients'));
    
    return () => {
      unsubUnits();
      unsubPatients();
    }
  }, [user?.uid, user?.email, activeUserId]);

  const addPatient = (patient: Patient) => {
    if (!user || !activeUserId) return;
    
    if (patient.bedNumber && patient.bedNumber.trim() !== '') {
      const isOccupied = patients.some(p => p.bedNumber === patient.bedNumber && !p.isDischarged);
      if (isOccupied) {
        toast.error(`Bed ${patient.bedNumber} is already occupied.`);
        return;
      }
    }

    const ref = collection(db, 'users', activeUserId, 'patients');
    const docRef = doc(ref);
    
    setDoc(docRef, {
      userId: activeUserId,
      unitId: patient.unitId || '',
      name: patient.name,
      dob: patient.dob,
      age: patient.age,
      mrn: patient.mrn,
      admissionDate: patient.admissionDate || new Date().toISOString().split('T')[0],
      isDischarged: patient.isDischarged || false,
      diagnosis: patient.diagnosis || '',
      physician: patient.physician || '',
      codeStatus: patient.codeStatus || 'Full Code',
      oxygenationStatus: patient.oxygenationStatus || 'Room Air',
      status: patient.status || 'Stable',
      bedNumber: patient.bedNumber || '',
      history: patient.history || '',
      allergies: patient.allergies || '',
      cardNote: patient.cardNote || '',
      consultants: patient.consultants || '',
      nurse: patient.nurse || '',
      tasks: patient.tasks || [],
      medications: patient.medications || [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }).catch(err => {
      notifyError("Failed to save patient. Please check permissions or data.", err);
      handleFirestoreError(err, OperationType.CREATE, `users/${activeUserId}/patients/${docRef.id}`);
    });
      
    // Migrate initial notes to subcollection
    if (patient.notes && patient.notes.length > 0) {
      patient.notes.forEach(note => {
        const noteRef = doc(collection(db, 'users', activeUserId, 'patients', docRef.id, 'notes'));
        setDoc(noteRef, {
          text: note.text,
          timestamp: note.timestamp || new Date().toISOString()
        }).catch(err => {
          notifyError("Failed to save patient note.", err);
          handleFirestoreError(err, OperationType.CREATE, `users/${activeUserId}/patients/${docRef.id}/notes/${noteRef.id}`);
        });
      });
    }
  };

  const updatePatient = (patient: Patient) => {
     if (!user || !activeUserId) return;
     
     if (patient.bedNumber && patient.bedNumber.trim() !== '') {
       const isOccupied = patients.some(p => p.id !== patient.id && p.bedNumber === patient.bedNumber && !p.isDischarged);
       if (isOccupied) {
         toast.error(`Bed ${patient.bedNumber} is already occupied.`);
         return;
       }
     }

     const ref = doc(db, 'users', activeUserId, 'patients', patient.id);
     updateDoc(ref, {
       unitId: patient.unitId || '',
       name: patient.name,
       dob: patient.dob,
       age: patient.age,
       mrn: patient.mrn,
       admissionDate: patient.admissionDate || new Date().toISOString().split('T')[0],
       isDischarged: patient.isDischarged || false,
       diagnosis: patient.diagnosis || '',
       physician: patient.physician || '',
       codeStatus: patient.codeStatus || 'Full Code',
       oxygenationStatus: patient.oxygenationStatus || 'Room Air',
       status: patient.status || 'Stable',
       bedNumber: patient.bedNumber || '',
       history: patient.history || '',
       allergies: patient.allergies || '',
       cardNote: patient.cardNote || '',
       consultants: patient.consultants || '',
       nurse: patient.nurse || '',
       tasks: patient.tasks || [],
       medications: patient.medications || [],
       updatedAt: serverTimestamp()
     }).catch(err => {
         notifyError("Failed to update patient.", err);
         handleFirestoreError(err, OperationType.UPDATE, `users/${activeUserId}/patients/${patient.id}`);
     });
  };

  const deletePatient = async (id: string) => {
     if (!user || !activeUserId) return;
     try {
       // Delete notes subcollection first
       const notesRef = collection(db, 'users', activeUserId, 'patients', id, 'notes');
       const notesSnap = await getDocs(notesRef);
       const deletePromises = notesSnap.docs.map(change => deleteDoc(change.ref));
       await Promise.all(deletePromises);
       
       // Delete patient document
       await deleteDoc(doc(db, 'users', activeUserId, 'patients', id));
     } catch(err) {
       notifyError("Failed to delete patient.", err);
       handleFirestoreError(err, OperationType.DELETE, `users/${activeUserId}/patients/${id}`);
     }
  };

  const addUnit = (unit: Unit) => {
    if (!user || !activeUserId) return;
    const ref = collection(db, 'users', activeUserId, 'units');
    setDoc(doc(ref, unit.id), {
      userId: activeUserId,
      name: unit.name,
      totalBeds: unit.totalBeds,
      tasks: unit.tasks || [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }).catch(err => {
      notifyError("Failed to save unit.", err);
      handleFirestoreError(err, OperationType.CREATE, `users/${activeUserId}/units/${unit.id}`);
    });
  };

  const updateUnit = (unit: Unit) => {
    if (!user || !activeUserId) return;
    updateDoc(doc(db, 'users', activeUserId, 'units', unit.id), {
      name: unit.name,
      totalBeds: unit.totalBeds,
      tasks: unit.tasks || [],
      updatedAt: serverTimestamp()
    }).catch(err => {
      notifyError("Failed to update unit.", err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${activeUserId}/units/${unit.id}`);
    });
  };

  const deleteUnit = async (id: string) => {
    if (!user || !activeUserId) return;
    try {
      // First, get all patients in this unit to delete them fully (along with their notes)
      const patientsToDelete = patients.filter(p => p.unitId === id);
      const deletePromises = patientsToDelete.map(p => deletePatient(p.id));
      await Promise.all(deletePromises);
      
      // Finally, delete the unit itself
      await deleteDoc(doc(db, 'users', activeUserId, 'units', id));
    } catch(err) {
      notifyError("Failed to delete unit.", err);
      handleFirestoreError(err, OperationType.DELETE, `users/${activeUserId}/units/${id}`);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Login />;

  return (
    <DataContext.Provider value={{ user, activeUserId, setActiveUserId, availableShares, units, patients, addPatient, updatePatient, deletePatient, addUnit, updateUnit, deleteUnit, hasPendingWrites }}>
      {children}
    </DataContext.Provider>
  );
};

