"use strict";

(() => {
  const { products, categories } = globalThis.BaumheilkraftSortiment;
  const nachSlug = new Map(products.map((produkt) => [produkt.slug, produkt]));
  const kategorien = new Map(categories.map((kat) => [kat.slug, kat]));
  const speichername = "bhk-warenkorb";
  const basisLaender = new Set(["CH", "DE", "LI"]);
  const basisVersand = 1000;
  const euVersand = 1600;
  const betrag = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
  const geld = (rappen) => betrag.format(rappen / 100);
  const kaufbar = (produkt) => produkt && ["available", "preorder"].includes(produkt.stock);
  const detailLink = (slug) => "produkt.html?produkt=" + encodeURIComponent(slug);

  function korbLesen() {
    const korb = new Map();
    try {
      const alt = JSON.parse(localStorage.getItem(speichername));
      if (!Array.isArray(alt)) return korb;
      for (const zeile of alt) {
        if (!zeile || !kaufbar(nachSlug.get(zeile.slug))) continue;
        const n = Number(zeile.menge);
        const neu = (korb.get(zeile.slug) || 0) + n;
        if (Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(neu * nachSlug.get(zeile.slug).cents))
          korb.set(zeile.slug, neu);
      }
    } catch {
      /* Ein leerer oder nicht lesbarer Speicher ergibt einen leeren Warenkorb. */
    }
    return korb;
  }

  function korbSpeichern(korb, meldung) {
    if (!Number.isSafeInteger(zwischensumme(korb) + euVersand)) {
      meldung.textContent = "Diese Warenkorbmenge kann nicht berechnet werden.";
      return false;
    }
    try {
      const eintraege = [...korb].map(([slug, menge]) => ({ slug, menge }));
      localStorage.setItem(speichername, JSON.stringify(eintraege));
    } catch {
      meldung.textContent = "Dein Browser konnte den Warenkorb nicht speichern.";
      return false;
    }
    aktualisieren();
    return true;
  }

  function hinzufuegen(slug, menge, meldung) {
    const produkt = nachSlug.get(slug);
    if (!kaufbar(produkt)) return;
    const korb = korbLesen();
    const neu = (korb.get(slug) || 0) + menge;
    if (!Number.isSafeInteger(menge) || menge < 1 || !Number.isSafeInteger(neu * produkt.cents)) {
      meldung.textContent = "Bitte gib eine gültige ganze Anzahl ein.";
      return;
    }
    korb.set(slug, neu);
    if (korbSpeichern(korb, meldung))
      meldung.textContent = produkt.name + " wurde zum Warenkorb hinzugefügt.";
  }

  function produktAnzeigen() {
    const auswahl = document.getElementById("produktauswahl");
    if (!auswahl) return;
    const slug = new URLSearchParams(location.search).get("produkt") || location.hash.slice(1);
    const produkt = nachSlug.get(slug);
    const blaetter = [...document.querySelectorAll("[data-produktdetail]")];
    for (const bogen of blaetter) {
      const form = bogen.querySelector("[data-kaufen]");
      form.hidden = !kaufbar(nachSlug.get(bogen.dataset.produktdetail));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (form.reportValidity())
          hinzufuegen(
            bogen.dataset.produktdetail,
            form.elements.menge.valueAsNumber,
            bogen.querySelector("[data-kaufmeldung]"),
          );
      });
    }
    if (!produkt) {
      if (slug) document.getElementById("produktfehler").hidden = false;
      return;
    }
    const blatt = document.getElementById(produkt.slug);
    for (const bogen of blaetter) bogen.hidden = bogen !== blatt;
    // Der Fragmentlink springt bei deaktiviertem JavaScript zum zugehörigen Produkt.
    if (location.hash === "#" + slug) {
      blatt.removeAttribute("id");
      history.replaceState(null, "", location.pathname + location.search);
    }
    blatt.open = true;
    blatt.classList.add("einzeln");
    for (const abschnitt of document.querySelectorAll("[data-katwissen]")) {
      abschnitt.hidden = abschnitt.dataset.katwissen !== produkt.category;
    }
    document.getElementById("pflegevideo").hidden = !produkt.video;
    auswahl.hidden = true;
    document.getElementById("produktueberschrift").textContent = produkt.name;
    document.querySelector(".pfad [aria-current]").textContent = produkt.name;
    document.title = produkt.name + " · Baumheilkraft";
  }

  function katalogEinrichten() {
    const form = document.getElementById("produktfilter");
    if (!form) return;
    const grid = document.getElementById("produktliste");
    const nummer = document.getElementById("produktanzahl");
    const notiz = document.getElementById("kategorietext");
    const shopTitel = document.querySelector(".einstieg h1");
    const pfadtitel = document.querySelector(".pfad [aria-current]");
    const meldung = document.getElementById("katalogmeldung");
    const karten = [...grid.children];
    const reiter = [...document.querySelectorAll("[data-kat]")];
    const rahmen = document.getElementById("kategoriebild");
    const bild = rahmen.querySelector("img");
    const korbfoto = {
      src: bild.getAttribute("src"),
      alt: bild.alt,
      width: Number(bild.getAttribute("width")),
      height: Number(bild.getAttribute("height")),
    };
    const kategoriebilder = new Map([
      [
        "natur-kosmetik",
        {
          src: "assets/delphis-im-korb.webp",
          alt: "Marias Korb mit Delphis-Naturkosmetik",
          width: 1200,
          height: 801,
        },
      ],
      [
        "coachings",
        {
          src: "assets/maria-siegrist-bellmont.webp",
          alt: "Maria Siegrist-Bellmont vor einem Baum",
          width: 576,
          height: 864,
        },
      ],
      ["buecher", products.find((p) => p.category === "buecher" && p.images.length)?.images[0]],
    ]);
    const collator = new Intl.Collator("de-CH", { numeric: true, sensitivity: "base" });
    let kategorie = "";

    function ausUrl() {
      const query = new URLSearchParams(location.search);
      kategorie = query.get("kategorie") || "";
      form.elements.suche.value = query.get("suche") || "";
      const sort = query.get("sort");
      form.elements.sort.value = [...form.elements.sort.options].some((o) => o.value === sort)
        ? sort
        : "newest";
    }

    function urlSchreiben() {
      const url = new URL(location.href);
      url.search = "";
      if (kategorie) url.searchParams.set("kategorie", kategorie);
      if (form.elements.suche.value.trim()) url.searchParams.set("suche", form.elements.suche.value.trim());
      if (form.elements.sort.value !== "newest") url.searchParams.set("sort", form.elements.sort.value);
      history.replaceState(null, "", url);
    }

    function filtern() {
      const suche = form.elements.suche.value.trim().toLocaleLowerCase("de-CH");
      const motiv = kategoriebilder.get(kategorie) || korbfoto;
      if (bild.getAttribute("src") !== motiv.src) {
        bild.src = motiv.src;
        bild.alt = motiv.alt;
        bild.width = motiv.width;
        bild.height = motiv.height;
        rahmen.classList.toggle("hochformat", motiv.height > motiv.width);
        rahmen.classList.toggle("querformat", motiv.height <= motiv.width);
      }
      const sort = form.elements.sort.value;
      const reihe = [...karten];
      if (sort !== "newest")
        reihe.sort((a, b) => {
          const p = nachSlug.get(a.dataset.produktkarte),
            q = nachSlug.get(b.dataset.produktkarte);
          if (sort === "name_asc") return collator.compare(p.name, q.name);
          return sort === "price_asc" ? p.cents - q.cents : q.cents - p.cents;
        });
      let anzahl = 0;
      for (const karte of reihe) {
        const p = nachSlug.get(karte.dataset.produktkarte);
        karte.hidden = Boolean(
          (kategorie && p.category !== kategorie) ||
            (suche && !(p.name + " " + p.short).toLocaleLowerCase("de-CH").includes(suche)),
        );
        if (!karte.hidden) anzahl++;
      }
      grid.replaceChildren(...reihe);
      for (const a of reiter) {
        if (a.dataset.kat === kategorie) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
        const url = new URL(location.href);
        if (a.dataset.kat) url.searchParams.set("kategorie", a.dataset.kat);
        else url.searchParams.delete("kategorie");
        url.hash = "sortiment";
        a.href = url;
      }
      const thema = kategorien.get(kategorie);
      if (notiz.dataset.thema !== kategorie) {
        notiz.dataset.thema = kategorie;
        shopTitel.textContent = thema?.name || "Shop";
        pfadtitel.textContent = thema ? "Shop · " + thema.name : "Shop";
        document.title = pfadtitel.textContent + " · Baumheilkraft";
        notiz.open = false;
        notiz.hidden = !thema?.description;
        notiz.querySelector("summary").textContent = thema ? "Über " + thema.name : "";
        const absaetze = (thema?.description || "")
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((text) => {
            const absatz = document.createElement("p");
            absatz.textContent = text;
            return absatz;
          });
        notiz.querySelector(".lesetext").replaceChildren(...absaetze);
      }
      nummer.textContent =
        anzahl + (anzahl === 1 ? " Produkt" : " Produkte") + (thema ? " · " + thema.name : "");
      document.getElementById("keine-treffer").hidden = anzahl !== 0;
      meldung.textContent = "";
    }

    for (const button of grid.querySelectorAll("[data-hinzufuegen]"))
      button.hidden = !kaufbar(nachSlug.get(button.dataset.hinzufuegen));
    grid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-hinzufuegen]");
      if (button) hinzufuegen(button.dataset.hinzufuegen, 1, meldung);
    });
    form.hidden = false;
    document.querySelector(".kategorieleiste").hidden = false;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      urlSchreiben();
      filtern();
    });
    form.elements.suche.addEventListener("input", () => {
      urlSchreiben();
      filtern();
    });
    form.elements.sort.addEventListener("change", () => {
      urlSchreiben();
      filtern();
    });
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      kategorie = "";
      form.elements.suche.value = "";
      form.elements.sort.value = "newest";
      urlSchreiben();
      filtern();
    });
    for (const a of reiter)
      a.addEventListener("click", (event) => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.pushState(null, "", a.href);
        ausUrl();
        filtern();
      });
    window.addEventListener("popstate", () => {
      ausUrl();
      filtern();
    });
    ausUrl();
    filtern();
  }

  const positionen = document.getElementById("korbpositionen");
  const bestellung = document.getElementById("bestellanfrage");
  const lieferland = document.getElementById("lieferland");
  const korbmeldung = document.getElementById("korbmeldung");

  function korbzeile(produkt, menge) {
    const zeile = document.createElement("div");
    zeile.className = "korbzeile";
    zeile.dataset.artikel = produkt.slug;
    const foto = document.createElement("img");
    foto.src = produkt.images[0]?.src || "assets/delphis-im-korb.webp";
    foto.alt = "";
    const info = document.createElement("div");
    const link = document.createElement("a");
    link.href = detailLink(produkt.slug);
    link.textContent = produkt.name;
    const preis = document.createElement("small");
    preis.textContent = geld(produkt.cents) + " pro Stück";
    info.append(link, preis);
    const feld = document.createElement("input");
    feld.type = "number";
    feld.min = "0";
    feld.step = "1";
    feld.required = true;
    feld.value = String(menge);
    feld.setAttribute("aria-label", "Anzahl für " + produkt.name);
    feld.dataset.menge = produkt.slug;
    const summe = document.createElement("span");
    summe.className = "positionssumme";
    summe.textContent = geld(menge * produkt.cents);
    const loeschen = document.createElement("button");
    loeschen.type = "button";
    loeschen.className = "kleinlink";
    loeschen.textContent = "Entfernen";
    loeschen.dataset.entfernen = produkt.slug;
    loeschen.setAttribute("aria-label", produkt.name + " entfernen");
    zeile.append(foto, info, feld, summe, loeschen);
    return zeile;
  }

  function zwischensumme(korb) {
    return [...korb].reduce((summe, [slug, menge]) => summe + nachSlug.get(slug).cents * menge, 0);
  }

  function kosten(korb) {
    const warenwert = zwischensumme(korb);
    const mitVersand = [...korb.keys()].some((slug) => nachSlug.get(slug).category !== "coachings");
    const versand = mitVersand ? (basisLaender.has(lieferland.value) ? basisVersand : euVersand) : 0;
    return { warenwert, versand, gesamt: warenwert + versand, mitVersand };
  }

  function kostenAnzeigen(korb) {
    const { warenwert, versand, gesamt, mitVersand } = kosten(korb);
    document.getElementById("lieferwahl").hidden = !mitVersand;
    lieferland.disabled = !mitVersand;
    document.getElementById("korbsumme").textContent = geld(warenwert);
    document.getElementById("korbversand").textContent = geld(versand);
    document.getElementById("korbtotal").textContent = geld(gesamt);
    bestellung.querySelector("[data-antwort]").replaceChildren();
  }

  function aktualisieren() {
    const korb = korbLesen();
    const anzahl = [...korb.values()].reduce((summe, menge) => summe + menge, 0);
    for (const feld of document.querySelectorAll("[data-korbzahl]")) feld.textContent = String(anzahl);
    if (!positionen) return;
    const zeilen = [...positionen.children];
    const artikel = [...korb.keys()];
    if (
      zeilen.length === artikel.length &&
      zeilen.every((zeile, i) => zeile.dataset.artikel === artikel[i])
    ) {
      for (const zeile of zeilen) {
        const slug = zeile.dataset.artikel;
        const menge = korb.get(slug);
        const feld = zeile.querySelector("[data-menge]");
        feld.value = String(menge);
        feld.setCustomValidity("");
        zeile.querySelector(".positionssumme").textContent = geld(menge * nachSlug.get(slug).cents);
      }
    } else {
      positionen.replaceChildren(...[...korb].map(([slug, menge]) => korbzeile(nachSlug.get(slug), menge)));
    }
    document.getElementById("korbleer").hidden = korb.size !== 0;
    document.getElementById("korbinhalt").hidden = korb.size === 0;
    kostenAnzeigen(korb);
  }

  if (positionen) {
    lieferland.addEventListener("change", () => kostenAnzeigen(korbLesen()));
    positionen.addEventListener("input", (event) => {
      if (event.target.matches("[data-menge]")) event.target.setCustomValidity("");
      bestellung.querySelector("[data-antwort]").replaceChildren();
    });
    positionen.addEventListener("change", (event) => {
      const feld = event.target.closest("[data-menge]");
      if (!feld) return;
      const korb = korbLesen(),
        n = feld.valueAsNumber,
        slug = feld.dataset.menge;
      if (!korb.has(slug)) {
        aktualisieren();
        return;
      }
      if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(n * nachSlug.get(slug).cents)) {
        feld.setCustomValidity("Bitte gib eine gültige ganze Anzahl ein.");
        korbmeldung.textContent = feld.validationMessage;
        return;
      }
      if (n) korb.set(slug, n);
      else korb.delete(slug);
      if (korbSpeichern(korb, korbmeldung)) korbmeldung.textContent = "Warenkorb aktualisiert.";
    });
    positionen.addEventListener("click", (event) => {
      const button = event.target.closest("[data-entfernen]");
      if (!button) return;
      const korb = korbLesen();
      korb.delete(button.dataset.entfernen);
      if (korbSpeichern(korb, korbmeldung)) {
        korbmeldung.textContent = "Artikel entfernt.";
        (positionen.querySelector("a") || document.querySelector("#korbleer a")).focus();
      }
    });
    bestellung.addEventListener("input", () => bestellung.querySelector("[data-antwort]").replaceChildren());
    bestellung.addEventListener("submit", (event) => {
      event.preventDefault();
      const ungueltigeMenge = positionen.querySelector("input:invalid");
      if (ungueltigeMenge) {
        ungueltigeMenge.reportValidity();
        return;
      }
      if (!bestellung.reportValidity()) return;
      const korb = korbLesen();
      if (!korb.size) {
        aktualisieren();
        return;
      }
      const werte = new FormData(bestellung);
      const name = werte.get("name").trim(),
        adresse = werte.get("adresse").trim();
      if (!name || !adresse) {
        bestellung.querySelector("[data-antwort]").textContent =
          "Bitte gib deinen Namen und deine Rechnungsadresse ein.";
        return;
      }
      const zeilen = [...korb].map(([slug, menge]) => {
        const p = nachSlug.get(slug);
        return menge + " × " + p.name + " à " + geld(p.cents) + " = " + geld(p.cents * menge);
      });
      const { warenwert, versand, gesamt, mitVersand } = kosten(korb);
      const text = [
        "Hallo Maria,",
        "",
        "Ich möchte folgende Artikel anfragen:",
        ...zeilen,
        "",
        ...(mitVersand ? ["Lieferland: " + lieferland.selectedOptions[0].textContent] : []),
        "Zwischensumme: " + geld(warenwert),
        "Standardversand: " + geld(versand),
        "Gesamt: " + geld(gesamt),
        "",
        name,
        adresse,
        werte.get("email"),
        werte.get("telefon"),
        werte.get("nachricht"),
      ]
        .join("\n")
        .trim();
      zeigeMailentwurf(bestellung, "Bestellanfrage Baumheilkraft", text);
    });
  }

  katalogEinrichten();
  produktAnzeigen();
  aktualisieren();
  window.addEventListener("pageshow", aktualisieren);
  window.addEventListener("storage", (event) => {
    if (event.key === speichername || event.key === null) aktualisieren();
  });
})();
