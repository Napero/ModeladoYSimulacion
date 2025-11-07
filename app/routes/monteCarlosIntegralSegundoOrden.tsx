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
    const func = formData.get("func")?.toString() ?? "exp(x)";
    const x_min = formData.get("x_min")?.toString() ?? "0";
    const x_max = formData.get("x_max")?.toString() ?? "1";
    const y_min = formData.get("y_min")?.toString() ?? "0";
    const y_max = formData.get("y_max")?.toString() ?? "1";
    const N = formData.get("N")?.toString() ?? "10000";
    const seed = formData.get("seed")?.toString() ?? "0";

    const args = [
        "app/modelos/monteCarlosIntegralesSegundoOrden.py",
        func, x_min, x_max, y_min, y_max, N, seed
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
    const [form, setForm] = useState({
        func: "exp(x)",
        x_min: "0",
        x_max: "1",
        y_min: "0",
        y_max: "1",
        N: "10000",
        seed: "0"
    });
    const [loading, setLoading] = useState(false);
    const submit = useSubmit();
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const data = useActionData<typeof action>();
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
        fd.append("x_min", form.x_min);
        fd.append("x_max", form.x_max);
        fd.append("y_min", form.y_min);
        fd.append("y_max", form.y_max);
        fd.append("N", form.N);
        fd.append("seed", form.seed);
        submit(fd, { method: "post" });
    };

    return (
        <div className="max-w-4xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">Monte Carlo Integral Doble</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Función f(x, y):</label>
                    <input name="func" required className="w-full border rounded px-3 py-2" placeholder="Ej: exp(x)" value={form.func} onChange={handleChange} />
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
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">y mínimo:</label>
                        <input name="y_min" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.y_min} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">y máximo:</label>
                        <input name="y_max" type="number" step="any" required className="w-full border rounded px-3 py-2" value={form.y_max} onChange={handleChange} />
                    </div>
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block font-medium">Muestras (N):</label>
                        <input name="N" type="number" step="1" min="1" required className="w-full border rounded px-3 py-2" value={form.N} onChange={handleChange} />
                    </div>
                    <div className="flex-1">
                        <label className="block font-medium">Semilla (opcional):</label>
                        <input name="seed" type="number" step="1" className="w-full border rounded px-3 py-2" value={form.seed} onChange={handleChange} />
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
                            <div className="mb-4 font-semibold">Parámetros</div>
                            {result.parametros && (
                                <table className="mb-6 w-full text-xs border border-gray-300 rounded" style={{ minWidth: 400 }}>
                                    <tbody>
                                        <tr><td className="font-semibold">Función</td><td>{form.func}</td></tr>
                                        <tr><td className="font-semibold">N</td><td>{result.parametros.N}</td></tr>
                                        <tr><td className="font-semibold">Semilla</td><td>{result.parametros.semilla}</td></tr>
                                        <tr><td className="font-semibold">Dominio x</td><td>{form.x_min} a {form.x_max}</td></tr>
                                        <tr><td className="font-semibold">Dominio y</td><td>{form.y_min} a {form.y_max}</td></tr>
                                    </tbody>
                                </table>
                            )}
                            <div className="mb-4 font-semibold">Resultados</div>
                            {result.resultados && (
                                <table className="w-full text-xs border border-gray-300 rounded" style={{ minWidth: 400 }}>
                                    <tbody>
                                        <tr><td className="font-semibold">Integral Monte Carlo</td><td>{result.resultados.integral_montecarlo}</td></tr>
                                        <tr><td className="font-semibold">Integral exacta (Gauss)</td><td>{result.resultados.integral_exacta_gauss}</td></tr>
                                        <tr><td className="font-semibold">Media</td><td>{result.resultados.media}</td></tr>
                                        <tr><td className="font-semibold">Varianza</td><td>{result.resultados.varianza}</td></tr>
                                        <tr><td className="font-semibold">Desviación estándar</td><td>{result.resultados.desviacion_estandar}</td></tr>
                                        <tr><td className="font-semibold">Error estándar</td><td>{result.resultados.error_estandar}</td></tr>
                                        <tr><td className="font-semibold">IC 95%</td><td>{result.resultados.intervalo_confianza_95.join(" a ")}</td></tr>
                                        <tr><td className="font-semibold">x generado (min, max)</td><td>{result.resultados.x_min_generado} a {result.resultados.x_max_generado}</td></tr>
                                        <tr><td className="font-semibold">y generado (min, max)</td><td>{result.resultados.y_min_generado} a {result.resultados.y_max_generado}</td></tr>
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}