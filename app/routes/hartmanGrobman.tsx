import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const f = formData.get("f")?.toString() ?? "x - y + x*y";
  const g = formData.get("g")?.toString() ?? "x + y - y**2";
  const xeq = formData.get("xeq")?.toString() ?? "0";
  const yeq = formData.get("yeq")?.toString() ?? "0";

  const args = ["app/modelos2/hartman_grobman_api.py", f, g, xeq, yeq];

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

export default function HartmanGrobmanPage() {
  const [form, setForm] = useState({
    f: "x - y + x*y",
    g: "x + y - y**2",
    xeq: "0",
    yeq: "0",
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
    <div className="max-w-6xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold mb-4 text-center text-blue-800">
        Teorema de Hartman–Grobman (Linealización local)
      </h1>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4 mb-6">
        <div>
          <label className="block font-medium text-gray-700 mb-1">f(x, y):</label>
          <input
            name="f"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: x - y + x*y"
            value={form.f}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block font-medium text-gray-700 mb-1">g(x, y):</label>
          <input
            name="g"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: x + y - y**2"
            value={form.g}
            onChange={handleChange}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-gray-700 mb-1">x*:</label>
            <input
              name="xeq"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.xeq}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium text-gray-700 mb-1">y*:</label>
            <input
              name="yeq"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.yeq}
              onChange={handleChange}
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Calculando..." : "Analizar entorno del equilibrio"}
        </button>
      </form>

      {/* Resultados */}
      {result && (
        <div className="space-y-6">
          {result.error ? (
            <div className="text-red-600 font-semibold text-center">
              Error: {result.error}
            </div>
          ) : (
            <>
              {/* Sistema y equilibrio */}
              <div className="bg-gray-50 border-l-4 border-blue-600 p-4 rounded">
                <h2 className="text-lg font-semibold mb-2 text-blue-700">
                  Sistema y equilibrio
                </h2>
                <p className="text-gray-800">
                  <strong>f(x,y) =</strong> {prettyMath(result.input["f(x,y)"])}
                </p>
                <p className="text-gray-800">
                  <strong>g(x,y) =</strong> {prettyMath(result.input["g(x,y)"])}
                </p>
                <p className="mt-2">
                  <strong>(x*, y*) =</strong>{" "}
                  ({result.input.equilibrium["x*"]}, {result.input.equilibrium["y*"]})
                </p>
              </div>

              {/* Jacobiano simbólico y numérico */}
              <div className="bg-gray-50 border-l-4 border-purple-600 p-4 rounded">
                <h2 className="text-lg font-semibold mb-2 text-purple-700">
                  Jacobiano
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold mb-1">J(x, y):</h3>
                    <table className="table-auto border-collapse border border-gray-300 rounded w-full text-center">
                      <tbody>
                        {result.jacobian_symbolic.map((row: string[], i: number) => (
                          <tr key={i}>
                            {row.map((v, j) => (
                              <td key={j} className="border border-gray-300 p-2">
                                {prettyMath(v)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">J(x*, y*):</h3>
                    <table className="table-auto border-collapse border border-gray-300 rounded w-full text-center">
                      <tbody>
                        {result.jacobian_at_equilibrium.map((row: number[], i: number) => (
                          <tr key={i}>
                            {row.map((v, j) => (
                              <td key={j} className="border border-gray-300 p-2">
                                {v.toFixed(6)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Clasificación e hiperbolicidad */}
              <div className="bg-gray-50 border-l-4 border-green-600 p-4 rounded">
                <h2 className="text-lg font-semibold mb-2 text-green-700">
                  Clasificación local (linealización)
                </h2>
                <p><strong>Traza:</strong> {result.trace?.toFixed?.(6)}</p>
                <p><strong>Determinante:</strong> {result.determinant?.toFixed?.(6)}</p>
                <p>
                  <strong>Hiperbólico:</strong>{" "}
                  {result.hyperbolic ? "Sí (aplica Hartman–Grobman)" : "No (no hiperbólico)"}
                </p>
                <p className="mt-1">
                  <strong>Tipo:</strong> {result.equilibrium_type}
                </p>
              </div>

              {/* Autovalores y autovectores */}
              {Array.isArray(result.eigen_data) && result.eigen_data.length > 0 && (
                <div className="bg-gray-50 border-l-4 border-yellow-600 p-4 rounded">
                  <h2 className="text-lg font-semibold mb-2 text-yellow-700">
                    Autovalores y autovectores
                  </h2>
                  <ul className="space-y-3">
                    {result.eigen_data.map((ev: any, i: number) => (
                      <li key={i} className="bg-white border rounded p-3 shadow-sm">
                        {"valor" in ev ? (
                          <>
                            <p>
                              <strong>λ =</strong> {prettyMath(ev.valor)}{" "}
                              <span className="text-sm text-gray-500">
                                (mult. {ev.multiplicidad})
                              </span>
                            </p>
                            {ev.vectores?.length > 0 && (
                              <p className="text-sm mt-1">
                                <strong>v:</strong> {ev.vectores.map(prettyMath).join(", ")}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-red-700 text-sm">Error: {ev.error}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sistema linealizado y solución */}
              <div className="bg-gray-50 border-l-4 border-indigo-600 p-4 rounded">
                <h2 className="text-lg font-semibold mb-2 text-indigo-700">
                  Linealización (u = x − x*, v = y − y*)
                </h2>
                <p><strong>u' =</strong> {prettyMath(result.linearized_system_uv["u'"])}</p>
                <p><strong>v' =</strong> {prettyMath(result.linearized_system_uv["v'"])}</p>

                <h3 className="font-semibold mt-3 mb-1">e^{`{`}J t{`}`}</h3>
                <table className="table-auto border-collapse border border-gray-300 rounded w-full text-center">
                  <tbody>
                    {result.expJt.map((row: string[], i: number) => (
                      <tr key={i}>
                        {row.map((v, j) => (
                          <td key={j} className="border border-gray-300 p-2">
                            {prettyMath(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                <h3 className="font-semibold mt-3 mb-1">Solución linealizada (u(t), v(t))</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="bg-white border rounded p-3">
                    <strong>u(t):</strong>
                    <p className="font-mono text-sm mt-1 whitespace-pre-wrap break-words">
                      {prettyMath(result.solution_linearized["u(t)"])}
                    </p>
                  </div>
                  <div className="bg-white border rounded p-3">
                    <strong>v(t):</strong>
                    <p className="font-mono text-sm mt-1 whitespace-pre-wrap break-words">
                      {prettyMath(result.solution_linearized["v(t)"])}
                    </p>
                  </div>
                </div>

                {Array.isArray(result.notes) && result.notes.length > 0 && (
                  <ul className="list-disc pl-6 mt-3 text-sm text-gray-600">
                    {result.notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
