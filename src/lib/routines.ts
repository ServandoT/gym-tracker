import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, Timestamp, orderBy } from "firebase/firestore";
import { db } from "./firebase";


export interface RoutineExercise {
  exerciseId: string;
}

export async function createRoutine(
  userId: string,
  name: string,
  exercises: RoutineExercise[]
) {
  const routinesRef = collection(db, "routines");
  const docRef = await addDoc(routinesRef, {
    userId,
    name,
    exercises,
  });
  return docRef.id;
}


export async function getUserRoutines(userId: string): Promise<Routine[]> {
  const routinesRef = collection(db, "routines");
  const q = query(routinesRef, where("userId", "==", userId));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      name: data.name,
      userId: data.userId,
      exercises: data.exercises || [],
    };
  });
}

export type Routine = {
  id: string;
  name: string;
  userId: string;
  exercises: RoutineExercise[];
};

export async function getRoutineById(id: string): Promise<Routine | null> {
  const docRef = doc(db, "routines", id);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: data.name,
    userId: data.userId,
    exercises: data.exercises || [],
  };
}

export async function updateRoutine(
  id: string,
  userId: string,
  name: string,
  exercises: RoutineExercise[]
) {
  const docRef = doc(db, "routines", id);

  await updateDoc(docRef, {
    name,
    userId,
    exercises,
  });
}

export async function addExerciseLog(
  routineId: string,
  exerciseId: string, // ahora se guarda el ID real del ejercicio
  weight: number,
  reps: number
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // comienzo del día (00:00)

  const logsRef = collection(db, "routines", routineId, "logs");

  // Buscar si ya existe un log de este ejercicio en esta rutina para HOY
  const q = query(
    logsRef,
    where("exerciseId", "==", exerciseId), // match por ID, no nombre
    where("date", ">=", Timestamp.fromDate(today))
  );

  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    // Si ya existe → actualizar el primero encontrado
    const logDoc = snapshot.docs[0];
    const logRef = doc(db, "routines", routineId, "logs", logDoc.id);
    await updateDoc(logRef, {
      weight,
      reps,
      date: Timestamp.now(), // actualizar timestamp
    });
  } else {
    // Si no existe → crear nuevo
    await addDoc(logsRef, {
      exerciseId, // guardamos ID real
      weight,
      reps,
      date: Timestamp.now(),
    });
  }
}

export type ExerciseLog = {
  id: string;
  exerciseId: string;
  weight: number;
  reps: number;
  date: Date;
};

export async function getExerciseLogs(
  routineId: string,
  exerciseId: string // ID del ejercicio
): Promise<ExerciseLog[]> {
  const logsRef = collection(db, "routines", routineId, "logs");

  const q = query(
    logsRef,
    where("exerciseId", "==", exerciseId), // filtramos por ID real
    orderBy("date", "desc") // del más reciente al más antiguo
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      exerciseId: data.exerciseId,
      weight: data.weight,
      reps: data.reps,
      date: data.date instanceof Timestamp ? data.date.toDate() : new Date(),
    };
  });
}