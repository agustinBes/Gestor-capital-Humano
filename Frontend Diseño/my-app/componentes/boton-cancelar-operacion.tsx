"use client";

import { useRouter } from "next/navigation";
import Boton2 from "@/componentes/boton2";
import { cancelPendingBackendRequests } from "@/lib/backend-api";

export default function BotonCancelarOperacion() {
  const router = useRouter();

  const cancelar = () => {
    cancelPendingBackendRequests();
    router.replace("/");
  };

  return (
    <Boton2 texto="Salir" color="#B91C1C" onClick={cancelar} />
  );
}
