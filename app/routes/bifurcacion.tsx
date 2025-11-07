import { useState, useEffect } from "react";
import { spawn } from "child_process";
import { useActionData, useSubmit, type ActionFunctionArgs } from "react-router";

// ============================
// 🚀 Acción del loader React Router
// ============================
export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const f_expr = formData.get("f_expr")?.toString() ?? "";
  const r_min = formData.get("r_min")?.toString() ?? "-2";
  const r_max = formData.get("r_max")?.toString() ?? "2";
  const x_min = formData.get("x_min")?.toString() ?? "-3";
  const x_max = formData.get("x_max")?.toString() ?? "3";
  const r_steps = formData.get("r_steps")?.toString() ?? "300";

  const args = [
    "app/modelos/bifurcacion_p2.py",
    f_expr,
    r_min,
    r_max,
    x_min,
    x_max,
    r_steps,
  ];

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

// ============================
// 📈 Componente de gráfico simple (SVG)
// ============================
function BifurcationChart({
  branches,
}: {
  branches: { r: number[]; x: number[]; stab: string[] }[];
}) {
  const width = 600;
  const height = 350;
  const padding = 40;

  const allR = branches.flatMap((b) => b.r);
  const allX = branches.flatMap((b) => b.x);
  const rMin = Math.min(...allR);
  const rMax = Math.max(...allR);
  const xMin = Math.min(...allX);
  const xMax = Math.max(...allX);

  const scaleX = (r: number) =>
    padding + ((r - rMin) / (rMax - rMin)) * (width - 2 * padding);
  const scaleY = (x: number) =>
    height - padding - ((x - xMin) / (xMax - xMin)) * (height - 2 * padding);

  const color = (stab: string) =>
    stab === "estable"
      ? "#2563eb"
      : stab === "inestable"
      ? "#dc2626"
      : "#a3a3a3";

  return (
    <svg
      width={width}
      height={height}
      className="border border-gray-300 bg-white rounded"
    >
      {/* Ejes */}
      <line
        x1={padding}
        y1={height - padding}
        x2={width - padding}
        y2={height - padding}
        stroke="#888"
      />
      <line
        x1={padding}
        y1={padding}
        x2={padding}
        y2={height - padding}
        stroke="#888"
      />

      {/* Curvas */}
      {branches.map((b, i) => {
        const points = b.r
          .map((r, j) =>
            Number.isFinite(b.x[j])
              ? `${scaleX(r)},${scaleY(b.x[j])}`
              : ""
          )
          .join(" ");
        return (
          <polyline
            key={i}
            fill="none"
            stroke={color(b.stab[0] ?? "neutra")}
            strokeWidth={2}
            points={points}
          />
        );
      })}

      {/* Etiquetas */}
      <text
        x={width / 2}
        y={height - 10}
        textAnchor="middle"
        fontSize={12}
        fill="#333"
      >
        Parámetro r
      </text>
      <text
        x={10}
        y={height / 2}
        textAnchor="middle"
        fontSize={12}
        transform={`rotate(-90 10,${height / 2})`}
        fill="#333"
      >
        Punto de equilibrio x*
      </text>
    </svg>
  );
}

// ============================
// 🧠 Componente principal
// ============================
export default function Component() {
  const [form, setForm] = useState({
    f_expr: "r*x - x**3",
    r_min: "-2",
    r_max: "2",
    x_min: "-3",
    x_max: "3",
    r_steps: "300",
  });
  const [loading, setLoading] = useState(false);
  const submit = useSubmit();
  const data = useActionData<typeof action>();
  const result = data?.result ?? data;

  useEffect(() => {
    if (data) setLoading(false);
  }, [data]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    submit(fd, { method: "post" });
  };

  return (
    <div className="max-w-5xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold mb-4 text-center">
        Análisis de Bifurcaciones (x' = f(x, r))
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium">f(x, r):</label>
          <input
            name="f_expr"
            className="w-full border rounded px-3 py-2"
            placeholder="Ej: r*x - x**3"
            value={form.f_expr}
            onChange={handleChange}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-medium">r_min:</label>
            <input
              name="r_min"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.r_min}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium">r_max:</label>
            <input
              name="r_max"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.r_max}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium">r_steps:</label>
            <input
              name="r_steps"
              type="number"
              step="1"
              min="10"
              className="w-full border rounded px-3 py-2"
              value={form.r_steps}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium">x_min:</label>
            <input
              name="x_min"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.x_min}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="block font-medium">x_max:</label>
            <input
              name="x_max"
              type="number"
              step="any"
              className="w-full border rounded px-3 py-2"
              value={form.x_max}
              onChange={handleChange}
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
          disabled={loading}
        >
          {loading ? "Calculando..." : "Calcular bifurcación"}
        </button>
      </form>

      {result && (
        <div className="mt-8">
          {result.error ? (
            <div className="text-red-600 font-semibold">
              Error: {result.error}
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-semibold mb-3">
                Diagrama de bifurcación
              </h2>
              {Array.isArray(result.branches) && result.branches.length > 0 ? (
                <BifurcationChart branches={result.branches} />
              ) : (
                <div className="text-gray-500">Sin datos para graficar</div>
              )}

              <h3 className="mt-6 font-semibold mb-2">Equilibrios de muestra</h3>
              <pre className="bg-gray-100 rounded p-3 text-sm overflow-auto">
                {JSON.stringify(result.sample_equilibria, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
