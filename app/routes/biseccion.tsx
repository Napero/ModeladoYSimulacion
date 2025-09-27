
import { useState } from "react";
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

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        // setResult(null);
        const fd = new FormData();
        fd.append("expr", form.expr);
        fd.append("a", form.a);
        fd.append("b", form.b);
        submit(fd, { method: "post" });
        
        // if (form.tol) fd.append("tol", form.tol);
        // const res = await fetch("/biseccion", { method: "POST", body: fd });
        // const data = await res.json();
        // setResult(data);
        setLoading(false);
    };

    return (
        <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-4 text-center">Método de Bisección</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block font-medium">Expresión f(x):</label>
                    <input name="expr" required className="w-full border rounded px-3 py-2" placeholder="Ej: x**3 - x - 2" value={form.expr} onChange={handleChange} />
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
                            <details className="mt-2">
                                <summary className="cursor-pointer font-medium">Ver historial de iteraciones</summary>
                                <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto mt-2">{JSON.stringify(result.historial, null, 2)}</pre>
                            </details>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}