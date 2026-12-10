"use strict";

(() => {
  const liste = [...document.querySelectorAll("[data-artikel]")];
  const auswahl = document.getElementById("beitragswahl");
  const slug = new URLSearchParams(location.search).get("artikel") || location.hash.slice(1);
  const beitrag = liste.find((element) => element.id === slug);
  for (const element of liste) element.hidden = element !== beitrag;
  if (!beitrag) {
    if (slug) auswahl.querySelector("h1").textContent = "Beitrag nicht gefunden";
    return;
  }
  auswahl.hidden = true;
  const bisher = beitrag.querySelector("[data-artikeltitel]");
  const titel = document.createElement("h1");
  titel.textContent = bisher.textContent;
  bisher.replaceWith(titel);
  document.title = titel.textContent + " · Baumheilkraft";
  document.querySelector(".pfad [aria-current]").textContent = titel.textContent;
})();
