import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

// Acción para ejecutar Python
export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const fx = formData.get("fx")?.toString() ?? "";
  const fy = formData.get("fy")?.toString() ?? "";
  const x0 = formData.get("x0")?.toString() ?? "";
  const y0 = formData.get("y0")?.toString() ?? "";

  const args = ["app/modelos/sistemas_desacoplados_p2.py", fx, fy, x0, y0];

  return await new Promise((resolve) => {
    const py = spawn("py", args);
    let data = "";
    let error = "";
    py.stdout.on("data", (chunk: Buffer) => (data += chunk.toString()));
    py.stderr.on("data", (chunk: Buffer) => (error += chunk.toString()));
    py.on("close", () => {
      if (error) resolve({ error });
      else {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ error: "Error parseando JSON", detalle: data });
        }
      }
    });
  });
}

export default function SistemaDesacoplado() {
  const [form, setForm] = useState({
    fx: "-x",
    fy: "-2*y",
    x0: "1",
    y0: "2",
  });
  const [loading, setLoading] = useState(false);
  const submit = useSubmit();
  const data = useActionData<typeof action>();
  const result = data?.result ?? data;

  useEffect(() => {
    if (data) setLoading(false);
  }, [data]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    submit(fd, { method: "post" });
  };

  return (
    <div className="max-w-4xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold mb-4 text-center">
        Sistema Desacoplado de Primer Orden
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium">dx/dt = f(x):</label>
          <input
            name="fx"
            className="w-full border rounded px-3 py-2"
            value={form.fx}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block font-medium">dy/dt = g(y):</label>
          <input
            name="fy"
            className="w-full border rounded px-3 py-2"
            value={form.fy}
            onChange={handleChange}
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block font-medium">x₀:</label>
            <input
              name="x0"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.x0}
              onChange={handleChange}
            />
          </div>
          <div className="flex-1">
            <label className="block font-medium">y₀:</label>
            <input
              name="y0"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.y0}
              onChange={handleChange}
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Calculando..." : "Resolver sistema"}
        </button>
      </form>

      {result && (
        <div className="mt-6">
          {result.error ? (
            <div className="text-red-600 font-semibold">
              Error: {result.error}
            </div>
          ) : (
            <div>
              <h2 className="font-semibold mb-2">Soluciones analíticas:</h2>
              <pre className="bg-gray-100 rounded p-3 text-sm overflow-auto">
                {JSON.stringify(result.solutions, null, 2)}
              </pre>
              <h3 className="mt-4 font-semibold mb-2">Expresiones LaTeX:</h3>
              <pre className="bg-gray-50 rounded p-3 text-xs text-gray-700">
                {JSON.stringify(result.latex, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
