import { spawn } from "child_process";
import type { ActionFunctionArgs } from "react-router";

export const action = async ({ request }: ActionFunctionArgs) => {
    const formData = await request.formData();
    const expr = formData.get("expr")?.toString() ?? "";
    const a = formData.get("a")?.toString() ?? "";
    const b = formData.get("b")?.toString() ?? "";
    const tol = formData.get("tol")?.toString();

    const args = ["../modelos/busqueda_biseccion_api.py", expr, a, b];
    if (tol) args.push(tol);

    const py = spawn("py", args);

    let data = "";
    let error = "";

    py.stdout.on("data", (chunk) => {
        data += chunk.toString();
    });

    py.stderr.on("data", (chunk) => {
        error += chunk.toString();
    });

    py.on("close", () => {
        if (error) {
            return "error"
        }
        try {
            const result = JSON.parse(data);
            return result;
        } catch (e) {
            return { error: "Error parseando JSON", detalle: data };
        }
    });
}


export default function Component() {
    return <>
        <h1>Ruta de Bisección</h1>
    </>
}