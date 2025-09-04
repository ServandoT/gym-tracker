// src/lib/exercises.ts
import { collection, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
}

export const getExercises = async (): Promise<Exercise[]> => {
  const colRef = collection(db, "exercises");
  const snapshot = await getDocs(colRef);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Exercise));
};