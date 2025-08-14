// Firestore utility functions and types for batches/classes and subjects
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from './config';

export interface Batch {
  id: string;
  name: string;
  description?: string;
  createdAt: Timestamp;
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  createdAt: Timestamp;
}

// Fetch all batches
export async function fetchBatches(): Promise<Batch[]> {
  const snapshot = await getDocs(collection(db, 'batches'));
  return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as Batch[];
}

// Fetch all subjects
export async function fetchSubjects(): Promise<Subject[]> {
  const snapshot = await getDocs(collection(db, 'subjects'));
  return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() })) as Subject[];
}

// Add a new batch
export async function addBatch(name: string, description = '') {
  return addDoc(collection(db, 'batches'), {
    name,
    description,
    createdAt: new Date(),
  });
}

// Add a new subject
export async function addSubject(name: string, description = '') {
  return addDoc(collection(db, 'subjects'), {
    name,
    description,
    createdAt: new Date(),
  });
}

// Update batch
export async function updateBatch(id: string, data: Partial<Batch>) {
  return updateDoc(doc(db, 'batches', id), data);
}

// Update subject
export async function updateSubject(id: string, data: Partial<Subject>) {
  return updateDoc(doc(db, 'subjects', id), data);
}

// Delete batch
export async function deleteBatch(id: string) {
  return deleteDoc(doc(db, 'batches', id));
}

// Delete subject
export async function deleteSubject(id: string) {
  return deleteDoc(doc(db, 'subjects', id));
} 