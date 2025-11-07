import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
    route( "/", "routes/home.tsx", [
        route("biseccion", "routes/biseccion.tsx"),
        route("newtonRaphson", "routes/newtonRaphson.tsx"),
        route("puntoFijo", "routes/puntoFijo.tsx"),
        route("putnoFijoAitken", "routes/putnoFijoAitken.tsx"),
        route("secante", "routes/secante.tsx"),
        route("monteCarlos", "routes/monteCarlos.tsx"),
        route("monteCarlosIntegralSegundoOrden", "routes/monteCarlosIntegralSegundoOrden.tsx"),
        route("lagrange", "routes/interpolacionLagrange.tsx"),
        route("rungeKutta", "routes/rungeKutta.tsx"),
        route("sistemasDinamicos", "routes/sistemasDinamicos.tsx"),
        route("bifurcacion", "routes/bifurcacion.tsx"),
        route("sistemaDesacoplado", "routes/sistemaDesacoplado.tsx"),
        route("sistemaAcoplado", "routes/sistemaAcoplado.tsx"),
    ]),

] satisfies RouteConfig;
