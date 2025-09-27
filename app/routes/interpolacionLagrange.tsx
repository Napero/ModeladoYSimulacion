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
    const xs = formData.get("xs")?.toString() ?? "";
    const ys = formData.get("ys")?.toString() ?? "";
    const x_min = formData.get("x_min")?.toString() ?? "";
    const x_max = formData.get("x_max")?.toString() ?? "";
    const npts = formData.get("npts")?.toString() ?? "100";
    const f_real_expr = formData.get("f_real_expr")?.toString() || undefined;

    // xs y ys como listas separadas por coma
    const args = [
        "app/modelos/interpolacion_lagrange.py",
        ...[xs, ys, x_min, x_max, npts, f_real_expr].filter(Boolean)
    ];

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
    const [form, setForm] = useState({ xs: "0,1,2", ys: "0,1,4", x_min: "0", x_max: "2", npts: "100", f_real_expr: "x**2" });
    const [loading, setLoading] = useState(false);
    const submit = useSubmit();
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const data = useActionData<typeof action>();
    const result = data?.result ?? data;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const fd = new FormData();
        fd.append("xs", form.xs);
        fd.append("ys", form.ys);
        fd.append("x_min", form.x_min);
        fd.append("x_max", form.x_max);
        fd.append("npts", form.npts);
        if (form.f_real_expr) fd.append("f_real_expr", form.f_real_expr);
        submit(fd, { method: "post" });
    };

    return (
        <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">Interpolación de Lagrange</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Nodos x (separados por coma):</label>
                    <input name="xs" required className="w-full border rounded px-3 py-2" placeholder="Ej: 0,1,2" value={form.xs} onChange={handleChange} />
                </div>
                <div>
                    <label className="block font-medium">Nodos y (separados por coma):</label>
                    <input name="ys" required className="w-full border rounded px-3 py-2" placeholder="Ej: 0,1,4" value={form.ys} onChange={handleChange} />
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">x mínimo:</label>
                        <input name="x_min" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.x_min} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">x máximo:</label>
                        <input name="x_max" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.x_max} onChange={handleChange} />
                    </div>
                </div>
                <div>
                    <label className="block font-medium">Cantidad de puntos en la malla:</label>
                    <input name="npts" type="number" step="1" min="2" className="w-full border rounded px-3 py-2" value={form.npts} onChange={handleChange} />
                </div>
                <div>
                    <label className="block font-medium">Función real f(x) (opcional, para error):</label>
                    <input name="f_real_expr" className="w-full border rounded px-3 py-2" placeholder="Ej: x**2" value={form.f_real_expr} onChange={handleChange} />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition" disabled={loading}>{loading ? "Calculando..." : "Calcular"}</button>
            </form>
            {result && (
                <div className="mt-6">
                    {result.error ? (
                        <div className="text-red-600 font-semibold">Error: {result.error}</div>
                    ) : (
                        <div>
                            <div className="mb-2 font-semibold">Polinomio de Lagrange: <span className="text-green-700">{result.polinomio}</span></div>
                            <div className="mb-2">Grado: {result.grado}</div>
                            <div className="mb-2">Intervalo: [{result.intervalo?.[0]}, {result.intervalo?.[1]}]</div>
                            <details className="mt-2">
                                <summary className="cursor-pointer font-medium">Ver malla de interpolación</summary>
                                <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto mt-2">{JSON.stringify(result.malla, null, 2)}</pre>
                            </details>
                            {result.error_global !== undefined && (
                                <div className="mt-2">Error global máximo: <span className="text-red-700">{result.error_global}</span></div>
                            )}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}