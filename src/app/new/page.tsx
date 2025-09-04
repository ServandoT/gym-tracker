"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getExercises, Exercise } from "@/lib/exercises";
import { createRoutine } from "@/lib/routines";
import { auth } from "@/lib/firebase";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2 } from "lucide-react";

// Modal estilado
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

export default function NewRoutinePage() {
    const router = useRouter();
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    const [name, setName] = useState("");
    const [open, setOpen] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [exerciseToRemove, setExerciseToRemove] = useState<string | null>(
        null
    );

    useEffect(() => {
        const fetchExercises = async () => {
            const data = await getExercises();
            setExercises(data);
        };
        fetchExercises();
    }, []);

    const toggleExercise = (id: string) => {
        if (!selected.includes(id)) {
            setSelected([...selected, id]);
        }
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
        if (!user) return;

        await createRoutine(
            user.uid,
            name || "Nueva rutina",
            selected.map((id) => ({ exerciseId: id }))
        );
        router.push("/routines");
    };

    return (
        <div className="flex h-screen bg-blue-200 text-black">
            {/* Contenido principal */}
            <motion.div
                className="flex flex-col border rounded p-4 overflow-y-auto"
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
                    <p className="text-gray-500">No has añadido ejercicios aún.</p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {selected.map((id) => {
                            const ex = exercises.find((e) => e.id === id);
                            return (
                                <li
                                    key={id}
                                    className="flex justify-between items-center p-2 border rounded bg-white"
                                >
                                    <span>{ex?.name}</span>
                                    <button
                                        onClick={() => confirmRemoveExercise(id)}
                                        className="text-red-500 hover:text-red-700"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <button
                    onClick={saveRoutine}
                    className="mt-4 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                    Guardar rutina
                </button>

                <button
                    onClick={() => setOpen(!open)}
                    className="mt-4 px-4 py-2 bg-blue-500 text-white rounded self-end hover:bg-blue-600"
                >
                    {open ? "Cerrar lista de ejercicios" : "Mostrar ejercicios disponibles"}
                </button>
            </motion.div>

            {/* Panel lateral */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "tween", duration: 0.3 }}
                        className="w-80 bg-blue-700 border-l p-4 overflow-y-auto relative"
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
                                        {alreadyAdded && <span className="ml-2 text-sm">(añadido)</span>}
                                    </li>
                                );
                            })}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modal de confirmación */}
            <ConfirmModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onConfirm={removeExercise}
                message="¿Seguro que quieres eliminar este ejercicio de la rutina?"
            />
        </div>
    );
}
