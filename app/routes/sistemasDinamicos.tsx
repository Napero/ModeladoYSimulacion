// Gráfico SVG simple de error vs iteración
function ErrorChart({ historial }: { historial: any[] }) {
    const width = 400;
    const height = 200;
    const padding = 40;
    const xs = historial.map((h) => h.iter);
    const ys = historial.map((h) => Math.abs(h.error));
    const maxY = Math.max(...ys);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const minX = Math.min(...xs);
    // Escalado
    const getX = (x: number) => padding + ((x - minX) / (maxX - minX || 1)) * (width - 2 * padding);
    const getY = (y: number) => height - padding - ((y - minY) / (maxY - minY || 1)) * (height - 2 * padding);
    // Puntos
    const points = xs.map((x, i) => `${getX(x)},${getY(ys[i])}`).join(" ");
    return (
        <svg width={width} height={height} className="bg-white border rounded">
            {/* Ejes */}
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#888" />
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#888" />
            {/* Línea de datos */}
            <polyline fill="none" stroke="#2563eb" strokeWidth={2} points={points} />
            {/* Puntos */}
            {xs.map((x, i) => (
                <circle key={i} cx={getX(x)} cy={getY(ys[i])} r={3} fill="#2563eb" />
            ))}
            {/* Etiquetas */}
            <text x={width / 2} y={height - 5} textAnchor="middle" fontSize="12">Iteración</text>
            <text x={10} y={height / 2} textAnchor="middle" fontSize="12" transform={`rotate(-90 10,${height / 2})`}>Error</text>
        </svg>
    );
}

import { useState } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();
    const func = formData.get("func")?.toString() ?? "-y + sin(t)";
    const t0 = formData.get("t0")?.toString();
    const y0 = formData.get("y0")?.toString();

    const args = [
        "app/modelos/SistemasDinamicos.py",
        func
    ];
    if (t0 && y0) {
        args.push(t0, y0);
    }

    return await new Promise((resolve) => {
        const py = spawn("py", args);
        let data = "";
        let error = "";
        py.stdout.on("data", (chunk: Buffer) => {
            data += chunk.toString();
        });
        py.stderr.on("data", (chunk: Buffer) => {
            error += chunk.toString();
        });
        py.on("close", () => {
            if (error) {
                resolve({ error });
            } else {
                try {
                    const result = JSON.parse(data);
                    resolve(result);
                } catch (e) {
                    resolve({ error: "Error parseando JSON", detalle: data });
                }
            }
        });
    });
}



// Tipado para el resultado del script de EDO simbólica
type ResultadoEDO = {
    ecuacion: string;
    solucion_general: string;
    solucion_particular: string | null;
    error?: string;
};



export default function Component() {
    const [form, setForm] = useState({
        func: "-y + sin(t)",
        t0: "",
        y0: ""
    });
    const [loading, setLoading] = useState(false);
    const submit = useSubmit();
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const data = useActionData();
    const result = data as ResultadoEDO | undefined;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const fd = new FormData();
        fd.append("func", form.func);
        if (form.t0 && form.y0) {
            fd.append("t0", form.t0);
            fd.append("y0", form.y0);
        }
        submit(fd, { method: "post" });
    };

    return (
        <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">EDO 1D Simbólica</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Ecuación diferencial y'(t) = f(t, y):</label>
                    <input name="func" required className="w-full border rounded px-3 py-2" placeholder="Ej: -y + sin(t)" value={form.func} onChange={handleChange} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">t₀ (opcional):</label>
                        <input name="t0" type="number" step="any" className="w-full border rounded px-3 py-2" value={form.t0} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">y₀ (opcional):</label>
                        <input name="y0" type="number" step="any" className="w-full border rounded px-3 py-2" value={form.y0} onChange={handleChange} />
                    </div>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition" disabled={loading}>{loading ? "Calculando..." : "Calcular"}</button>
            </form>
            {result && (
                <div className="mt-6">
                    {result.error ? (
                        <div className="text-red-600 font-semibold">Error: {result.error}</div>
                    ) : (
                        <div>
                            <div className="mb-2 font-semibold">Ecuación: <span className="font-mono">{result.ecuacion}</span></div>
                            <div className="mb-2">Solución general: <span className="text-green-700">{result.solucion_general}</span></div>
                            {result.solucion_particular && (
                                <div className="mb-2">Solución particular: <span className="text-blue-700">{result.solucion_particular}</span></div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}