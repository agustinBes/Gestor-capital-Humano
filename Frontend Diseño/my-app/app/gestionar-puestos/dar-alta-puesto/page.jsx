"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Boton from "../../../componentes/boton";
import InputMayus from "../../../componentes/inputMayus";
import FeedbackMessage from "@/componentes/feedback-message";
import { backendRequest, getErrorMessage } from "@/lib/backend-api";
import { playAlertSmooth, preloadAlertAudio } from "@/componentes/alerta-auditiva";

const fieldErrorStyle = {
  margin: "0.35rem 0 0",
  color: "#B91C1C",
  fontSize: "0.875rem",
  fontWeight: 700,
};

const formInicial = {
  codigo: "",
  nombre: "",
  descripcion: "",
  empresa: "",
};

const filasIniciales = () => [
  { id: 1, competenciaId: "", ponderacion: "" },
  { id: 2, competenciaId: "", ponderacion: "" },
];

export default function AltaPuesto() {
  const [formData, setFormData] = useState(formInicial);
  const [competencias, setCompetencias] = useState([]);
  const [filas, setFilas] = useState(filasIniciales);
  const [siguienteFilaId, setSiguienteFilaId] = useState(3);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [errorCatalogo, setErrorCatalogo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [puestoCreado, setPuestoCreado] = useState(null);

  useEffect(() => {
    preloadAlertAudio();
    let activo = true;
    backendRequest("/gestionar-competencias/lista")
      .then((resultado) => {
        if (activo) setCompetencias(resultado);
      })
      .catch((errorSolicitud) => {
        if (activo) setErrorCatalogo(getErrorMessage(errorSolicitud));
      })
      .finally(() => {
        if (activo) setCargandoCatalogo(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const handleChange = (campo) => (event) => {
    setFormData((actual) => ({ ...actual, [campo]: event.target.value }));
    setErrores((actual) => ({ ...actual, [campo]: "" }));
    setError("");
  };

  const actualizarFila = (id, campo, valor) => {
    setFilas((actuales) =>
      actuales.map((fila) =>
        fila.id === id ? { ...fila, [campo]: valor } : fila
      )
    );
    setErrores((actuales) => ({ ...actuales, [`${campo}-${id}`]: "" }));
    setError("");
  };

  const agregarFila = () => {
    setErrores({});
    setFilas((actuales) => [
      ...actuales,
      { id: siguienteFilaId, competenciaId: "", ponderacion: "" },
    ]);
    setSiguienteFilaId((actual) => actual + 1);
  };

  const quitarFila = (id) => {
    setErrores({});
    setFilas((actuales) =>
      actuales.length > 2 ? actuales.filter((fila) => fila.id !== id) : actuales
    );
  };

  const crearPuesto = async (event) => {
    event.preventDefault();
    setError("");
    const nuevosErrores = {};

    if (!formData.codigo.trim()) {
      nuevosErrores.codigo = "Ingresá el código.";
    } else if (formData.codigo.length > 30) {
      nuevosErrores.codigo = "El código no puede superar 30 caracteres.";
    }
    if (!formData.nombre.trim()) {
      nuevosErrores.nombre = "Ingresá el nombre del puesto.";
    } else if (formData.nombre.length > 50) {
      nuevosErrores.nombre = "El nombre no puede superar 50 caracteres.";
    }
    if (formData.descripcion.trim().length < 30 || formData.descripcion.length > 300) {
      nuevosErrores.descripcion = "La descripción debe tener entre 30 y 300 caracteres.";
    }
    if (!formData.empresa.trim()) {
      nuevosErrores.empresa = "Ingresá la empresa.";
    } else if (formData.empresa.length > 50) {
      nuevosErrores.empresa = "La empresa no puede superar 50 caracteres.";
    }
    if (filas.length < 2 || filas.some((fila) => !fila.competenciaId)) {
      if (filas.length < 2) {
        nuevosErrores.competencias = "Se requieren al menos dos competencias.";
      }
      filas.filter((fila) => !fila.competenciaId).forEach((fila) => {
        nuevosErrores[`competencia-${fila.id}`] = "Seleccioná una competencia.";
      });
    }

    const idsCompetencia = filas.map((fila) => fila.competenciaId);
    filas.forEach((fila) => {
      if (
        fila.competenciaId &&
        idsCompetencia.filter((id) => id === fila.competenciaId).length > 1
      ) {
        nuevosErrores[`competencia-${fila.id}`] = "Cada competencia solo puede seleccionarse una vez.";
      }
    });

    const caracteristicas = {};
    for (const fila of filas) {
      const ponderacion = Number(fila.ponderacion);
      if (
        fila.ponderacion === "" ||
        !Number.isInteger(ponderacion) ||
        ponderacion < 0 ||
        ponderacion > 10
      ) {
        nuevosErrores[`ponderacion-${fila.id}`] = "Ingresá un entero entre 0 y 10.";
      } else if (fila.competenciaId) {
        caracteristicas[Number(fila.competenciaId)] = ponderacion;
      }
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      playAlertSmooth();
      return;
    }

    setGuardando(true);
    try {
      const resultado = await backendRequest("/puestos/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: formData.codigo.trim(),
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim(),
          empresa: formData.empresa.trim(),
          caracteristicas,
        }),
      });
      setPuestoCreado(resultado);
    } catch (errorSolicitud) {
      setError(getErrorMessage(errorSolicitud));
      playAlertSmooth();
    } finally {
      setGuardando(false);
    }
  };

  const reiniciar = () => {
    setFormData(formInicial);
    setFilas(filasIniciales());
    setSiguienteFilaId(3);
    setPuestoCreado(null);
    setError("");
    setErrores({});
  };

  const competenciasDisponibles = competencias.filter(
    (competencia) =>
      !filas.some((fila) => fila.competenciaId === String(competencia.id))
  );

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 1rem" }}>
      <section
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          border: "2px solid #1E2A1C",
          borderRadius: "8px",
          background: "#F5F5F5",
          padding: "1.5rem",
        }}
      >
        <h2 style={{ textAlign: "center", fontSize: "2rem" }}>Dar de alta puesto</h2>
        {cargandoCatalogo && <p role="status">Cargando competencias...</p>}
        {!cargandoCatalogo && competencias.length < 2 && !errorCatalogo && (
          <FeedbackMessage variant="warning">
            El backend debe devolver al menos dos competencias para crear un puesto.
          </FeedbackMessage>
        )}

        <form onSubmit={crearPuesto} noValidate>
          <ul className="form-field-list">
            <li>
              <InputMayus
                label="Código:"
                placeholder="Código"
                id="codigo-puesto"
                value={formData.codigo}
                onChange={handleChange("codigo")}
                ariaInvalid={Boolean(errores.codigo)}
                ariaDescribedby={errores.codigo ? "error-codigo-puesto" : undefined}
              />
              {errores.codigo && <p id="error-codigo-puesto" role="alert" style={fieldErrorStyle}>{errores.codigo}</p>}
            </li>
            <li>
              <InputMayus
                label="Nombre del puesto:"
                placeholder="Nombre"
                id="nombre-puesto"
                value={formData.nombre}
                onChange={handleChange("nombre")}
                ariaInvalid={Boolean(errores.nombre)}
                ariaDescribedby={errores.nombre ? "error-nombre-puesto" : undefined}
              />
              {errores.nombre && <p id="error-nombre-puesto" role="alert" style={fieldErrorStyle}>{errores.nombre}</p>}
            </li>
            <li>
              <label>
                Descripción:
                <textarea
                  id="descripcion-puesto"
                  placeholder="Descripción (30 a 300 caracteres)"
                  value={formData.descripcion}
                  onChange={(event) => {
                    setFormData((actual) => ({
                      ...actual,
                      descripcion: event.target.value,
                    }));
                    setErrores((actual) => ({ ...actual, descripcion: "" }));
                    setError("");
                  }}
                  minLength={30}
                  maxLength={300}
                  required
                  rows={4}
                  aria-invalid={Boolean(errores.descripcion)}
                  aria-describedby={errores.descripcion ? "error-descripcion-puesto" : undefined}
                  style={{
                    width: "100%",
                    padding: "0.55rem",
                    border: "1px solid #1E2A1C",
                    borderRadius: "4px",
                    background: "#E0E4D3",
                  }}
                />
                {errores.descripcion && <p id="error-descripcion-puesto" role="alert" style={fieldErrorStyle}>{errores.descripcion}</p>}
              </label>
            </li>
            <li>
              <InputMayus
                label="Empresa:"
                placeholder="Empresa"
                id="empresa-puesto"
                value={formData.empresa}
                onChange={handleChange("empresa")}
                ariaInvalid={Boolean(errores.empresa)}
                ariaDescribedby={errores.empresa ? "error-empresa-puesto" : undefined}
              />
              {errores.empresa && <p id="error-empresa-puesto" role="alert" style={fieldErrorStyle}>{errores.empresa}</p>}
            </li>
          </ul>

          <fieldset style={{ margin: "1.5rem 0", border: "1px solid #1E2A1C", padding: "1rem" }}>
            <legend>Competencias requeridas y ponderaciones</legend>
            {errores.competencias && <p role="alert" style={fieldErrorStyle}>{errores.competencias}</p>}
            <p style={{ marginBottom: "1rem" }}>
              Elegí al menos dos competencias y asigná a cada una una ponderación de 0 a 10.
            </p>
            <ul className="form-option-list">
              {filas.map((fila, index) => {
                const seleccionadasEnOtrasFilas = new Set(
                  filas
                    .filter(
                      (otraFila) =>
                        otraFila.id !== fila.id && otraFila.competenciaId
                    )
                    .map((otraFila) => otraFila.competenciaId)
                );

                return (
                  <li
                    key={fila.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 2fr) minmax(100px, 1fr) auto",
                      alignItems: "end",
                      gap: "0.75rem",
                    }}
                  >
                    <label>
                      Competencia {index + 1}
                      <select
                        id={`competencia-puesto-${fila.id}`}
                        aria-label={`Competencia de la fila ${index + 1}`}
                        value={fila.competenciaId}
                        onChange={(event) => actualizarFila(fila.id, "competenciaId", event.target.value)}
                        required
                        disabled={cargandoCatalogo || Boolean(errorCatalogo)}
                        aria-invalid={Boolean(errores[`competencia-${fila.id}`])}
                        aria-describedby={errores[`competencia-${fila.id}`] ? `error-competencia-puesto-${fila.id}` : undefined}
                        style={{
                          width: "100%",
                          padding: "0.55rem",
                          border: "1px solid #1E2A1C",
                          borderRadius: "4px",
                          background: "white",
                        }}
                      >
                        <option value="">Seleccioná una competencia</option>
                        {competencias.map((competencia) => (
                          <option
                            key={competencia.id}
                            value={String(competencia.id)}
                            disabled={seleccionadasEnOtrasFilas.has(String(competencia.id))}
                          >
                            {competencia.nombre}
                          </option>
                        ))}
                      </select>
                      {errores[`competencia-${fila.id}`] && (
                        <p id={`error-competencia-puesto-${fila.id}`} role="alert" style={fieldErrorStyle}>
                          {errores[`competencia-${fila.id}`]}
                        </p>
                      )}
                    </label>
                    <label>
                      Ponderación
                      <input
                        id={`ponderacion-puesto-${fila.id}`}
                        type="number"
                        aria-label={`Ponderación de la fila ${index + 1}`}
                        min="0"
                        max="10"
                        step="1"
                        value={fila.ponderacion}
                        onChange={(event) =>
                          actualizarFila(fila.id, "ponderacion", event.target.value)
                        }
                        required
                        aria-invalid={Boolean(errores[`ponderacion-${fila.id}`])}
                        aria-describedby={errores[`ponderacion-${fila.id}`] ? `error-ponderacion-puesto-${fila.id}` : undefined}
                        style={{
                          width: "100%",
                          padding: "0.55rem",
                          border: "1px solid #1E2A1C",
                          borderRadius: "4px",
                        }}
                      />
                      {errores[`ponderacion-${fila.id}`] && (
                        <p id={`error-ponderacion-puesto-${fila.id}`} role="alert" style={fieldErrorStyle}>
                          {errores[`ponderacion-${fila.id}`]}
                        </p>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={() => quitarFila(fila.id)}
                      disabled={filas.length <= 2}
                      aria-label={`Quitar fila ${index + 1}`}
                      style={{
                        padding: "0.5rem",
                        border: "1px solid #1E2A1C",
                        borderRadius: "4px",
                        background: filas.length <= 2 ? "#D5D8D0" : "#F5F5F5",
                        cursor: filas.length <= 2 ? "not-allowed" : "pointer",
                      }}
                    >
                      Quitar
                    </button>
                  </li>
                );
              })}
            </ul>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
              <button
                type="button"
                onClick={agregarFila}
                disabled={cargandoCatalogo || competenciasDisponibles.length === 0}
                style={{
                  padding: "0.6rem 0.9rem",
                  border: "1px solid #1E2A1C",
                  borderRadius: "4px",
                  background: competenciasDisponibles.length === 0 ? "#D5D8D0" : "#E0E4D3",
                  cursor: competenciasDisponibles.length === 0 ? "not-allowed" : "pointer",
                }}
              >
                Agregar competencia
              </button>
            </div>
          </fieldset>

          {errorCatalogo && (
            <FeedbackMessage variant="error">
              No se pudieron cargar las competencias: {errorCatalogo}
            </FeedbackMessage>
          )}
          {error && (
            <FeedbackMessage variant="error">
              No se pudo crear el puesto: {error}
            </FeedbackMessage>
          )}
          <div style={{ display: "flex", justifyContent: "center", gap: "1rem" }}>
            <Boton
              type="submit"
              texto={guardando ? "Guardando..." : "Aceptar"}
              disabled={
                guardando ||
                cargandoCatalogo ||
                Boolean(errorCatalogo) ||
                competencias.length < 2
              }
            />
            <Link href="/gestionar-puestos">
              <Boton texto="Cancelar" type="button" />
            </Link>
          </div>
        </form>
      </section>

      {puestoCreado && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "grid",
            placeItems: "center",
            zIndex: 1000,
          }}
        >
          <div style={{ background: "#f1f1f1", padding: "2rem", borderRadius: "4px" }}>
            <FeedbackMessage variant="success">
              Puesto creado desde el backend: {puestoCreado.codigo} — {puestoCreado.nombre}
            </FeedbackMessage>
            <div style={{ display: "flex", justifyContent: "center", gap: "1rem" }}>
              <Link href="/gestionar-puestos">
                <Boton texto="Volver a puestos" type="button" />
              </Link>
              <Boton texto="Crear otro" onClick={reiniciar} />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
