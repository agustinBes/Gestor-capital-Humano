"use client";

import { useEffect, useState, type FormEvent } from "react";
import Boton from "../../componentes/boton";
import ConfirmarEliminacion from "@/componentes/confirmar-eliminacion";
import BotonCancelarOperacion from "@/componentes/boton-cancelar-operacion";
import BarraBusqueda from "@/componentes/barra-busqueda";
import Tabla from "../../componentes/tabla";
import FeedbackMessage from "@/componentes/feedback-message";
import { playAlertSmooth, preloadAlertAudio } from "@/componentes/alerta-auditiva";
import {
  backendRequest,
  DEFAULT_DELETE_CONSULTOR_ID,
  getErrorMessage,
  getBackendSuccessMessage,
  getSearchEmptyResultMessage,
  isPositiveLongIdentifier,
  type CompetenciaDto,
  type CompetenciaDtoCreate,
  type TipoCompetencia,
} from "@/lib/backend-api";

type FormularioCompetencia = CompetenciaDtoCreate;

const formularioVacio: FormularioCompetencia = {
  codigo: "",
  nombre: "",
  descripcion: "",
  tipo: "TECNICA",
};

const controlStyle = {
  width: "100%",
  padding: "0.6rem",
  border: "1px solid #667260",
  borderRadius: "4px",
};

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

type CampoFormularioCompetencia = "codigo" | "nombre" | "descripcion";
type ErroresFormularioCompetencia = Partial<Record<CampoFormularioCompetencia, string>>;

const overlayStyle = {
  position: "fixed" as const,
  inset: 0,
  zIndex: 1000,
  display: "grid",
  placeItems: "center",
  padding: "1rem",
  background: "rgba(0,0,0,0.5)",
};

