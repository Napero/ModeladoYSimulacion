import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const a = formData.get("a")?.toString() ?? "1";
  const b = formData.get("b")?.toString() ?? "1";
  const c = formData.get("c")?.toString() ?? "-2";
  const d = formData.get("d")?.toString() ?? "-3";

  const args = ["app/modelos/sistemas_acoplados_p2.py", a, b, c, d];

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

export default function SistemaAcoplado() {
  const [form, setForm] = useState({ a: "1", b: "1", c: "-2", d: "-3" });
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
      <h1 className="text-2xl font-bold mb-4 text-center">
        Sistema Acoplado Lineal Homogéneo
      </h1>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4 mb-6">
        {["a", "b", "c", "d"].map((v) => (
          <div key={v}>
            <label className="block font-medium text-gray-700 mb-1">
              {v}:
            </label>
            <input
              name={v}
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2 focus:ring focus:ring-blue-200"
              value={(form as any)[v]}
              onChange={handleChange}
            />
          </div>
        ))}
        <div className="col-span-2">
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
            disabled={loading}
          >
            {loading ? "Calculando..." : "Resolver sistema"}
          </button>
        </div>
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
              {/* Tipo de equilibrio */}
              <div className="bg-gray-50 border-l-4 border-blue-600 p-4 rounded">
                <h2 className="text-lg font-semibold mb-1 text-blue-700">
                  Tipo de equilibrio
                </h2>
                <p>
                  <strong>Clasificación:</strong>{" "}
                  <span className="text-gray-800">{result.equilibrium_type}</span>
                </p>
                <p>
                  <strong>Traza:</strong> {result.trace?.toFixed?.(3)}{" "}
                  <strong>Determinante:</strong>{" "}
                  {result.determinant?.toFixed?.(3)}
                </p>
              </div>

              {/* Autovalores y autovectores */}
              {Array.isArray(result.eigen_data) && result.eigen_data.length > 0 && (
                <div className="bg-gray-50 border-l-4 border-green-600 p-4 rounded">
                  <h2 className="text-lg font-semibold mb-2 text-green-700">
                    Autovalores y autovectores
                  </h2>
                  <ul className="space-y-3">
                    {result.eigen_data.map((ev: any, i: number) => (
                      <li
                        key={i}
                        className="bg-white border rounded p-3 shadow-sm text-gray-800"
                      >
                        <p>
                          <strong>λ =</strong> {ev.valor}{" "}
                          <span className="text-sm text-gray-500">
                            (multiplicidad {ev.multiplicidad})
                          </span>
                        </p>
                        {ev.vectores?.length > 0 && (
                          <p className="text-sm mt-1">
                            <strong>v:</strong> {ev.vectores.join(", ")}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Soluciones */}
              {result.solutions && (
                <div className="bg-gray-50 border-l-4 border-yellow-500 p-4 rounded">
                  <h2 className="text-lg font-semibold mb-2 text-yellow-700">
                    Soluciones simbólicas
                  </h2>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-white border rounded p-3">
                      <strong>x(t):</strong>
                      <p className="text-gray-700 break-words mt-1">
                        {result.solutions["x(t)"]}
                      </p>
                    </div>
                    <div className="bg-white border rounded p-3">
                      <strong>y(t):</strong>
                      <p className="text-gray-700 break-words mt-1">
                        {result.solutions["y(t)"]}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Matriz exponencial */}
              {result.expAt && (
                <div className="bg-gray-50 border-l-4 border-purple-500 p-4 rounded">
                  <h2 className="text-lg font-semibold mb-2 text-purple-700">
                    Matriz exponencial e<sup>At</sup>
                  </h2>
                  <table className="table-auto border-collapse border border-gray-300 rounded w-full text-center">
                    <tbody>
                      {result.expAt.map((row: string[], i: number) => (
                        <tr key={i}>
                          {row.map((v, j) => (
                            <td
                              key={j}
                              className="border border-gray-300 p-2 text-gray-700"
                            >
                              {v}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
