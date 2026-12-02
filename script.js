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
    nombreInput.reportValidity();
    nombreInput.focus();
    return;
  }

  if (rol === "admin") {
    if (codigoAdminInput.value === CODIGO_SECRETO) {
      usuarioActivo = { nombre, rol: "admin" };
      limpiarCamposAuth();
      await mostrarSeccion("panel-admin");
    } else {
      alert("Código incorrecto");
      codigoAdminInput.value = "";
      codigoAdminInput.focus();
    }
    return;
  }

  const modo = document.getElementById("modo-usuario").value;

  if (modo === "registro") {
    const idUrl = inputIdUrl.value.trim();

    if (!idUrl) {
      inputIdUrl.setCustomValidity("Debes agregar el enlace de tu INE para crear el usuario.");
      inputIdUrl.reportValidity();
      inputIdUrl.focus();
      alert("No puedes avanzar sin agregar el enlace de tu INE.");
      return;
    }

    // Verificar por separado si ya existe el nombre o la contraseña
    const { data: porNombre, error: errorNombre } = await supabaseClient
      .from("usuarios")
      .select("id")
      .eq("nombre", nombre)
      .limit(1);

    const { data: porPass, error: errorPass } = await supabaseClient
      .from("usuarios")
      .select("id")
      .eq("contrasena", pass)
      .limit(1);

    if (errorNombre || errorPass) {
      console.error("Error al verificar usuario existente:", errorNombre || errorPass);
      alert("No se pudo validar si el usuario ya existe.");
      return;
    }

    const mismoNombre = Boolean(porNombre && porNombre.length > 0);
    const mismaPass = Boolean(porPass && porPass.length > 0);

    if (mismoNombre || mismaPass) {
      if (mismoNombre && mismaPass) {
        alert("Ese usuario y contraseña ya existen. Intenta con otros datos.");
      } else if (mismoNombre) {
        alert("Ese nombre de usuario ya existe. Elige otro.");
      } else {
        alert("Esa contraseña ya está en uso. Elige otra.");
      }
      return;
    }

    const { error: errorInsert } = await supabaseClient
      .from("usuarios")
      .insert({
        nombre,
        contrasena: pass,
        identificacion_url: idUrl
      });

    if (errorInsert) {
      console.error("Error al registrar usuario:", errorInsert);
      alert("No se pudo crear el usuario en Supabase.");
      return;
    }

    usuarioActivo = { nombre, idUrl, rol: "usuario" };
    document.getElementById("user-name-display").innerText = nombre;
    limpiarCamposAuth();
    alert("Usuario creado correctamente.");
    await mostrarSeccion("panel-usuario");
  } else {
    // Iniciar sesión: solo valida usuario y contraseña
    const { data: usuariosEncontrados, error: errorLogin } = await supabaseClient
      .from("usuarios")
      .select("*")
      .eq("nombre", nombre)
      .eq("contrasena", pass)
      .limit(1);

    if (errorLogin) {
      console.error("Error al iniciar sesión:", errorLogin);
      alert("Error al consultar tus credenciales.");
      return;
    }

    if (!usuariosEncontrados || usuariosEncontrados.length === 0) {
      alert("Usuario o contraseña incorrectos.");
      passInput.value = "";
      return;
    }

    const cuenta = usuariosEncontrados[0];
    usuarioActivo = {
      nombre: cuenta.nombre,
      idUrl: cuenta.identificacion_url || "",
      rol: "usuario"
    };
    document.getElementById("user-name-display").innerText = cuenta.nombre;
    limpiarCamposAuth();
    await mostrarSeccion("panel-usuario");
  }
});

