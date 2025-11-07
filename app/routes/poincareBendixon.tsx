import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const f = formData.get("f")?.toString() ?? "y - x*(x**2 + y**2 - 1)";
  const g = formData.get("g")?.toString() ?? "-x - y*(x**2 + y**2 - 1)";

  const args = ["app/modelos2/poincare_bendixson_api.py", f, g];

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

function prettyMath(s: string) {
  if (!s) return s;
  return s
    .replaceAll("**", "^")
    .replaceAll("*", "·")
    .replaceAll("sqrt", "√")
    .replaceAll("exp", "e^")
    .replaceAll("/", " ÷ ");
}

export default function PoincareBendixsonPage() {
  const [form, setForm] = useState({
    f: "y - x*(x**2 + y**2 - 1)",
    g: "-x - y*(x**2 + y**2 - 1)",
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
    <div className="max-w-5xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold mb-4 text-center text-blue-800">
        Análisis Poincaré–Bendixson
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4 mb-6">
        <div>
          <label className="block font-medium text-gray-700 mb-1">ẋ = f(x, y):</label>
          <input
            name="f"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: y - x*(x**2 + y**2 - 1)"
            value={form.f}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700 mb-1">ẏ = g(x, y):</label>
          <input
            name="g"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: -x - y*(x**2 + y**2 - 1)"
            value={form.g}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Analizando..." : "Evaluar Poincaré–Bendixson"}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          {result.error ? (
            <div className="text-red-600 font-semibold text-center">
              Error: {result.error}
            </div>
          ) : (
            <>
              <div className="bg-gray-50 border-l-4 border-blue-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-blue-700 mb-2">
                  Sistema
                </h2>
                <p><strong>ẋ =</strong> {prettyMath(result["f(x,y)"])}</p>
                <p><strong>ẏ =</strong> {prettyMath(result["g(x,y)"])}</p>
              </div>

              <div className="bg-gray-50 border-l-4 border-green-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-green-700 mb-2">
                  Divergencia del campo
                </h2>
                <p><strong>∇·F =</strong> {prettyMath(result["divergence"])}</p>
                <p className="mt-1 text-sm text-gray-700">
                  Valores muestreados: [{result["divergence_values"]?.map((v: number) => v.toFixed(3)).join(", ")}]
                </p>
                <p><strong>Media ≈</strong> {result["divergence_mean"]?.toFixed?.(4)}</p>
              </div>

              <div className="bg-gray-50 border-l-4 border-yellow-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-yellow-700 mb-2">
                  Equilibrios
                </h2>
                {Array.isArray(result.equilibria) && result.equilibria.length > 0 ? (
                  <ul className="list-disc pl-6">
                    {result.equilibria.map((eq: any, i: number) => (
                      <li key={i} className="text-sm text-gray-800">
                        {JSON.stringify(eq)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No se encontraron puntos de equilibrio.</p>
                )}
              </div>

              <div className="bg-gray-50 border-l-4 border-purple-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-purple-700 mb-2">
                  Conclusión
                </h2>
                <p className="font-semibold text-gray-800">{result.classification}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
