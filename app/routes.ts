import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
    route( "/", "routes/home.tsx", [
        route("biseccion", "routes/biseccion.tsx"),
        route("newtonRaphson", "routes/newtonRaphson.tsx"),
        route("puntoFijo", "routes/puntoFijo.tsx"),
        route("putnoFijoAitken", "routes/putnoFijoAitken.tsx"),
        route("secante", "routes/secante.tsx"),
        route("monteCarlos", "routes/monteCarlos.tsx"),
        route("lagrange", "routes/interpolacionLagrange.tsx"),
    ]),

] satisfies RouteConfig;
