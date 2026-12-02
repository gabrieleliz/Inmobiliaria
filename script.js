// base de datos SUPABASE
const SUPABASE_URL = "https://iytsfpyrjvxodpjuxoao.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Em9ovsaHRn_iNuMBvCbc5Q_t6zxqUem";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// contraseña para modo administrador
const CODIGO_SECRETO = "554367";

// sincronización con Supabase
let propiedades = [];
let usuarioActivo = null;
let propiedadEditandoId = null;

// carga y sinccronización con SUPABASE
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

// quitar contraseñas cada cierre de sesión del usuario
function limpiarCamposAuth() {
  document.getElementById("pass").value = "";
  document.getElementById("codigo-admin").value = "";
  document.getElementById("identificacion-url").value = "";
  document.getElementById("identificacion-url").setCustomValidity("");
  document.getElementById("nombre").setCustomValidity("");
}

function cerrarSesion() {
  usuarioActivo = null;
  propiedadEditandoId = null;
  document.getElementById("form-auth").reset();
  limpiarCamposAuth();
  verificarRol();
  mostrarSeccion("vista-login");
}

// interfza segun el rol (usuario/administrador)
async function mostrarSeccion(id) {
  if (id !== "panel-usuario" && id !== "panel-admin") {
    limpiarCamposAuth();
  }

  document.querySelectorAll("section").forEach(s => s.classList.add("hidden"));
  const destino = document.getElementById(id);
  if (destino) destino.classList.remove("hidden");

  try {
    await cargarPropiedades();
  } catch (err) {
    console.error("Error al sincronizar con Supabase:", err);
  }

  if (id === "vista-publico") renderizarPublico();
  if (id === "panel-usuario" && usuarioActivo) renderizarMisPropiedades();
  if (id === "panel-admin" && usuarioActivo) renderizarAdmin();
}

function verificarRol() {
  const rol = document.getElementById("rol-seleccionado").value;
  const campoAdmin = document.getElementById("campo-codigo-admin");
  const codigoAdminInput = document.getElementById("codigo-admin");
  const modoUsuarioContainer = document.getElementById("modo-usuario-container");
  const campoPassUsuario = document.getElementById("campo-pass-usuario");
  const nombreInput = document.getElementById("nombre");
  const passInput = document.getElementById("pass");
  const registroExtra = document.getElementById("registro-extra");
  const inputIdUrl = document.getElementById("identificacion-url");
  const btnSubmit = document.getElementById("btn-submit-auth");

  nombreInput.required = true;

  if (rol === "admin") {
    campoAdmin.classList.remove("hidden");
    modoUsuarioContainer.classList.add("hidden");
    campoPassUsuario.classList.add("hidden");
    registroExtra.classList.add("hidden");

    codigoAdminInput.required = true;
    passInput.required = false;
    passInput.value = "";
    inputIdUrl.required = false;
    inputIdUrl.setCustomValidity("");
    btnSubmit.innerText = "Entrar al Panel";
  } else {
    campoAdmin.classList.add("hidden");
    modoUsuarioContainer.classList.remove("hidden");
    campoPassUsuario.classList.remove("hidden");

    codigoAdminInput.required = false;
    codigoAdminInput.value = "";
    passInput.required = true;
    verificarModoUsuario();
  }
}

function verificarModoUsuario() {
  const rol = document.getElementById("rol-seleccionado").value;
  if (rol !== "usuario") return;

  const modo = document.getElementById("modo-usuario").value;
  const registroExtra = document.getElementById("registro-extra");
  const inputIdUrl = document.getElementById("identificacion-url");
  const btnSubmit = document.getElementById("btn-submit-auth");

  if (modo === "registro") {
    registroExtra.classList.remove("hidden");
    inputIdUrl.required = true;
    btnSubmit.innerText = "Crear usuario y entrar";
  } else {
    registroExtra.classList.add("hidden");
    inputIdUrl.required = false;
    inputIdUrl.value = "";
    inputIdUrl.setCustomValidity("");
    btnSubmit.innerText = "Iniciar sesión";
  }
}

document.getElementById("identificacion-url").addEventListener("input", function () {
  this.setCustomValidity("");
});

document.getElementById("nombre").addEventListener("input", function () {
  this.setCustomValidity("");
});

// creación de usuario y admin 
document.getElementById("form-auth").addEventListener("submit", async function (e) {
  e.preventDefault();

  const rol = document.getElementById("rol-seleccionado").value;
  const nombreInput = document.getElementById("nombre");
  const passInput = document.getElementById("pass");
  const nombre = nombreInput.value.trim();
  const pass = passInput.value;
  const codigoAdminInput = document.getElementById("codigo-admin");
  const inputIdUrl = document.getElementById("identificacion-url");

if (!nombre) {
    nombreInput.setCustomValidity("Debes ingresar tu nombre.");
    nombreInput.
