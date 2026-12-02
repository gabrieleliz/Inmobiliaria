// --- CONFIGURACIÓN DE SUPABASE ---
const SUPABASE_URL = "https://iytsfpyrjvxodpjuxoao.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_Em9ovsaHRn_iNuMBvCbc5Q_t6zxqUem";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Contraseña para modo administrador
const CODIGO_SECRETO = "554367";

// Estado en memoria sincronizado con Supabase
let propiedades = [];
let usuarioActivo = null;
let propiedadEditandoId = null;

// --- CARGA Y SINCRONIZACIÓN CON SUPABASE ---
async function cargarPropiedades() {
  const { data, error } = await supabaseClient
    .from("propiedades")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Error al cargar propiedades desde Supabase:", error);
    return;
  }

  propiedades = (data || []).map(normalizarPropiedad);
}

function normalizarPropiedad(row) {
  return {
    id: Number(row.id),
    dueno: row.dueno,
    idUrlDueno: row.id_url_dueno || "",
    mapas: row.mapas,
    comprobante: row.comprobante,
    precio: row.precio,
    tipo: row.tipo,
    contacto: row.contacto,
    estado: row.estado,
    motivoRechazo: row.motivo_rechazo || "",
    modificadoRecientemente: Boolean(row.modificado_recientemente),
    modificacionesCount: Number(row.modificaciones_count || 0),
    ultimaModificacion: row.ultima_modificacion || ""
  };
}

function aFilaSupabase(prop) {
  return {
    id: prop.id,
    dueno: prop.dueno,
    id_url_dueno: prop.idUrlDueno,
    mapas: prop.mapas,
    comprobante: prop.comprobante,
    precio: Number(prop.precio),
    tipo: prop.tipo,
    contacto: prop.contacto,
    estado: prop.estado,
    motivo_rechazo: prop.motivoRechazo || "",
    modificado_recientemente: Boolean(prop.modificadoRecientemente),
    modificaciones_count: Number(prop.modificacionesCount || 0),
    ultima_modificacion: prop.ultimaModificacion || ""
  };
}

// --- LIMPIEZA DE CONTRASEÑAS Y SESIÓN ---
function limpiarCamposAuth() {
  document.getElementById("pass").value = "";
  document.getElementById("codigo-admin").value = "";
  document.getElementById("identificacion-url").value = "";
  document.getElementById("identificacion-url").setCustomValidity("");
}

function cerrarSesion() {
  usuarioActivo = null;
  propiedadEditandoId = null;
  document.getElementById("form-auth").reset();
  limpiarCamposAuth();
  verificarRol();
  mostrarSeccion("vista-login");
}

