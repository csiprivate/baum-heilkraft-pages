"use strict";

(() => {
  const schluessel = "bhk-gaestebuch";
  const liste = document.getElementById("lokale-eintraege");
  const formular = document.getElementById("gastformular");
  const antwort = formular.querySelector("[data-antwort]");
  const datum = new Intl.DateTimeFormat("de-CH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  function lesen() {
    try {
      const daten = JSON.parse(localStorage.getItem(schluessel));
      return Array.isArray(daten)
        ? daten.filter(
            (e) =>
              e &&
              typeof e.name === "string" &&
              typeof e.message === "string" &&
              Number.isFinite(Date.parse(e.published_at)),
          )
        : [];
    } catch {
      return [];
    }
  }

  function anzeigen() {
    const notizen = lesen().map((e) => {
      const artikel = document.createElement("article");
      artikel.className = "gastnotiz";
      const kopf = document.createElement("header");
      const name = document.createElement("h2");
      name.textContent = e.name;
      const zeit = document.createElement("time");
      zeit.dateTime = e.published_at;
      zeit.textContent = datum.format(new Date(e.published_at));
      kopf.append(name, zeit);
      const text = document.createElement("p");
      text.className = "mit-umbruechen";
      text.textContent = e.message;
      artikel.append(kopf, text);
      return artikel;
    });
    liste.replaceChildren(...notizen);
  }

  formular.hidden = false;
  anzeigen();
  window.addEventListener("storage", (event) => {
    if (event.key === schluessel || event.key === null) anzeigen();
  });
  window.addEventListener("pageshow", anzeigen);
  formular.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = formular.elements.name.value.trim();
    const message = formular.elements.nachricht.value.trim();
    if (!name || !message) {
      antwort.textContent = "Bitte gib einen Namen und einen Eintrag ein.";
      return;
    }
    try {
      localStorage.setItem(
        schluessel,
        JSON.stringify([{ name, message, published_at: new Date().toISOString() }, ...lesen()]),
      );
    } catch {
      antwort.textContent = "Dieser Browser konnte den Eintrag nicht speichern.";
      return;
    }
    anzeigen();
    formular.reset();
    antwort.textContent = "Dein Eintrag ist auf diesem Gerät gespeichert.";
  });
})();
