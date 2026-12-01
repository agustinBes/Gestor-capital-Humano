"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Boton from "../../componentes/boton";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Link from "next/dist/client/link";

export default function CompletarCuestionario() {
  const router = useRouter();
  const [paddingArriba, setPaddingArriba] = useState("12rem");
  const [codigo, setCodigo] = useState("");
  const [puesto, setPuesto] = useState("");
  const [empresa, setEmpresa] = useState("");

  useEffect(() => {
    const ajustarPadding = () => {
      if (window.innerWidth < 1400) {
        setPaddingArriba("1rem");
      } else {
        setPaddingArriba("12rem");
      }
    };
    ajustarPadding();
    window.addEventListener("resize", ajustarPadding);
    return () => window.removeEventListener("resize", ajustarPadding);
  }, []);

  const manejarCambioMayuscula = (setter) => (event) => {
    setter(event.target.value.toUpperCase());
  };

  const manejarSubmit = (e) => {
    e.preventDefault();
    const hayAlMenosUnCampo =
      codigo.trim().length > 0 ||
      puesto.trim().length > 0 ||
      empresa.trim().length > 0;

    if (!hayAlMenosUnCampo) {
      alert("Debes completar al menos un criterio de búsqueda antes de continuar.");
      return;
    }

    const parametros = new URLSearchParams();
    if (codigo.trim()) parametros.set("codigo", codigo.trim());
    if (puesto.trim()) parametros.set("puesto", puesto.trim());
    if (empresa.trim()) parametros.set("empresa", empresa.trim());

    setCodigo("");
    setPuesto("");
    setEmpresa("");
    router.push(`/emitir-orden-merito/dos?${parametros.toString()}`);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: paddingArriba,
      }}
    >
      <div
        className="flex flex-col flex-1"
        style={{
          display: "flex",
          maxWidth: "800px",
          margin: "2rem auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          alignItems: "center",
          width: "100%",
          paddingBottom: "2rem",
        }}
      >
        <h2 style={{ display: "flex", margin: "1rem auto 0.5rem", fontSize: "2rem" }}>
          <img
            src="/cuaderno.png"
            alt="Lupa"
            style={{
              width: "30px",
              height: "30px",
              objectFit: "contain",
              marginRight: "0.5rem",
              marginTop: "0.5rem",
            }}
          />
          Emitir Orden de Merito
        </h2>
        <hr
          style={{
            width: "100%",
            border: "none",
            borderTop: "2px solid #1E2A1C",
            margin: "0.5rem 0rem 1.5rem 0rem",
            alignSelf: "stretch",
          }}
        />
        Completar criterios de busqueda (al menos uno) para emitir la orden de merito
        <BarraBusqueda onSubmit={manejarSubmit}>
          <label className="search-toolbar__field" htmlFor="filtro-codigo-orden-merito">
            Código
            <input
              id="filtro-codigo-orden-merito"
              className="search-toolbar__input"
              placeholder="Código del puesto"
              value={codigo}
              onChange={manejarCambioMayuscula(setCodigo)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-puesto-orden-merito">
            Puesto
            <input
              id="filtro-puesto-orden-merito"
              className="search-toolbar__input"
              placeholder="Nombre del puesto"
              value={puesto}
              onChange={manejarCambioMayuscula(setPuesto)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-empresa-orden-merito">
            Empresa
            <input
              id="filtro-empresa-orden-merito"
              className="search-toolbar__input"
              placeholder="Nombre de empresa"
              value={empresa}
              onChange={manejarCambioMayuscula(setEmpresa)}
            />
          </label>
        </BarraBusqueda>
        <div style={{ display: "flex", justifyContent: "center", marginTop: "0.5rem" }}>
          <Link href="/">
            <Boton texto="Cancelar" padding="10px 20px" type="button" />
          </Link>
        </div>
      </div>
    </div>
  );
}
