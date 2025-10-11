// Credenciales "quemadas" para pruebas
const DEMO_USER = "medico.demo@ips.local";
const DEMO_PASS = "123456";
// Puedes cambiar el rol para probar la visibilidad de módulos
const DEMO_ROLE = "medico"; // medico | enfermero | admin

const qs = (s, r=document) => r.querySelector(s);
const frm = qs("#frmLogin");
const userInput = qs("#user");
const passInput = qs("#pass");
const msg = qs("#msg");

qs("#togglePwd").addEventListener("click", () => {
  const t = passInput.type === "password" ? "text" : "password";
  passInput.type = t;
});

qs("#btnLlenar").addEventListener("click", () => {
  userInput.value = DEMO_USER;
  passInput.value = DEMO_PASS;
  userInput.focus();
});

frm.addEventListener("submit", (e) => {
  e.preventDefault();
  const u = userInput.value.trim();
  const p = passInput.value;

  if (!u || !p) {
    return showErr("Ingresa usuario y contraseña.");
  }

  // Validación "quemada"
  if (u === DEMO_USER && p === DEMO_PASS) {
    // Simular login: guardar un "token" y el rol
    const session = {
      token: "demo-token-" + Date.now(),
      user: u,
      role: DEMO_ROLE
    };
    localStorage.setItem("session", JSON.stringify(session));

    showOk("Ingreso exitoso. Redirigiendo…");
    setTimeout(() => {
      // Llevar al menú principal
      window.location.href = "./menu-principal.html";
    }, 500);
  } else {
    showErr("Usuario o contraseña incorrectos.");
  }
});

function showErr(t) { msg.textContent = t; msg.className = "msg err"; }
function showOk(t) { msg.textContent = t; msg.className = "msg ok"; }
