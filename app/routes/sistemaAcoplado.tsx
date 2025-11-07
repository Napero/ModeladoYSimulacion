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

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
        {["a", "b", "c", "d"].map((v) => (
          <div key={v}>
            <label className="block font-medium">{v}:</label>
            <input
              name={v}
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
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

      {result && (
        <div className="mt-8">
          {result.error ? (
            <div className="text-red-600 font-semibold">
              Error: {result.error}
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-semibold mb-2">Resultados</h2>
              <p className="text-sm text-gray-600">
                Tipo de equilibrio:{" "}
                <span className="font-semibold text-blue-700">
                  {result.equilibrium_type}
                </span>
              </p>

              {/* <div className="mt-3">
                <h3 className="font-semibold">Autovalores:</h3>
                <pre className="bg-gray-100 rounded p-3 text-sm overflow-auto">
                  {JSON.stringify(result.eigenvalues, null, 2)}
                </pre>
              </div>

              <div className="mt-3">
                <h3 className="font-semibold">Autovectores:</h3>
                <pre className="bg-gray-100 rounded p-3 text-sm overflow-auto">
                  {JSON.stringify(result.eigenvectors, null, 2)}
                </pre>
              </div> */}
              <div className="mt-3">
                <h3 className="font-semibold">Autovalores y autovectores:</h3>
                <pre className="bg-gray-100 rounded p-3 text-sm overflow-auto">
                  {JSON.stringify(result.eigen_data, null, 2)}
                </pre>
              </div>


              <div className="mt-3">
                <h3 className="font-semibold">Soluciones simbólicas:</h3>
                <pre className="bg-gray-50 rounded p-3 text-xs text-gray-700">
                  {JSON.stringify(result.solutions, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
