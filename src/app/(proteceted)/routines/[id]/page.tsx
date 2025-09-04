"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getRoutineById,
  updateRoutine,
  Routine,
  addExerciseLog,
  getExerciseLogs,
  ExerciseLog,
} from "@/lib/routines";
import { getExercises, Exercise } from "@/lib/exercises";
import { auth } from "@/lib/firebase";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2 } from "lucide-react";
import React, { use } from "react"; // <-- import use

/* ---------------- MODALES ---------------- */

// Modal confirmación
function ConfirmModal({
  open,
  onClose,
  onConfirm,
  message,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  message: string;
}) {
  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      >
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.8 }}
          className="bg-white rounded-lg p-6 w-80 shadow-xl flex flex-col items-center"
        >
          <p className="mb-4 text-center">{message}</p>
          <div className="flex gap-4">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Eliminar
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Modal registrar peso y reps
function LogModal({
  open,
  onClose,
  onSave,
  exerciseName,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (weight: number, reps: number) => void;
  exerciseName: string;
}) {
  const [weight, setWeight] = useState<number>(0);
  const [reps, setReps] = useState<number>(0);

  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      >
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.8 }}
          className="bg-white rounded-lg p-6 w-96 shadow-xl flex flex-col"
        >
          <h2 className="text-xl font-bold mb-4">Registrar {exerciseName}</h2>

          <label className="mb-2">
            Peso (kg):
            <input
              type="number"
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              className="w-full p-2 border rounded mt-1"
            />
          </label>

          <label className="mb-4">
            Repeticiones:
            <input
              type="number"
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full p-2 border rounded mt-1"
            />
          </label>

          <div className="flex justify-end gap-4">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                onSave(weight, reps);
                onClose();
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Guardar
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Modal historial
function HistoryModal({
  open,
  onClose,
  logs,
  exerciseName,
}: {
  open: boolean;
  onClose: () => void;
  logs: ExerciseLog[];
  exerciseName: string;
}) {
  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      >
        <motion.div
          initial={{ y: 50 }}
          animate={{ y: 0 }}
          exit={{ y: 50 }}
          className="bg-white rounded-lg p-6 w-96 shadow-xl"
        >
          <h2 className="text-xl font-bold mb-4 text-center">
            Historial de {exerciseName}
          </h2>
          {logs.length === 0 ? (
            <p className="text-gray-500 text-center">No hay registros aún.</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex justify-between items-center border-b py-2"
                >
                  <span>
                    {log.date.toLocaleDateString("es-ES", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </span>
                  <span>{log.weight} kg</span>
                  <span>{log.reps} reps</span>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={onClose}
            className="mt-4 w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Cerrar
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ---------------- PÁGINA ---------------- */

export default function RoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const paramsObj = use(params); // <-- desempaquetamos promise
  const routineId = paramsObj.id;

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [exerciseToRemove, setExerciseToRemove] = useState<string | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [exerciseToLog, setExerciseToLog] = useState<Exercise | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLogs, setHistoryLogs] = useState<ExerciseLog[]>([]);
  const [exerciseName, setExerciseName] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const data = await getExercises();
      setExercises(data);

      const routineData = await getRoutineById(routineId);
      if (routineData) {
        setRoutine(routineData);
        setName(routineData.name);
        setSelected(routineData.exercises.map((e) => e.exerciseId));
      }
    };
    fetchData();
  }, [routineId]);

  const toggleExercise = (id: string) => {
    if (!selected.includes(id)) setSelected([...selected, id]);
  };

  const confirmRemoveExercise = (id: string) => {
    setExerciseToRemove(id);
    setModalOpen(true);
  };

  const removeExercise = () => {
    if (exerciseToRemove) {
      setSelected(selected.filter((ex) => ex !== exerciseToRemove));
      setExerciseToRemove(null);
    }
  };

  const saveRoutine = async () => {
    const user = auth.currentUser;
    if (!user || !routine) return;

    await updateRoutine(
      routine.id,
      user.uid,
      name || "Rutina",
      selected.map((id) => ({ exerciseId: id }))
    );
    router.push("/routines");
  };

  const handleSaveLog = async (weight: number, reps: number) => {
    if (!routine || !exerciseToLog) return;
    await addExerciseLog(routine.id, exerciseToLog.id, weight, reps);
  };

  const openHistory = async (exerciseId: string, exName: string) => {
    if (!routine) return;
    const logs = await getExerciseLogs(routine.id, exerciseId);
    setHistoryLogs(logs);
    setExerciseName(exName);
    setHistoryOpen(true);
  };

  return (
    <div className="flex h-screen">
      <motion.div
        className="flex-1 flex flex-col border rounded p-4 overflow-y-auto"
        animate={{ flexBasis: open ? "calc(100% - 20rem)" : "100%" }}
        transition={{ type: "tween", duration: 0.4, ease: "easeInOut" }}
      >
        <h2 className="text-xl font-bold mb-2">Rutina</h2>
        <input
          type="text"
          placeholder="Nombre de la rutina"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mb-4 p-2 border rounded w-full"
        />

        {selected.length === 0 ? (
          <p className="text-gray-500">No hay ejercicios en esta rutina.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {selected.map((id) => {
              const ex = exercises.find((e) => e.id === id);
              return (
                <li
                  key={id}
                  className="flex justify-between items-center p-2 border rounded bg-white"
                >
                  <span
                    onClick={() => openHistory(id, ex?.name || "Ejercicio")}
                    className="cursor-pointer hover:underline"
                  >
                    {ex?.name}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        if (ex) {
                          setExerciseToLog(ex);
                          setLogModalOpen(true);
                        }
                      }}
                      className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Registrar
                    </button>

                    <button
                      onClick={() => ex && openHistory(ex.id, ex.name)}
                      className="px-3 py-1 bg-purple-500 text-white rounded hover:bg-purple-600"
                    >
                      Historial
                    </button>

                    <button
                      onClick={() => confirmRemoveExercise(id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <button
          onClick={saveRoutine}
          className="mt-4 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Guardar cambios
        </button>

        <button
          onClick={() => setOpen(!open)}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded self-end hover:bg-blue-600"
        >
          {open ? "Cerrar lista de ejercicios" : "Mostrar ejercicios disponibles"}
        </button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.4, ease: "easeInOut" }}
            className="w-80 bg-blue-50 border-l p-4 overflow-y-auto relative"
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-gray-700 hover:text-red-500 text-xl font-bold"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold mb-4">Ejercicios disponibles</h2>
            <ul className="flex flex-col gap-2">
              {exercises.map((ex) => {
                const alreadyAdded = selected.includes(ex.id);
                return (
                  <li
                    key={ex.id}
                    onClick={() => !alreadyAdded && toggleExercise(ex.id)}
                    className={`p-2 border rounded cursor-pointer ${alreadyAdded
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "hover:bg-gray-100"
                      }`}
                  >
                    {ex.name} - <span className="italic">{ex.muscle}</span>
                    {alreadyAdded && (
                      <span className="ml-2 text-sm">(añadido)</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modales */}
      <ConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={removeExercise}
        message="¿Seguro que quieres eliminar este ejercicio de la rutina?"
      />

      <LogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        onSave={handleSaveLog}
        exerciseName={exerciseToLog?.name || ""}
      />

      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        logs={historyLogs}
        exerciseName={exerciseName}
      />
    </div>
  );
}