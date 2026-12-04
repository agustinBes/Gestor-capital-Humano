"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Boton from "../../componentes/boton";
import Boton2 from "../../componentes/boton2";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Tabla from "../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import {
  backendRequest,
  getErrorMessage,
  getSearchEmptyResultMessage,
  isPositiveLongIdentifier,
  type CandidatoDto,
} from "@/lib/backend-api";

export default function EvaluarCandidato() {
  const router = useRouter();
  const [numero, setNumero] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [candidatos, setCandidatos] = useState<CandidatoDto[]>([]);
  const [aEvaluar, setAEvaluar] = useState<CandidatoDto[]>([]);
  const [eliminados, setEliminados] = useState<number[]>([]);
  const [seleccionados, setSeleccionados] = useState<number[]>([]);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mensajeSinResultados, setMensajeSinResultados] = useState("");

  const buscarCandidatos = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const idCandidato = numero.trim();
    if (idCandidato && !isPositiveLongIdentifier(idCandidato)) {
      setError("El ID del candidato debe ser un entero positivo dentro del rango Long.");
      setCandidatos([]);
      setSeleccionados([]);
      setBusquedaRealizada(false);
      setNumero("");
      setNombre("");
      setApellido("");
      return;
    }

    const parametros = new URLSearchParams();
    if (idCandidato) parametros.set("id", idCandidato);
    if (nombre.trim()) parametros.set("nombre", nombre.trim());
    if (apellido.trim()) parametros.set("apellido", apellido.trim());

    setCargando(true);
    setError("");
    setMensajeSinResultados("");
    setBusquedaRealizada(true);
    try {
      const query = parametros.toString();
      const resultado = await backendRequest<CandidatoDto[]>(
        query ? `/gestionar-candidatos/buscar?${query}` : "/gestionar-candidatos/lista"
      );
      setCandidatos(resultado);
      setSeleccionados([]);
    } catch (errorBusqueda: unknown) {
      setCandidatos([]);
      const mensajeNoResultados = getSearchEmptyResultMessage(errorBusqueda);
      if (mensajeNoResultados) {
        setMensajeSinResultados(mensajeNoResultados);
      } else {
        setError(getErrorMessage(errorBusqueda));
      }
    } finally {
      setCargando(false);
      setNumero("");
      setNombre("");
      setApellido("");
    }
  };

  const seleccionarFila = (index: number) => {
    const candidatoId = candidatos[index]?.id;
    if (candidatoId === undefined) return;
    setSeleccionados((actuales) =>
      actuales.includes(candidatoId)
        ? actuales.filter((id) => id !== candidatoId)
        : [...actuales, candidatoId]
    );
  };

  const seleccionarCandidatoAEvaluar = (index: number) => {
    const candidatoId = aEvaluar[index]?.id;
    if (candidatoId === undefined) return;
    setEliminados((actuales) =>
      actuales.includes(candidatoId)
        ? actuales.filter((id) => id !== candidatoId)
        : [...actuales, candidatoId]
    );
  };

  const agregarSeleccionados = () => {
    const nuevos = candidatos.filter(
      (candidato) =>
        seleccionados.includes(candidato.id) &&
        !aEvaluar.some((existente) => existente.id === candidato.id)
    );
    setAEvaluar((actuales) => [...actuales, ...nuevos]);
  };
  const agregarTodos = () => {
    const nuevos = candidatos.filter(
      (candidato) =>
        !aEvaluar.some((existente) => existente.id === candidato.id)
    );
    setAEvaluar((actuales) => [...actuales, ...nuevos]);
  }

  const eliminarSeleccionados = () => {
    setAEvaluar((actuales) =>
      actuales.filter((candidato) => !eliminados.includes(candidato.id))
    );
    setEliminados([]);
  };

  
  const continuar = () => {
    const parametros = new URLSearchParams();
    aEvaluar.forEach((candidato) => parametros.append("candidatos", String(candidato.id)));
    router.push(`/evaluar-candidato/evaluar-candidato-pagina2?${parametros.toString()}`);
  };

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1rem",
        }}
      >
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>Búsqueda de candidatos</h2>
        <BarraBusqueda onSubmit={buscarCandidatos} disabled={cargando}>
          <label className="search-toolbar__field" htmlFor="filtro-numero-candidato">
            Nro. de candidato
            <input
              id="filtro-numero-candidato"
              className="search-toolbar__input"
              placeholder="ID del candidato"
              type="number"
              min={1}
              step={1}
              value={numero}
              onChange={(event) => setNumero(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-nombre-candidato">
            Nombre
            <input
              id="filtro-nombre-candidato"
              className="search-toolbar__input"
              placeholder="Nombre"
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
            />
          </label>
          <label className="search-toolbar__field" htmlFor="filtro-apellido-candidato">
            Apellido
            <input
              id="filtro-apellido-candidato"
              className="search-toolbar__input"
              placeholder="Apellido"
              value={apellido}
              onChange={(event) => setApellido(event.target.value)}
            />
          </label>
        </BarraBusqueda>

        {cargando && <p role="status">Consultando candidatos en el backend...</p>}
        {error && (
          <FeedbackMessage variant="error">
            No se pudieron cargar los candidatos: {error}
          </FeedbackMessage>
        )}
        {busquedaRealizada && !cargando && !error && (
          <>
            <h3>Candidatos encontrados</h3>
            <Tabla
              columnas={["Nro. de candidato", "Nombre", "Apellido"]}
              datos={candidatos.map((candidato) => [
                candidato.id,
                candidato.nombre,
                candidato.apellido,
              ])}
              onRowClick={seleccionarFila}
              seleccionados={candidatos.flatMap((candidato, index) =>
                seleccionados.includes(candidato.id) ? [index] : []
              )}
              mensajeVacio={
                candidatos.length === 0
                  ? mensajeSinResultados || "No hay candidatos para esos filtros."
                  : undefined
              }
            />
            <div style={{ display: "flex",flexDirection: "row", justifyContent: "center", gap: "1rem", margin: "1rem" }}>
              <Boton2
                color="#5297ff"
                texto="Agregar seleccionados"
                onClick={agregarSeleccionados}
                disabled={seleccionados.length === 0}
              />
         <Boton2
              color= "#a647ff"
                texto="Agregar Todos"
                onClick={agregarTodos}
                disabled={false}
              />
            </div>
          </>
        )}

        <h3>Candidatos a evaluar</h3>
        <Tabla
          columnas={["Nro. de candidato", "Nombre", "Apellido"]}
          datos={aEvaluar.map((candidato) => [
            candidato.id,
            candidato.nombre,
            candidato.apellido,
          ])}
          onRowClick={seleccionarCandidatoAEvaluar}
          seleccionados={aEvaluar.flatMap((candidato, index) =>
            eliminados.includes(candidato.id) ? [index] : []
          )}
        />
        <div style={{display:aEvaluar.length === 0 ? "none" : "flex",flexDirection: "row", justifyContent: "center", margin: "1rem", gap: "1rem"}}>
        <div style={{ display: "flex",flexDirection: "row", justifyContent: "center", margin: "1rem",gap: "1rem" }}>
          <Boton2
            color="#ff4757"
            texto="Eliminar"
            onClick={eliminarSeleccionados}
            disabled={eliminados.length === 0}
          />
          <Boton
            texto="Siguiente"
            onClick={continuar}
            disabled={aEvaluar.length === 0}
          />
        
        </div>
        </div>
      </section>
    </main>
  );
}
