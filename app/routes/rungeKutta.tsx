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

import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";


export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();
    const func = formData.get("func")?.toString() ?? "";
    const t0 = formData.get("t0")?.toString() ?? "";
    const y0 = formData.get("y0")?.toString() ?? "";
    const t_end = formData.get("t_end")?.toString() ?? "";
    const h = formData.get("h")?.toString() ?? "";

    const args = ["app/modelos/metodoRugeKutta.py", func, t0, y0, t_end, h];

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
export default function Component() {
    const [form, setForm] = useState({ func: "t - y", t0: "0", y0: "1", t_end: "2", h: "0.5" });
    const [loading, setLoading] = useState(false);
    const submit = useSubmit();
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const data = useActionData<typeof action>();
    // El resultado de runge_kutta_api ya es un objeto plano, no tiene .result
    const result = data as any;

    // Permite volver a calcular varias veces
    useEffect(() => {
        if (data) setLoading(false);
    }, [data]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const fd = new FormData();
        fd.append("func", form.func);
        fd.append("t0", form.t0);
        fd.append("y0", form.y0);
        fd.append("t_end", form.t_end);
        fd.append("h", form.h);
        submit(fd, { method: "post" });
    };

    return (
        <div className="max-w-4xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">EDO: Métodos de Runge-Kutta y variantes</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">f(t, y):</label>
                    <input name="func" required className="w-full border rounded px-3 py-2" placeholder="Ej: t - y" value={form.func} onChange={handleChange} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">t₀:</label>
                        <input name="t0" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.t0} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">y₀:</label>
                        <input name="y0" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.y0} onChange={handleChange} />
                    </div>
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">t final:</label>
                        <input name="t_end" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.t_end} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">Paso h:</label>
                        <input name="h" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.h} onChange={handleChange} />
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
                            {result.solucion_analitica && (
                                <div className="mb-4 text-green-700 font-semibold">Solución analítica: {result.solucion_analitica}</div>
                            )}
                            {result.resultados && typeof result.resultados === 'object' && Object.keys(result.resultados).length > 0 ? (
                                <div>
                                    {Object.entries(result.resultados).map((entry) => {
                                        const [metodo, pasos] = entry as [string, any[]];
                                        return (
                                            <div key={metodo} className="mb-8">
                                                <h2 className="font-semibold mb-2">{metodo}</h2>
                                                <table className="w-full text-xs border border-gray-300 rounded" style={{ minWidth: 700 }}>
                                                    <thead className="bg-gray-100">
                                                        <tr>
                                                            {pasos.length > 0 && Object.keys(pasos[0]).map((key) => (
                                                                <th key={key} className="px-3 py-1 border-b border-gray-200 text-left font-semibold">{key}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {pasos.map((row: Record<string, string | number | null>, i: number) => (
                                                            <tr key={i} className="even:bg-gray-50">
                                                                {Object.values(row).map((val, j) => {
                                                                    let display: string | number | null = val;
                                                                    if (typeof val === "number") display = val.toPrecision(8);
                                                                    return <td key={j} className="px-3 py-1 border-b border-gray-100">{display ?? ""}</td>;
                                                                })}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-gray-500">Sin resultados</div>
                            )}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}