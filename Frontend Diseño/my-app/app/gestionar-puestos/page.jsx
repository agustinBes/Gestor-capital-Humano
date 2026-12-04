"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Boton from "../../componentes/boton";
import BotonCancelarOperacion from "@/componentes/boton-cancelar-operacion";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Link from "next/dist/client/link";

export default function CompletarCuestionario() {
  const router = useRouter();

  const [codigo, setCodigo] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [nombrePuesto, setNombrePuesto] = useState("");

  const [paddingArriba, setPaddingArriba] = useState("12rem");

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

  const handleSubmit = (e) => {
    e.preventDefault();

    const hayAlMenosUnDato =
      codigo.trim() !== "" ||
      empresa.trim() !== "" ||
      nombrePuesto.trim() !== "";

    if (!hayAlMenosUnDato) {
      alert("Por favor, ingrese al menos un dato en alguno de los campos para buscar.");
      return;
    }

    const parametros = {
      codigo: codigo.trim(),
      empresa: empresa.trim(),
      puesto: nombrePuesto.trim(),
    };
    const params = new URLSearchParams();
    if (parametros.codigo) params.set("codigo", parametros.codigo);
    if (parametros.empresa) params.set("empresa", parametros.empresa);
    if (parametros.puesto) params.set("puesto", parametros.puesto);

    const queryString = params.toString();
    setCodigo("");
    setEmpresa("");
    setNombrePuesto("");
    router.push(queryString ? `/gestionar-puestos/dos/?${queryString}` : "/gestionar-puestos/dos/");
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
          Gestionar Puestos <br />
        </h2>
        <hr
          style={{
            width: "100%",
            border: "none",
            borderTop: "2px solid #1E2A1C",
            margin: "0.5rem 0rem 1.5rem  0rem",
            alignSelf: "stretch",
          }}
        />
        <BarraBusqueda onSubmit={handleSubmit}>
          <label className="search-toolbar__field" htmlFor="filtro-codigo-puesto">
            Código
            <input
              id="filtro-codigo-puesto"
              className="search-toolbar__input"
              placeholder="Código del puesto"
              value={codigo}
              onChange={(event) => setCodigo(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-empresa-puesto">
            Empresa
            <input
              id="filtro-empresa-puesto"
              className="search-toolbar__input"
              placeholder="Nombre de empresa"
              value={empresa}
              onChange={(event) => setEmpresa(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-nombre-puesto">
            Puesto
            <input
              id="filtro-nombre-puesto"
              className="search-toolbar__input"
              placeholder="Nombre del puesto"
              value={nombrePuesto}
              onChange={(event) => setNombrePuesto(event.target.value)}
            />
          </label>
        </BarraBusqueda>
        <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <BotonCancelarOperacion />

          <Link href="/gestionar-puestos/dar-alta-puesto">
            <Boton texto="Nuevo puesto" padding="10px 20px" />
          </Link>
        </div>
      </div>
    </div>
  );
}
