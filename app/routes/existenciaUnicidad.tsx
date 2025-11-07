import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const f = formData.get("f")?.toString() ?? "x + y";
  const x0 = formData.get("x0")?.toString() ?? "0";
  const y0 = formData.get("y0")?.toString() ?? "0";

  const args = ["app/modelos2/existencia_unicidad_api.py", f, x0, y0];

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

export default function ExistenciaUnicidadPage() {
  const [form, setForm] = useState({ f: "x + y", x0: "0", y0: "0" });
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
      <h1 className="text-2xl font-bold mb-4 text-center text-blue-800">
        Teorema de Existencia y Unicidad
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4 mb-6">
        <div>
          <label className="block font-medium mb-1 text-gray-700">
            f(x, y) =
          </label>
          <input
            name="f"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: x + y"
            value={form.f}
            onChange={handleChange}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-gray-700 mb-1">x₀:</label>
            <input
              name="x0"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.x0}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium text-gray-700 mb-1">y₀:</label>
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
          {loading ? "Analizando..." : "Verificar existencia y unicidad"}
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
                  Datos del problema
                </h2>
                <p>
                  <strong>f(x,y) =</strong> {prettyMath(result["f(x,y)"])}
                </p>
                <p>
                  <strong>fᵧ(x,y) =</strong> {prettyMath(result["f_y"])}
                </p>
                <p>
                  <strong>Punto:</strong> ({result.punto.x0}, {result.punto.y0})
                </p>
              </div>

              <div className="bg-gray-50 border-l-4 border-green-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-green-700 mb-2">
                  Evaluación del teorema
                </h2>
                <p>
                  <strong>f continua:</strong>{" "}
                  {result.continua_en_punto ? "Sí" : "No"}
                </p>
                <p>
                  <strong>∂f/∂y continua:</strong>{" "}
                  {result.df_dy_continua_en_punto ? "Sí" : "No"}
                </p>
                <p className="mt-2">
                  <strong>¿Aplica el teorema?</strong>{" "}
                  {result.aplica_teorema ? "✅ Sí" : "❌ No"}
                </p>
                <p className="italic text-gray-700 mt-2">
                  {result.interpretacion}
                </p>
              </div>

              <div className="bg-gray-50 border-l-4 border-yellow-500 p-4 rounded">
                <h2 className="text-lg font-semibold text-yellow-700 mb-2">
                  Solución simbólica (si es posible)
                </h2>
                <p className="font-mono text-sm text-gray-800 whitespace-pre-wrap break-words">
                  {prettyMath(result.solucion_simbolica)}
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
