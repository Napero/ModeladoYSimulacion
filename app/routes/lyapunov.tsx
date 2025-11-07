import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const f = formData.get("f")?.toString() ?? "y";
  const g = formData.get("g")?.toString() ?? "-x";
  const V = formData.get("V")?.toString() ?? "x**2 + y**2";

  const args = ["app/modelos2/lyapunov_api.py", f, g, V];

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

export default function LyapunovPage() {
  const [form, setForm] = useState({
    f: "y",
    g: "-x",
    V: "x**2 + y**2",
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
        Análisis de Estabilidad (Lyapunov)
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4 mb-6">
        <div>
          <label className="block font-medium mb-1 text-gray-700">
            ẋ = f(x, y):
          </label>
          <input
            name="f"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: y"
            value={form.f}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block font-medium mb-1 text-gray-700">
            ẏ = g(x, y):
          </label>
          <input
            name="g"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: -x"
            value={form.g}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block font-medium mb-1 text-gray-700">
            Función de Lyapunov V(x, y):
          </label>
          <input
            name="V"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: x**2 + y**2"
            value={form.V}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Analizando..." : "Verificar estabilidad"}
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
                  Sistema y función candidata
                </h2>
                <p>
                  <strong>ẋ =</strong> {prettyMath(result.system["f(x,y)"])}
                </p>
                <p>
                  <strong>ẏ =</strong> {prettyMath(result.system["g(x,y)"])}
                </p>
                <p className="mt-2">
                  <strong>V(x,y) =</strong> {prettyMath(result.lyapunov_function)}
                </p>
              </div>

              <div className="bg-gray-50 border-l-4 border-green-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-green-700 mb-2">
                  Derivadas
                </h2>
                <p>
                  <strong>∂V/∂x:</strong> {prettyMath(result.grad_V["∂V/∂x"])}
                </p>
                <p>
                  <strong>∂V/∂y:</strong> {prettyMath(result.grad_V["∂V/∂y"])}
                </p>
                <p className="mt-2">
                  <strong>ḊV(x,y):</strong> {prettyMath(result.V_dot)}
                </p>
              </div>

              <div className="bg-gray-50 border-l-4 border-yellow-600 p-4 rounded">
                <h2 className="text-lg font-semibold text-yellow-700 mb-2">
                  Evaluación y conclusión
                </h2>
                <p>
                  <strong>V(0,0) =</strong> {result["V(0,0)"]}
                </p>
                <p>
                  <strong>ḊV(0,0) =</strong> {result["Vdot(0,0)"]}
                </p>
                <p className="mt-2 font-semibold text-gray-800">
                  {result.classification}
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
