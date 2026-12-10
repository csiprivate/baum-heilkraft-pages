const schalter = document.querySelector(".menuschalter");
const navigation = document.getElementById(schalter.getAttribute("aria-controls"));
const schmaleAnsicht = window.matchMedia("(max-width: 52rem)");

schalter.hidden = false;

function menueSchliessen() {
  schalter.setAttribute("aria-expanded", "false");
}

schalter.addEventListener("click", () => {
  const offen = schalter.getAttribute("aria-expanded") === "true";
  schalter.setAttribute("aria-expanded", String(!offen));
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && schalter.getAttribute("aria-expanded") === "true") {
    menueSchliessen();
    schalter.focus();
  }
});

document.addEventListener("click", event => {
  if (!schalter.contains(event.target) && !navigation.contains(event.target)) {
    menueSchliessen();
  }
});

navigation.addEventListener("click", event => {
  if (event.target.closest("a")) menueSchliessen();
});

schmaleAnsicht.addEventListener("change", menueSchliessen);

function newsletterAdresseAufloesen() {
  if (location.hash === "#newsletter" && document.querySelector(".auftakt")) {
    location.replace("newsletter.html");
  }
}

window.addEventListener("hashchange", newsletterAdresseAufloesen);
newsletterAdresseAufloesen();
