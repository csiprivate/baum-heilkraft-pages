"use strict";

const praxisAdresse = "masiegrist@hotmail.com";

function zeigeMailentwurf(form, betreff, nachricht) {
  const ausgabe = form.querySelector("[data-antwort]");
  const link = document.createElement("a");
  link.href =
    "mailto:" +
    praxisAdresse +
    "?subject=" +
    encodeURIComponent(betreff) +
    "&body=" +
    encodeURIComponent(nachricht.replace(/\r?\n/g, "\r\n"));
  link.className = "textlink";
  link.textContent = "E-Mail-Entwurf öffnen";
  const kopie = document.createElement("details");
  const titel = document.createElement("summary");
  titel.textContent = "Nachricht als Text anzeigen";
  const text = document.createElement("pre");
  text.textContent = nachricht;
  kopie.append(titel, text);
  ausgabe.replaceChildren(link, kopie);
  link.focus();
}

for (const form of document.querySelectorAll("form[data-mail]")) {
  form.hidden = false;
  if (form.elements.betreff) {
    const vorauswahl = new URLSearchParams(location.search).get("betreff");
    if ([...form.elements.betreff.options].some((option) => option.value === vorauswahl)) {
      form.elements.betreff.value = vorauswahl;
    }
  }
  form.addEventListener("input", () => form.querySelector("[data-antwort]").replaceChildren());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const email = form.elements.email.value.trim();
    if (form.dataset.mail === "newsletter") {
      zeigeMailentwurf(
        form,
        "Anfrage zum Newsletter",
        "Hallo Maria,\n\nich möchte deinen Newsletter unter " + email + " erhalten.",
      );
      return;
    }
    const name = form.elements.name.value.trim();
    const nachricht = form.elements.nachricht.value.trim();
    if (!name || !nachricht) {
      form.querySelector("[data-antwort]").textContent = "Bitte gib deinen Namen und deine Nachricht ein.";
      return;
    }
    zeigeMailentwurf(form, form.elements.betreff.value, nachricht + "\n\n" + name + "\n" + email);
  });
}
