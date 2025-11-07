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
    const expr = formData.get("expr")?.toString() ?? "";
    const a = formData.get("a")?.toString() ?? "";
    const b = formData.get("b")?.toString() ?? "";
    const tol = formData.get("tol")?.toString();

    const args = ["app/modelos/busqueda_biseccion_api.py", expr, a, b];
    if (tol) args.push(tol);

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
    const [form, setForm] = useState({ expr: "", a: "", b: "", tol: "" });
    // const [result, setResult] = useState<any>(null);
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
        fd.append("expr", form.expr);
        fd.append("a", form.a);
        fd.append("b", form.b);
        if (form.tol) fd.append("tol", form.tol);
        submit(fd, { method: "post" });
        // setLoading(false) se debe manejar con un efecto si realmente quieres mostrar loading
    };

    return (
    <div className="max-w-4xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">Método de Bisección</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Expresión f(x):</label>
                    <input name="expr" required className="w-full border rounded p x-3 py-2" placeholder="Ej: x**3 - x - 2" value={form.expr} onChange={handleChange} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">a:</label>
                        <input name="a" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.a} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">b:</label>
                        <input name="b" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.b} onChange={handleChange} />
                    </div>
                </div>
                <div>
                    <label className="block font-medium">Tolerancia (opcional):</label>
                    <input name="tol" type="number" step="any" className="w-full border rounded px-3 py-2" placeholder="1e-8" value={form.tol} onChange={handleChange} />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition" disabled={loading}>{loading ? "Calculando..." : "Calcular"}</button>
            </form>
            {result && (
                <div className="mt-6">
                    {result.error ? (
                        <div className="text-red-600 font-semibold">Error: {result.error}</div>
                    ) : (
                        <div>
                            <div className="mb-2 font-semibold">Raíz encontrada: <span className="text-green-700">{result.raiz}</span></div>
                            <div className="mb-2">Convergió: {result.convergio ? "Sí" : "No"}</div>
                            <div className="mt-6">
                                <h2 className="font-semibold mb-2">Historial de iteraciones</h2>
                                {Array.isArray(result.historial) && result.historial.length > 0 ? (
                                    <div className="mt-2">
                                        <table className="w-full text-xs border border-gray-300 rounded" style={{ minWidth: 700 }}>
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    {Object.keys(result.historial[0]).map((key) => (
                                                        <th key={key} className="px-3 py-1 border-b border-gray-200 text-left font-semibold">{key}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {result.historial.map((row: any, i: number) => (
                                                    <tr key={i} className="even:bg-gray-50">
                                                        {Object.values(row).map((val, j) => {
                                                            let display: string | number = val;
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
                            {Array.isArray(result.historial) && result.historial.length > 1 && (
                                <div className="mt-6">
                                    <h2 className="font-semibold mb-2">Error vs Iteración</h2>
                                    <ErrorChart historial={result.historial} />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}