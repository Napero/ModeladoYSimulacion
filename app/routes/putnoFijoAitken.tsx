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
    const g_expr = formData.get("g_expr")?.toString() ?? "";
    const x0 = formData.get("x0")?.toString() ?? "";
    const max_iter = formData.get("max_iter")?.toString() ?? "50";
    const tol = formData.get("tol")?.toString() ?? "1e-8";
    const usar_aitken = formData.get("usar_aitken")?.toString() ?? "1";

    const args = ["app/modelos/punto_fijo_aitken_api.py", g_expr, x0, max_iter, tol, usar_aitken];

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
    const [form, setForm] = useState({ g_expr: "", x0: "", max_iter: "50", tol: "1e-8", usar_aitken: "1" });
    const [loading, setLoading] = useState(false);
    const submit = useSubmit();
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const data = useActionData<typeof action>();
    const result = data?.result ?? data;

    // Permite volver a calcular varias veces
    useEffect(() => {
        if (data) setLoading(false);
    }, [data]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const fd = new FormData();
        fd.append("g_expr", form.g_expr);
        fd.append("x0", form.x0);
        fd.append("max_iter", form.max_iter);
        fd.append("tol", form.tol);
        fd.append("usar_aitken", form.usar_aitken);
        submit(fd, { method: "post" });
    };

    return (
    <div className="max-w-4xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">Punto Fijo con Aitken Δ²</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Función g(x):</label>
                    <input name="g_expr" required className="w-full border rounded px-3 py-2" placeholder="Ej: cos(x)" value={form.g_expr} onChange={handleChange} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">x₀:</label>
                        <input name="x0" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.x0} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">Iteraciones máximas:</label>
                        <input name="max_iter" type="number" step="1" min="1" className="w-full border rounded px-3 py-2" value={form.max_iter} onChange={handleChange} />
                    </div>
                </div>
                <div>
                    <label className="block font-medium">Tolerancia:</label>
                    <input name="tol" type="number" step="any" className="w-full border rounded px-3 py-2" placeholder="1e-8" value={form.tol} onChange={handleChange} />
                </div>
                <div>
                    <label className="block font-medium">¿Usar Aitken Δ²?:</label>
                    <select name="usar_aitken" className="w-full border rounded px-3 py-2" value={form.usar_aitken} onChange={handleChange}>
                        <option value="1">Sí</option>
                        <option value="0">No</option>
                    </select>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition" disabled={loading}>{loading ? "Calculando..." : "Calcular"}</button>
            </form>
            {result && (
                <div className="mt-6">
                    {result.error ? (
                        <div className="text-red-600 font-semibold">Error: {result.error}</div>
                    ) : (
                        <div>
                            <div className="mb-2 font-semibold">Raíz encontrada: <span className="text-green-700">{result.root}</span></div>
                            <div className="mb-2">Iteraciones: {result.iterations}</div>
                            <div className="mb-2">Convergió: {result.converged ? "Sí" : "No"}</div>
                            <div className="mt-6">
                                <h2 className="font-semibold mb-2">Historial de iteraciones</h2>
                                {Array.isArray(result.history) && result.history.length > 0 ? (
                                    <div className="mt-2">
                                        <table className="w-full text-xs border border-gray-300 rounded" style={{ minWidth: 700 }}>
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    {Object.keys(result.history[0]).map((key) => (
                                                        <th key={key} className="px-3 py-1 border-b border-gray-200 text-left font-semibold">{key}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {result.history.map((row: any, i: number) => (
                                                    <tr key={i} className="even:bg-gray-50">
                                                        {Object.values(row).map((val, j) => {
                                                            let display: string | number = val as string | number;
                                                            if (typeof val === "number") display = val.toPrecision(8);
                                                            return <td key={j} className="px-3 py-1 border-b border-gray-100">{display}</td>;
                                                        })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-gray-500">Sin historial</div>
                                )}
                            </div>
                           {/*  {Array.isArray(result.history) && result.history.length > 1 && (
                                <div className="mt-6">
                                    <h2 className="font-semibold mb-2">Error absoluto vs Iteración</h2>
                                    <ErrorChart historial={result.history.map(h => ({ iter: h.iter, error: h.err_abs }))} />
                                </div>
                            )} */}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}