// publicación de propiedad
document.getElementById("form-propiedad").addEventListener("submit", async function (e) {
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

// vista de usuario tras un rechazo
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
  const precio = document.getElementById(`edit-precio-${id}`).value;
  const tipo = document.getElementById(`edit-tipo-${id}`).value;
  const contacto = document.getElementById(`edit-contacto-${id}`).value.trim();
  const comprobante = document.getElementById(`edit-comprobante-${id}`).value.trim();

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
        <form class="form-edicion" onsubmit="guardarModificacionRechazo(event, ${p.id})">
          <p><strong>Editar todos los campos:</strong></p>
          <label>Ubicación en Google Maps:</label>
          <input type="url" id="edit-maps-${p.id}" value="${p.mapas}" required>

          <label>Precio ($):</label>
          <input type="number" id="edit-precio-${p.id}" value="${p.precio}" required>

          <label>Tipo de operación:</label>
          <select id="edit-tipo-${p.id}">
            <option value="renta" ${p.tipo === "renta" ? "selected" : ""}>Poner en Renta</option>
            <option value="venta" ${p.tipo === "venta" ? "selected" : ""}>Poner en Venta</option>
          </select>

          <label>Número de teléfono de contacto:</label>
          <input type="text" id="edit-contacto-${p.id}" value="${p.contacto}" required>

          <label>Enlace a Comprobante de Propiedad:</label>
          <input type="url" id="edit-comprobante-${p.id}" value="${p.comprobante}" required>

          <div class="acciones-edicion">
            <button type="submit">Guardar y notificar al admin</button>
            <button type="button" class="btn-secundario" onclick="cancelarEdicionPropiedad()">Cancelar</button>
          </div>
        </form>
      `;
    }

    lista.innerHTML += `
      <div class="card">
        <p><strong>$${p.precio}</strong> <span class="estado-tag ${p.estado}">${p.estado}</span></p>
        <p><small>Tipo: ${p.tipo.toUpperCase()} | Teléfono: ${p.contacto}</small></p>
        <p><small><a href="${p.mapas}" target="_blank" rel="noopener noreferrer">Mapa</a> | <a href="${p.comprobante}" target="_blank" rel="noopener noreferrer">Comprobante</a></small></p>
        ${notaRechazo}
        ${formularioEdicion}
        <button onclick="eliminar(${p.id})" style="background:red; padding:5px; font-size:0.7rem; margin-top:10px;">Dar de baja</button>
      </div>
    `;
  });
}

// interfaz de un admin (vista)
function renderizarAdmin() {
  const lista = document.getElementById("lista-pendientes");
  lista.innerHTML = "";

  if (propiedades.length === 0) {
    lista.innerHTML = "<p>No hay propiedades registradas.</p>";
    return;
  }

  propiedades.forEach(p => {
    const avisoModificacion = p.modificadoRecientemente
      ? `<div class="aviso-modificado">
           <strong>Aviso:</strong> El propietario ya realizó modificaciones (${p.modificacionesCount} ${p.modificacionesCount === 1 ? "vez" : "veces"}) — Última: ${p.ultimaModificacion || "reciente"}.
         </div>`
      : "";

    const motivoActual = p.motivoRechazo
      ? `<p><small><strong>Último motivo de rechazo:</strong> ${p.motivoRechazo}</small></p>`
      : "";

    const bloqueIne = p.idUrlDueno
      ? `<p><strong>INE del usuario:</strong> <a href="${p.idUrlDueno}" target="_blank" rel="noopener noreferrer">Abrir enlace de INE</a></p>
         <div style="margin:8px 0;">
           <img src="${p.idUrlDueno}" alt="INE de ${p.dueno}" style="max-width:100%; max-height:180px; border-radius:6px; border:1px solid #ddd;" onerror="this.style.display='none';">
         </div>`
      : `<p style="color:#b21f2d;"><strong>INE del usuario:</strong> No registrada</p>`;

    lista.innerHTML += `
      <div class="card" style="background:#fff8e1; text-align:left;">
        <p><strong>Usuario:</strong> ${p.dueno} <span class="estado-tag ${p.estado}">${p.estado}</span></p>
        ${avisoModificacion}
        ${bloqueIne}
        <p><strong>Precio:</strong> $${p.precio} | <strong>Operación:</strong> ${p.tipo.toUpperCase()} | <strong>Teléfono:</strong> ${p.contacto}</p>
        <p><a href="${p.comprobante}" target="_blank" rel="noopener noreferrer">Ver Comprobante Propiedad</a></p>
        <p><a href="${p.mapas}" target="_blank" rel="noopener noreferrer">Ver Mapa</a></p>
        ${motivoActual}
        <hr>
        <button onclick="cambiarEstado(${p.id}, 'aprobado')">Aprobar</button>
        <button onclick="rechazarConMotivo(${p.id})" style="background: orange">Rechazar</button>
        <button onclick="eliminar(${p.id})" style="background:red">Eliminar</button>
      </div>
    `;
  });
}

// interfaz de la propiedades para el publico
function renderizarPublico() {
  const contenedor = document.getElementById("contenedor-propiedades");
  contenedor.innerHTML = "";

  const aprobadas = propiedades.filter(p => p.estado === "aprobado");
  if (aprobadas.length === 0) {
    contenedor.innerHTML = "<p>No hay propiedades disponibles por el momento.</p>";
    return;
  }

  aprobadas.forEach(p => {
    contenedor.innerHTML += `
      <div class="card">
        <h3>${p.tipo.toUpperCase()}</h3>
        <p>Precio: <strong>$${p.precio}</strong></p>
        <p>Teléfono: <strong>${p.contacto}</strong></p>
        <a href="${p.mapas}" target="_blank" rel="noopener noreferrer" class="btn-mapa">Ver Ubicación</a>
        <p><small>Vendedor: ${p.dueno}</small></p>
      </div>
    `;
  });
}

// acciones que puede realizar el admin
async function rechazarConMotivo(id) {
  const motivo = prompt("¿Por qué rechazas esta propiedad? (Esta retroalimentación la verá el propietario)");
  if (motivo && motivo.trim() !== "") {
    const { error } = await supabaseClient
      .from("propiedades")
      .update({
        estado: "rechazado",
        motivo_rechazo: motivo.trim(),
        modificado_recientemente: false
      })
      .eq("id", id);

    if (error) {
      console.error("Error al rechazar:", error);
      alert("No se pudo guardar el rechazo.");
      return;
    }

    await cargarPropiedades();
    renderizarAdmin();
  }
}

async function cambiarEstado(id, estado) {
  const payload = { estado };
  if (estado === "aprobado") {
    payload.motivo_rechazo = "";
    payload.modificado_recientemente = false;
  }

  const { error } = await supabaseClient
    .from("propiedades")
    .update(payload)
    .eq("id", id);

  if (error) {
    console.error("Error al cambiar estado:", error);
    alert("No se pudo actualizar el estado.");
    return;
  }

  await cargarPropiedades();
  renderizarAdmin();
}

async function eliminar(id) {
  if (confirm("¿Eliminar definitivamente?")) {
    const { error } = await supabaseClient
      .from("propiedades")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error al eliminar:", error);
      alert("No se pudo eliminar la propiedad.");
      return;
    }

    await cargarPropiedades();
    if (usuarioActivo && usuarioActivo.rol === "admin") {
      renderizarAdmin();
    } else if (usuarioActivo) {
      renderizarMisPropiedades();
    }
  }
}

// Arrancar la página
verificarRol();
mostrarSeccion("vista-publico");