// --- NAVEGACIÓN EN LA INTERFAZ ---
async function mostrarSeccion(id) {
  if (id !== "panel-usuario" && id !== "panel-admin") {
    limpiarCamposAuth();
  }

  document.querySelectorAll("section").forEach(s => s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  await cargarPropiedades();

  if (id === "vista-publico") renderizarPublico();
  if (id === "panel-usuario" && usuarioActivo) renderizarMisPropiedades();
  if (id === "panel-admin" && usuarioActivo) renderizarAdmin();
}

function verificarRol() {
  const rol = document.getElementById("rol-seleccionado").value;
  const campoAdmin = document.getElementById("campo-codigo-admin");
  const registroExtra = document.getElementById("registro-extra");
  const inputIdUrl = document.getElementById("identificacion-url");

  if (rol === "admin") {
    campoAdmin.classList.remove("hidden");
    registroExtra.classList.add("hidden");
    inputIdUrl.required = false;
    inputIdUrl.setCustomValidity("");
  } else {
    campoAdmin.classList.add("hidden");
    registroExtra.classList.remove("hidden");
    inputIdUrl.required = true;
  }
}

document.getElementById("identificacion-url").addEventListener("input", function () {
  this.setCustomValidity("");
});

// --- LOGIN / REGISTRO ---
document.getElementById("form-auth").addEventListener("submit", async function(e) {
  e.preventDefault();
  const rol = document.getElementById("rol-seleccionado").value;
  const nombre = document.getElementById("nombre").value.trim();
  const codigoAdminInput = document.getElementById("codigo-admin");
  const inputIdUrl = document.getElementById("identificacion-url");

  if (rol === "admin") {
    if (codigoAdminInput.value === CODIGO_SECRETO) {
      usuarioActivo = { nombre, rol: "admin" };
      limpiarCamposAuth();
      await mostrarSeccion("panel-admin");
    } else {
      alert("Código incorrecto");
      codigoAdminInput.value = "";
    }
  } else {
    const idUrl = inputIdUrl.value.trim();
    if (!idUrl) {
      inputIdUrl.setCustomValidity("Debes ingresar el enlace de tu INE para continuar.");
      inputIdUrl.reportValidity();
      inputIdUrl.focus();
      return;
    }
    inputIdUrl.setCustomValidity("");

    usuarioActivo = { nombre, idUrl, rol: "usuario" };
    document.getElementById("user-name-display").innerText = nombre;
    limpiarCamposAuth();
    await mostrarSeccion("panel-usuario");
  }
});

// --- PUBLICACIÓN DE PROPIEDAD ---
document.getElementById("form-propiedad").addEventListener("submit", async function(e) {
  e.preventDefault();
  if (!usuarioActivo) return;

  const nuevaProp = {
    id: Date.now(),
    dueno: usuarioActivo.nombre,
    idUrlDueno: usuarioActivo.idUrl || "",
    mapas: document.getElementById("maps-url").value.trim(),
    comprobante: document.getElementById("comprobante-url").value.trim(),
    precio: document.getElementById("precio").value,
    tipo: document.getElementById("tipo-operacion").value,
    contacto: document.getElementById("contacto").value.trim(),
    estado: "pendiente",
    motivoRechazo: "",
    modificadoRecientemente: false,
    modificacionesCount: 0,
    ultimaModificacion: ""
  };

  const { error } = await supabaseClient
    .from("propiedades")
    .insert(aFilaSupabase(nuevaProp));

  if (error) {
    console.error("Error al publicar:", error);
    alert("No se pudo guardar la propiedad en Supabase.");
    return;
  }

  await cargarPropiedades();
  renderizarMisPropiedades();
  this.reset();
  alert("Propiedad enviada. El administrador revisará tus enlaces.");
});

// --- VISTA USUARIO Y EDICIÓN TRAS RECHAZO ---
function abrirEditorPropiedad(id) {
  propiedadEditandoId = id;
  renderizarMisPropiedades();
}

function cancelarEdicionPropiedad() {
  propiedadEditandoId = null;
  renderizarMisPropiedades();
}

async function guardarModificacionRechazo(e, id) {
  e.preventDefault();
  const propActual = propiedades.find(p => p.id === id);
  if (!propActual || propActual.estado !== "rechazado") return;

  const maps = document.getElementById(`edit-maps-${id}`).value.trim();
  const precio = document.getElementById(`edit-precio-${id}`).value; const tipo = document.getElementById(`edit-tipo-${id}`).value;
  const contacto = document.getElementById(`edit-contacto-${id}`).value.trim(); const comprobante = document.getElementById(`edit-comprobante-${id}`).value.trim();

  const nuevoConteo = (propActual.modificacionesCount || 0) + 1;
  const fechaHora = new Date().toLocaleString("es-MX");

  const { error } = await supabaseClient
    .from("propiedades")
    .update({
      mapas: maps,
      precio: Number(precio),
      tipo: tipo,
      contacto: contacto,
      comprobante: comprobante,
      estado: "pendiente",
      modificado_recientemente: true,
      modificaciones_count: nuevoConteo,
      ultima_modificacion: fechaHora
    })
    .eq("id", id);

  if (error) {
    console.error("Error al actualizar propiedad:", error);
    alert("No se pudieron guardar las modificaciones.");
    return;
  }

  propiedadEditandoId = null;
  await cargarPropiedades();
  renderizarMisPropiedades();
  alert("Modificaciones guardadas. Se ha notificado al administrador para una nueva revisión.");
}

function renderizarMisPropiedades() {
  const lista = document.getElementById("mis-propiedades-lista");
  lista.innerHTML = "";

  const mias = propiedades.filter(p => p.dueno === usuarioActivo.nombre);
  if (mias.length === 0) {
    lista.innerHTML = "<p>Aún no has registrado propiedades.</p>";
    return;
  }

  mias.forEach(p => {
    const estaRechazada = p.estado === "rechazado";
    const estaEditando = estaRechazada && propiedadEditandoId === p.id;

    let notaRechazo = "";
    if (estaRechazada) {
      notaRechazo = `
        <div class="motivo-rechazo">
          <strong>Retroalimentación / Motivo de rechazo:</strong> ${p.motivoRechazo}
        </div>
        <button type="button" class="btn-modificar" onclick="abrirEditorPropiedad(${p.id})">
          Modificar propiedad según retroalimentación
        </button>
      `;
    }

    let formularioEdicion = "";
    if (estaEditando) {
      formularioEdicion = `
        <form
