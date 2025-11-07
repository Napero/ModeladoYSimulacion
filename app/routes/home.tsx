import type { Route } from "./+types/home";
import { Welcome } from "../welcome/welcome";
import { Outlet } from "react-router";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export default function Home() {
  return <>
    <nav style={{ padding: "1rem", background: "#f5f5f5", borderRadius: "8px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)", marginBottom: "2rem" }}>
      <ul style={{ listStyle: "none", display: "flex", flexWrap: "wrap", gap: "2rem", margin: 0, padding: 0 }}>
        <li>
          <a href="/biseccion" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Busqueda Binaria</a>
        </li>

        <li>
          <a href="/newtonRaphson" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Newton Raphson</a>
        </li>
        <li>
          <a href="/puntoFijo" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Punto Fijo</a>
        </li>
        <li>
          <a href="/putnoFijoAitken" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Punto Fijo Aitken</a>
        </li>
        <li>
          <a href="/secante" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Secante</a>
        </li>
        <li>
          <a href="/monteCarlos" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Monte Carlo</a>
        </li>
        <li>
          <a href="/monteCarlosIntegralSegundoOrden" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Monte Carlo Integral 2do Orden</a>
        </li>
        <li>
          <a href="/lagrange" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Lagrange</a>
        </li>
        <li>
          <a href="/rungeKutta" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Runge Kutta</a>
        </li>
        <li>
          <a href="/sistemasDinamicos" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Sistemas Dinámicos</a>
        </li>
        {/* <li>
          <a href="/bifurcacion" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Bifurcación</a>
        </li>
        <li>
          <a href="/sistemaDesacoplado" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Sistema Desacoplado</a>
        </li>
        <li>
          <a href="/sistemaAcoplado" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Sistema Acoplado</a>
        </li> */}
        <li>
          <a href="/hartmanGrobman" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Hartman–Grobman</a>
        </li>
        <li>
          <a href="/existenciaUnicidad" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Existencia y Unicidad</a>
        </li>
        <li>
          <a href="/lyapunov" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Lyapunov</a>
        </li>
        <li>
          <a href="/poincareBendixson" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Poincaré-Bendixson</a>
        </li>
        <li>
          <a href="/lasalle" style={{ textDecoration: "none", color: "#333", fontWeight: "bold" }}>Lasalle</a>
        </li>
      </ul>
    </nav>
    <Outlet />
  </>;
}