export default function GestionarCompetencias() {
  const [competencias, setCompetencias] = useState<CompetenciaDto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroAplicado, setFiltroAplicado] = useState("");
  const [seleccionada, setSeleccionada] = useState<number | null>(null);
  const [competenciaAEliminar, setCompetenciaAEliminar] = useState<CompetenciaDto | null>(null);
  const [formulario, setFormulario] = useState(formularioVacio);
  const [idEdicion, setIdEdicion] = useState<number | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [consultaRealizada, setConsultaRealizada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [mensajeSinResultados, setMensajeSinResultados] = useState("");
  const [erroresFormulario, setErroresFormulario] = useState<ErroresFormularioCompetencia>({});

  useEffect(() => {
    preloadAlertAudio();
  }, []);

  const consultar = async (filtro = "") => {
    setConsultaRealizada(true);
    setCargando(true);
    setError("");
    setMensaje("");
    setMensajeSinResultados("");
    try {
      const path = filtro
        ? `/gestionar-competencias/buscar/${encodeURIComponent(filtro)}`
        : "/gestionar-competencias/lista";
      const resultado = await backendRequest<CompetenciaDto[]>(path);
      setCompetencias(resultado);
      setSeleccionada(null);
    } catch (errorSolicitud: unknown) {
      setCompetencias([]);
      setSeleccionada(null);
      const mensajeNoResultados = getSearchEmptyResultMessage(errorSolicitud);
      if (mensajeNoResultados) {
        setMensajeSinResultados(mensajeNoResultados);
      } else {
        setError(getErrorMessage(errorSolicitud));
      }
    } finally {
      setCargando(false);
    }
  };

  const buscar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filtro = busqueda.trim();
    setFiltroAplicado(filtro);
    try {
      await consultar(filtro);
    } finally {
      setBusqueda("");
    }
  };

  const refrescarConsulta = async () => {
    if (consultaRealizada) {
      await consultar(filtroAplicado);
      return;
    }

    setCompetencias([]);
    setSeleccionada(null);
  };

  const abrirAlta = () => {
    setFormulario(formularioVacio);
    setIdEdicion(null);
    setError("");
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const abrirEdicion = () => {
    const competencia = competencias.find((item) => item.id === seleccionada);
    if (!competencia) return;
    setFormulario({
      codigo: competencia.codigo,
      nombre: competencia.nombre,
      descripcion: competencia.descripcion,
      tipo: competencia.tipo,
    });
    setIdEdicion(competencia.id);
    setError("");
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMensaje("");
    const nuevosErrores: ErroresFormularioCompetencia = {};

    if (!formulario.codigo.trim()) {
      nuevosErrores.codigo = "Ingresá el código.";
    } else if (formulario.codigo.length > 30) {
      nuevosErrores.codigo = "El código no puede superar 30 caracteres.";
    }
    if (!formulario.nombre.trim()) {
      nuevosErrores.nombre = "Ingresá el nombre.";
    } else if (formulario.nombre.length > 50) {
      nuevosErrores.nombre = "El nombre no puede superar 50 caracteres.";
    }
    if (formulario.descripcion.trim().length < 30 || formulario.descripcion.length > 300) {
      nuevosErrores.descripcion = "La descripción debe tener entre 30 y 300 caracteres.";
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresFormulario(nuevosErrores);
      playAlertSmooth();
      return;
    }
    setErroresFormulario({});

    setGuardando(true);
    try {
      const body: CompetenciaDtoCreate = {
        ...formulario,
        codigo: formulario.codigo.trim(),
        nombre: formulario.nombre.trim(),
        descripcion: formulario.descripcion.trim(),
      };
      const path =
        idEdicion === null
          ? "/gestionar-competencias/new"
          : `/gestionar-competencias/update/${encodeURIComponent(String(idEdicion))}`;
      const resultado = await backendRequest<CompetenciaDto>(path, {
        method: idEdicion === null ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setModalAbierto(false);
      await refrescarConsulta();
      setMensaje(
        idEdicion === null
          ? `Competencia creada: ${resultado.nombre}.`
          : `Competencia actualizada: ${resultado.nombre}.`
      );
    } catch (errorSolicitud: unknown) {
      setError(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (competencia: CompetenciaDto) => {
    const idConsultorLimpio = DEFAULT_DELETE_CONSULTOR_ID;
    if (!isPositiveLongIdentifier(String(competencia.id)) || !isPositiveLongIdentifier(idConsultorLimpio)) {
      setError("Los IDs de competencia y consultor deben ser enteros positivos válidos.");
      return;
    }

    setError("");
    setMensaje("");
    setCargando(true);
    try {
      const respuesta = await backendRequest<unknown>(
        `/gestionar-competencias/delete/${encodeURIComponent(String(competencia.id))}/responsable/${encodeURIComponent(idConsultorLimpio)}`,
        { method: "DELETE" }
      );
      await refrescarConsulta();
      setMensaje(getBackendSuccessMessage(respuesta));
      setCompetenciaAEliminar(null);
    } catch (errorSolicitud: unknown) {
      setError(getErrorMessage(errorSolicitud));
    } finally {
      setCargando(false);
    }
  };

  const solicitarEliminacion = () => {
    const competencia = competencias.find((item) => item.id === seleccionada);
    if (!competencia) return;
    setError("");
    setMensaje("");
    setCompetenciaAEliminar(competencia);
  };

  const cambiarCampo = (campo: CampoFormularioCompetencia, valor: string) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor,
    }));
    setErroresFormulario((actual) => ({ ...actual, [campo]: "" }));
    setError("");
  };

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1.5rem",
        }}
      >
        <h1 style={{ textAlign: "center", fontSize: "2rem" }}>Gestionar competencias</h1>
        <BarraBusqueda onSubmit={buscar} disabled={cargando}>
          <label className="search-toolbar__field" htmlFor="filtro-competencia">
            Competencia
            <input
              id="filtro-competencia"
              className="search-toolbar__input"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Nombre o código"
            />
          </label>
        </BarraBusqueda>

        {cargando && <p role="status">Consultando competencias del backend...</p>}

        {consultaRealizada && (
          <Tabla
            columnas={["ID", "Código", "Nombre", "Tipo", "Descripción", "Factores asociados"]}
            datos={competencias.map((item) => [
              item.id,
              item.codigo,
              item.nombre,
              item.tipo,
              item.descripcion,
              item.factores.map((factor) => factor.nombre).join(", ") || "Sin factores",
            ])}
            onRowClick={(index) => setSeleccionada(competencias[index]?.id ?? null)}
            seleccionados={competencias.flatMap((item, index) =>
              item.id === seleccionada ? [index] : []
            )}
            mensajeVacio={
              !cargando && !error && competencias.length === 0
                ? mensajeSinResultados || "No hay competencias que coincidan con la búsqueda."
                : undefined
            }
          />
        )}
        {!consultaRealizada && (
          <FeedbackMessage variant="warning">
            Ingresá un nombre y seleccioná Buscar para ver competencias.
          </FeedbackMessage>
        )}
        {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
        {mensaje && <FeedbackMessage variant="success">{mensaje}</FeedbackMessage>}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0.75rem", marginTop: "1rem" }}>
          <Boton texto="Nueva competencia" onClick={abrirAlta} />
          <Boton texto="Modificar" onClick={abrirEdicion} disabled={seleccionada === null || cargando} />
          <Boton texto="Eliminar" onClick={solicitarEliminacion} disabled={seleccionada === null || cargando} />
          <BotonCancelarOperacion />
        </div>
      </section>

      {competenciaAEliminar && (
        <ConfirmarEliminacion
          tipoEntidad="competencia"
          nombre={competenciaAEliminar.nombre}
          error={error}
          cargando={cargando}
          onCancelar={() => {
            setCompetenciaAEliminar(null);
            setError("");
          }}
          onConfirmar={() => void eliminar(competenciaAEliminar)}
        />
      )}

      {modalAbierto && (
        <div role="dialog" aria-modal="true" aria-labelledby="titulo-form-competencia" style={overlayStyle}>
          <section style={{ width: "100%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto", background: "#F5F5F5", borderRadius: "8px", padding: "1.5rem" }}>
            <h2 id="titulo-form-competencia" style={{ textAlign: "center", fontSize: "1.5rem" }}>
              {idEdicion === null ? "Nueva competencia" : "Modificar competencia"}
            </h2>
            <form onSubmit={guardar} noValidate>
              <ul className="form-field-list">
                <li>
                  <label>
                    Código
                    <input
                      id="codigo-competencia"
                      value={formulario.codigo}
                      onChange={(event) => cambiarCampo("codigo", event.target.value)}
                      maxLength={30}
                      required
                      disabled={idEdicion !== null}
                      aria-invalid={Boolean(erroresFormulario.codigo)}
                      aria-describedby={erroresFormulario.codigo ? "error-codigo-competencia" : undefined}
                      style={controlStyle}
                    />
                    {erroresFormulario.codigo && (
                      <p id="error-codigo-competencia" role="alert" style={fieldErrorStyle}>
                        {erroresFormulario.codigo}
                      </p>
                    )}
                  </label>
                </li>
                <li>
                  <label>
                    Nombre
                    <input
                      id="nombre-competencia"
                      value={formulario.nombre}
                      onChange={(event) => cambiarCampo("nombre", event.target.value)}
                      maxLength={50}
                      required
                      aria-invalid={Boolean(erroresFormulario.nombre)}
                      aria-describedby={erroresFormulario.nombre ? "error-nombre-competencia" : undefined}
                      style={controlStyle}
                    />
                    {erroresFormulario.nombre && (
                      <p id="error-nombre-competencia" role="alert" style={fieldErrorStyle}>
                        {erroresFormulario.nombre}
                      </p>
                    )}
                  </label>
                </li>
                <li>
                  <label>
                    Descripción
                    <textarea
                      id="descripcion-competencia"
                      value={formulario.descripcion}
                      onChange={(event) => cambiarCampo("descripcion", event.target.value)}
                      minLength={30}
                      maxLength={300}
                      required
                      rows={4}
                      aria-invalid={Boolean(erroresFormulario.descripcion)}
                      aria-describedby={erroresFormulario.descripcion ? "error-descripcion-competencia" : undefined}
                      style={controlStyle}
                    />
                    {erroresFormulario.descripcion && (
                      <p id="error-descripcion-competencia" role="alert" style={fieldErrorStyle}>
                        {erroresFormulario.descripcion}
                      </p>
                    )}
                  </label>
                </li>
                <li>
                  <label>
                    Tipo
                    <select
                      value={formulario.tipo}
                      onChange={(event) =>
                        setFormulario((actual) => ({
                          ...actual,
                          tipo: event.target.value as TipoCompetencia,
                        }))
                      }
                      disabled={idEdicion !== null}
                      style={controlStyle}
                    >
                      <option value="TECNICA">Técnica</option>
                      <option value="ACTITUDINAL">Actitudinal</option>
                      <option value="GENERICA">Genérica</option>
                    </select>
                  </label>
                </li>
              </ul>
              {error && <FeedbackMessage variant="error">{error}</FeedbackMessage>}
              <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem" }}>
                <Boton texto={guardando ? "Guardando..." : "Guardar"} type="submit" disabled={guardando} />
                <Boton texto="Cancelar" type="button" onClick={() => setModalAbierto(false)} disabled={guardando} />
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
