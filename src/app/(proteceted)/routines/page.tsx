"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getUserRoutines, Routine } from "@/lib/routines";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export default function RoutinesPage() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const data = await getUserRoutines(user.uid);
        setRoutines(data);
      } else {
        setRoutines([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <p className="p-4">Cargando rutinas...</p>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Mis Rutinas</h1>

      <Link href="/routines/new">
        <button className="mb-4 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
          Crear nueva rutina
        </button>
      </Link>

      {routines.length === 0 ? (
        <p>No tienes rutinas aún.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {routines.map((r) => (
            <li key={r.id} className="p-2 border rounded hover:bg-gray-100">
              <Link href={`/routines/${r.id}`} className="w-full block">
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
