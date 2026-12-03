"use client";
import { useState, useEffect } from "react";
import Boton from "../../../componentes/boton";
import Link from "next/link";
import InputMayus from "../../../componentes/inputMayus";
import FeedbackMessage from "@/componentes/feedback-message";
import { backendRequest, getErrorMessage } from "@/lib/backend-api";
import { playAlertSmooth, preloadAlertAudio } from '../../../componentes/alerta-auditiva';

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

export default function CompletarCuestionario() {
  const [competencia, setCompetencia] = useState("");
  const [factor, setFactor] = useState("");
  const [opcionRespuesta, setOpcionRespuesta] = useState("");
  const [factores, setFactores] = useState([]);
  const [opcionesRespuesta, setOpcionesRespuesta] = useState([]);
  const [ponderaciones, setPonderaciones] = useState({});
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [errorCatalogos, setErrorCatalogos] = useState("");

  const [formData, setFormData] = useState({
    nombrePregunta: "",
    pregunta: "",
    descripcion: "",
  });

  const [errores, setErrores] = useState({});
  const [errorSolicitud, setErrorSolicitud] = useState("");
  const [paddingArriba, setPaddingArriba] = useState("12rem");
  const [guardando, setGuardando] = useState(false);
  const [preguntaCreada, setPreguntaCreada] = useState(null);
  const competencias = Array.from(
    new Map(factores.map((item) => [item.competencia.id, item.competencia])).values()
  );
  const factoresDeCompetencia = factores.filter(
    (item) => String(item.competencia.id) === competencia
  );
  const respuestaSeleccionada = opcionesRespuesta.find(
    (item) => String(item.id) === opcionRespuesta
  );

  useEffect(() => {
    let activo = true;
    preloadAlertAudio();
    Promise.all([
      backendRequest("/factores/lista"),
      backendRequest("/opciones-de-respuesta/lista"),
    ])
      .then(([resultadoFactores, resultadoOpciones]) => {
        if (activo) {
          setFactores(resultadoFactores);
          setOpcionesRespuesta(resultadoOpciones);
        }
      })
      .catch((errorSolicitud) => {
        if (activo) setErrorCatalogos(getErrorMessage(errorSolicitud));
      })
      .finally(() => {
        if (activo) setCargandoCatalogos(false);
      });

    return () => {
      activo = false;
    };
  }, []);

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

  const handleChange = (campo) => (e) => {
    const valorEnMayusculas = e.target.value.toUpperCase();
    setFormData((prev) => ({
      ...prev,
      [campo]: valorEnMayusculas,
    }));
    setErrores((actuales) => ({ ...actuales, [campo]: "" }));
    setErrorSolicitud("");
  };

  const handleAceptar = async () => {
    const nuevosErrores = {};

    if (!competencia.trim()) {
      nuevosErrores.competencia = "Falta seleccionar Competencia.";
    }
    if (!factor.trim()) {
      nuevosErrores.factor = "Falta seleccionar Factor.";
    }
    if (!opcionRespuesta.trim()) {
      nuevosErrores.opcionRespuesta = "Falta seleccionar Opción de Respuesta.";
    }
    if (!formData.nombrePregunta.trim()) {
      nuevosErrores.nombrePregunta = "Falta ingresar Nombre de pregunta.";
    } else if (formData.nombrePregunta.length > 80) {
      nuevosErrores.nombrePregunta = "El nombre de pregunta no puede superar 80 caracteres.";
    }
    if (!formData.pregunta.trim()) {
      nuevosErrores.pregunta = "Falta ingresar Pregunta.";
    } else if (formData.pregunta.length > 150) {
      nuevosErrores.pregunta = "La pregunta no puede superar 150 caracteres.";
    }
    if (formData.descripcion.length > 300) {
      nuevosErrores.descripcion = "La descripción no puede superar 300 caracteres.";
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setErrorSolicitud("");
      playAlertSmooth();
      return;
    }

    if (!respuestaSeleccionada || respuestaSeleccionada.opciones.length < 2) {
      setErrores({
        opcionRespuesta: "La opción seleccionada no tiene las opciones requeridas por el backend.",
      });
      playAlertSmooth();
      return;
    }

    const valoresPonderacion = respuestaSeleccionada.opciones.map((opcion) =>
      Number(ponderaciones[opcion.fila])
    );
    respuestaSeleccionada.opciones.forEach((opcion, index) => {
      const valorIngresado = ponderaciones[opcion.fila];
      const valor = valoresPonderacion[index];
      if (
        valorIngresado === undefined ||
        valorIngresado.trim() === "" ||
        !Number.isInteger(valor) ||
        valor < 0
      ) {
        nuevosErrores[`ponderacion-${opcion.fila}`] =
          "Ingresá una ponderación entera no negativa.";
      }
    });
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      playAlertSmooth();
      return;
    }
    if (valoresPonderacion.reduce((total, valor) => total + valor, 0) !== 10) {
      setErrores({ ponderaciones: "La suma de las ponderaciones debe ser 10." });
      playAlertSmooth();
      return;
    }

    setErrores({});
    setErrorSolicitud("");
    setGuardando(true);
    try {
      const resultado = await backendRequest("/gestionar-preguntas/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idFactor: Number(factor),
          titulo: formData.nombrePregunta.trim(),
          pregunta: formData.pregunta.trim(),
          descripcion: formData.descripcion.trim(),
          id_opcionRespuesta: Number(opcionRespuesta),
          ponderaciones: valoresPonderacion,
        }),
      });
      setPreguntaCreada(resultado);
    } catch (errorSolicitud) {
      setErrorSolicitud(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardando(false);
    }
  };

  const limpiarFormulario = () => {
    setCompetencia("");
    setFactor("");
    setOpcionRespuesta("");
    setPonderaciones({});
    setFormData({ nombrePregunta: "", pregunta: "", descripcion: "" });
    setErrores({});
    setErrorSolicitud("");
    setPreguntaCreada(null);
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
          Dar de alta pregunta <br />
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

        <div id="formulario">
          <form onSubmit={(e) => e.preventDefault()}>
            <ul className="form-field-list">
              <li>
                <label htmlFor="competencia">Competencia:</label>
                <select
                  id="competencia"
                    value={competencia}
                    onChange={(event) => {
                      setCompetencia(event.target.value);
                      setFactor("");
                      setErrores((actuales) => ({
                        ...actuales,
                        competencia: "",
                        factor: "",
                      }));
                      setErrorSolicitud("");
                    }}
                    required
                    aria-invalid={Boolean(errores.competencia)}
                    aria-describedby={errores.competencia ? "error-competencia" : undefined}
                  >
                    <option value="">Seleccionar competencia</option>
                    {competencias.map((item) => (
                      <option key={item.id} value={item.id}>{item.nombre}</option>
                    ))}
                </select>
                {errores.competencia && <p id="error-competencia" role="alert" style={fieldErrorStyle}>{errores.competencia}</p>}
              </li>
              <li>
                <label htmlFor="factor">Factor:</label>
                <select
                  id="factor"
                    value={factor}
                    onChange={(event) => {
                      setFactor(event.target.value);
                      setErrores((actuales) => ({ ...actuales, factor: "" }));
                      setErrorSolicitud("");
                    }}
                    required
                    disabled={!competencia}
                    aria-invalid={Boolean(errores.factor)}
                    aria-describedby={errores.factor ? "error-factor" : undefined}
                  >
                    <option value="">Seleccionar factor</option>
                    {factoresDeCompetencia.map((item) => (
                      <option key={item.id} value={item.id}>{item.nombre}</option>
                    ))}
                </select>
                {errores.factor && <p id="error-factor" role="alert" style={fieldErrorStyle}>{errores.factor}</p>}
              </li>
              <li>
                <label htmlFor="opcion-respuesta">Opción de respuesta:</label>
                <select
                  id="opcion-respuesta"
                    value={opcionRespuesta}
                    onChange={(event) => {
                      setOpcionRespuesta(event.target.value);
                      setPonderaciones({});
                      setErrores((actuales) => ({
                        ...actuales,
                        opcionRespuesta: "",
                        ponderaciones: "",
                      }));
                      setErrorSolicitud("");
                    }}
                    required
                    aria-invalid={Boolean(errores.opcionRespuesta)}
                    aria-describedby={errores.opcionRespuesta ? "error-opcion-respuesta" : undefined}
                  >
                    <option value="">Seleccionar opciones</option>
                    {opcionesRespuesta.map((item) => (
                      <option key={item.id} value={item.id}>{item.nombre}</option>
                    ))}
                </select>
                {errores.opcionRespuesta && <p id="error-opcion-respuesta" role="alert" style={fieldErrorStyle}>{errores.opcionRespuesta}</p>}
              </li>
              <li>
                <InputMayus
                  label="Nombre de pregunta:   "
                  placeholder="Nombre de pregunta"
                  value={formData.nombrePregunta}
                  onChange={handleChange("nombrePregunta")}
                  id="nombre-pregunta"
                  ariaInvalid={Boolean(errores.nombrePregunta)}
                  ariaDescribedby={errores.nombrePregunta ? "error-nombre-pregunta" : undefined}
                />
                {errores.nombrePregunta && <p id="error-nombre-pregunta" role="alert" style={fieldErrorStyle}>{errores.nombrePregunta}</p>}
              </li>
              <li>
                <label htmlFor="pregunta">Pregunta:</label>
                <textarea
                  id="pregunta"
                    placeholder="Pregunta"
                    value={formData.pregunta}
                    onChange={(event) => {
                      setFormData((actual) => ({
                        ...actual,
                        pregunta: event.target.value,
                      }));
                      setErrores((actuales) => ({ ...actuales, pregunta: "" }));
                      setErrorSolicitud("");
                    }}
                    maxLength={150}
                    required
                    aria-invalid={Boolean(errores.pregunta)}
                    aria-describedby={errores.pregunta ? "error-pregunta" : undefined}
                    rows={3}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #1E2A1C",
                      borderRadius: "4px",
                      background: "#E0E4D3",
                    }}
                  />
                {errores.pregunta && <p id="error-pregunta" role="alert" style={fieldErrorStyle}>{errores.pregunta}</p>}
              </li>
              <li>
                <label htmlFor="descripcion">Descripción (opcional):</label>
                <textarea
                  id="descripcion"
                    placeholder="Descripción (hasta 300 caracteres)"
                    value={formData.descripcion}
                    onChange={(event) => {
                      setFormData((actual) => ({
                        ...actual,
                        descripcion: event.target.value,
                      }));
                      setErrores((actuales) => ({ ...actuales, descripcion: "" }));
                      setErrorSolicitud("");
                    }}
                    maxLength={300}
                    rows={3}
                    aria-invalid={Boolean(errores.descripcion)}
                    aria-describedby={errores.descripcion ? "error-descripcion" : undefined}
                    style={{
                      width: "100%",
                      padding: "0.55rem",
                      border: "1px solid #1E2A1C",
                      borderRadius: "4px",
                      background: "#E0E4D3",
                    }}
                  />
                {errores.descripcion && <p id="error-descripcion" role="alert" style={fieldErrorStyle}>{errores.descripcion}</p>}
              </li>
            </ul>
            {respuestaSeleccionada?.opciones.length > 0 && (
              <div style={{ marginTop: "1rem", width: "100%" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th scope="col" style={{ padding: "0.65rem", border: "1px solid #1D4ED8", background: "#1D4ED8", color: "#FFFFFF", textAlign: "left" }}>
                        Descripción de la opción
                      </th>
                      <th scope="col" style={{ padding: "0.65rem", border: "1px solid #1D4ED8", background: "#1D4ED8", color: "#FFFFFF", textAlign: "left" }}>
                        Ponderación
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {respuestaSeleccionada.opciones.map((opcion) => {
                        const errorPonderacion = errores[`ponderacion-${opcion.fila}`];
                        return (
                          <tr key={opcion.fila}>
                            <td style={{ padding: "0.65rem", border: "1px solid #A8B39F" }}>
                              {opcion.descripcion}
                            </td>
                            <td style={{ padding: "0.65rem", border: "1px solid #A8B39F" }}>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`Ponderación para ${opcion.descripcion}`}
                                value={ponderaciones[opcion.fila] ?? ""}
                                onChange={(event) => {
                                  setPonderaciones((actuales) => ({
                                    ...actuales,
                                    [opcion.fila]: event.target.value,
                                  }));
                                  setErrores((actuales) => ({
                                    ...actuales,
                                    [`ponderacion-${opcion.fila}`]: "",
                                    ponderaciones: "",
                                  }));
                                  setErrorSolicitud("");
                                }}
                                required
                                aria-invalid={Boolean(errorPonderacion || errores.ponderaciones)}
                                aria-describedby={
                                  errorPonderacion
                                    ? `error-ponderacion-${opcion.fila}`
                                    : errores.ponderaciones
                                      ? "error-ponderaciones"
                                      : undefined
                                }
                                style={{ boxSizing: "border-box", width: "100%", padding: "0.55rem" }}
                              />
                              {errorPonderacion && (
                                <p id={`error-ponderacion-${opcion.fila}`} role="alert" style={fieldErrorStyle}>
                                  {errorPonderacion}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                {errores.ponderaciones && (
                  <p id="error-ponderaciones" role="alert" style={fieldErrorStyle}>
                    {errores.ponderaciones}
                  </p>
                )}
              </div>
            )}
          </form>

          {/* Tres botones */}
          <div
            style={{
              display: "flex",
              gap: "30px",
              textAlign: "center",
              margin: "1rem 0",
              justifyContent: "center",
            }}
          >
            <Boton
              type="button"
              texto="Generar con IA"
              onClick={() => alert("CU no implementado")}
              padding="10px 20px"
            />
            <Boton
              type="button"
              texto="Aceptar"
              onClick={() => void handleAceptar()}
              disabled={guardando || cargandoCatalogos || Boolean(errorCatalogos)}
              padding="10px 20px"
            />
            <Link href="/gestionar-preguntas">
              <Boton texto="Cancelar" padding="10px 20px" />
            </Link>
          </div>

          {cargandoCatalogos && <p role="status">Cargando opciones desde el backend...</p>}
          {errorCatalogos && (
            <FeedbackMessage variant="error">
              No se pudieron cargar las opciones: {errorCatalogos}
            </FeedbackMessage>
          )}
          {preguntaCreada && (
            <FeedbackMessage variant="success">
              Pregunta creada desde el backend: {preguntaCreada.nombre}
              <Boton texto="Crear otra" onClick={limpiarFormulario} />
            </FeedbackMessage>
          )}

          {errorSolicitud && (
            <FeedbackMessage variant="error">
              No se pudo crear la pregunta: {errorSolicitud}
            </FeedbackMessage>
          )}
        </div>
      </div>

    </div>
  );
}
