"use client";

import { LegalDocument } from "@/components/legal-document";
import { legalEntity as e, type LegalContact, type LegalDoc } from "@/lib/legal";

function buildDocs({ email, phone }: LegalContact): Record<"de" | "en", LegalDoc> {
  const controller = [e.owner ? `${e.name} (${e.owner})` : e.name, e.street, `${e.postalCity}, ${e.country}`, `E-Mail: ${email}`, phone && `Telefon: ${phone}`]
    .filter(Boolean)
    .join(" · ");
  const controllerEn = controller.replace("Telefon", "Phone").replace("E-Mail", "Email").replace(e.country, "Austria");

  return {
    de: {
      title: "Datenschutzerklärung",
      intro: "Der Schutz deiner persönlichen Daten ist uns wichtig. Wir verarbeiten deine Daten ausschließlich auf Grundlage der gesetzlichen Bestimmungen (DSGVO, DSG, TKG 2021). In dieser Datenschutzerklärung informieren wir dich über die wichtigsten Aspekte der Datenverarbeitung auf unserer Website dashouse.at.",
      sections: [
        { title: "1. Verantwortlicher", blocks: [controller] },
        {
          title: "2. Hosting und Server-Logfiles",
          blocks: [
            "Unsere Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA gehostet. Beim Aufruf der Website werden automatisch technische Daten verarbeitet, die dein Browser übermittelt: IP-Adresse, Datum und Uhrzeit des Zugriffs, aufgerufene Seite, Referrer-URL, Browsertyp und Betriebssystem.",
            "Diese Daten sind für den sicheren und stabilen Betrieb der Website erforderlich (Art. 6 Abs. 1 lit. f DSGVO) und werden nur kurzfristig gespeichert. Vercel ist unter dem EU-US Data Privacy Framework zertifiziert; zusätzlich wurden Standardvertragsklauseln vereinbart.",
          ],
        },
        {
          title: "3. Optionale Besuchsanalyse",
          blocks: [
            "Mit deiner Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) messen wir Seitenaufrufe, Herkunftskategorien, Sprache, Geräteklasse und Aktionen, etwa Klicks auf Reservierungen. Wir ordnen Käufe, gespeicherte Adoptionsanträge und Newsletter-Anmeldungen über interne Verweise dem Besuch zu. Die Analyse enthält keine Formularinhalte, Kontaktdaten oder Zahlungsdaten. Wir zählen Gutscheinaktionen je Platzierung und merken uns den zuletzt angeklickten Gutscheinlink im Tab. Das Cookie dh_visit endet nach 30 Minuten Inaktivität. Details werden nach 90 Tagen gelöscht, zusammengefasste Statistiken nach drei Jahren. Das Cookie dh_measure speichert deine Wahl für 180 Tage. Über die Analyse-Einstellungen in der Fußzeile kannst du deine Einwilligung jederzeit für die Zukunft widerrufen. Ohne Zustimmung funktionieren alle Angebote weiterhin.",
          ],
        },
        {
          title: "4. Cookies und lokale Speicherung",
          blocks: [
            "Für den Betrieb der Website verwenden wir folgende Cookies und Browserspeicher (§ 165 Abs. 3 TKG 2021, Art. 6 Abs. 1 lit. f DSGVO):",
            {
              list: [
                "dh_locale (Cookie, 1 Jahr): speichert deine gewählte Sprache.",
                "Warenkorb (Local Storage): speichert die Artikel in deinem Warenkorb im Geschenkeladen, bis du ihn leerst oder bestellst.",
                "admin_session (Cookie): nur für den Login unseres Teams im Verwaltungsbereich.",
              ],
            },
            "Du kannst Cookies und lokale Daten jederzeit in deinen Browsereinstellungen löschen.",
          ],
        },
        {
          title: "5. Eingebundene Dienste Dritter",
          blocks: [
            "Für einige Funktionen binden wir Inhalte externer Anbieter ein. Dabei wird deine IP-Adresse technisch bedingt an den jeweiligen Anbieter übermittelt. Rechtsgrundlage ist unser berechtigtes Interesse an einer ansprechenden und funktionalen Website (Art. 6 Abs. 1 lit. f DSGVO).",
            {
              list: [
                "Google Fonts – Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland: Bereitstellung von Schriftarten. Datenschutz: https://policies.google.com/privacy",
                "Google Maps – Google Ireland Limited: Anzeige unseres Standorts auf einer Karte. Google kann dabei Cookies setzen und Daten in die USA übermitteln (EU-US Data Privacy Framework).",
                "Google-Bewertungen: Bewertungen werden serverseitig über die Google Places API abgerufen; dabei werden keine Daten von dir an Google übermittelt. Profilbilder der Rezensent:innen können direkt von Google-Servern geladen werden.",
                "Reservly – Tischreservierung über ein eingebettetes Formular. Die bei der Reservierung eingegebenen Daten verarbeitet Reservly zur Abwicklung deiner Reservierung (Art. 6 Abs. 1 lit. b DSGVO). Datenschutz: https://reservly.at/datenschutz/b2c/?r-slug=das-house-cafe-bar",
                "Ko-fi – Ko-fi Labs Limited, Vereinigtes Königreich: eingebettetes Spendenformular. Bei einer Spende verarbeitet Ko-fi deine Zahlungs- und Kontaktdaten. Datenschutz: https://more.ko-fi.com/privacy",
                "Cloudinary – Cloudinary Ltd.: Auslieferung von Bildern über ein Content-Delivery-Network.",
              ],
            },
          ],
        },
        {
          title: "6. Kontaktformular und E-Mail",
          blocks: [
            "Wenn du uns über das Kontaktformular oder per E-Mail kontaktierst, verarbeiten wir deinen Namen, deine E-Mail-Adresse und deine Nachricht, um deine Anfrage zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Nachricht wird per E-Mail an uns weitergeleitet und nicht dauerhaft auf der Website gespeichert. Wir löschen die Korrespondenz, sobald sie nicht mehr benötigt wird, sofern keine gesetzlichen Aufbewahrungspflichten bestehen.",
          ],
        },
        {
          title: "7. Feedback",
          blocks: [
            "Über die Schaltfläche „Vorschläge & Feedback“ kannst du uns Rückmeldungen senden. Wir speichern deine Nachricht, freiwillig angegebene Kontaktdaten sowie die aufgerufene Seite, Sprache und Browserkennung (User-Agent), um dein Feedback zu bearbeiten (Art. 6 Abs. 1 lit. f DSGVO).",
          ],
        },
        {
          title: "8. Newsletter",
          blocks: [
            "Wenn du dich für unseren Newsletter anmeldest, speichern wir deine E-Mail-Adresse, die gewählte Sprache, den Anmeldeort auf der Website und den Zeitpunkt deiner Einwilligung. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).",
            "Du kannst deine Einwilligung jederzeit über den Abmeldelink in jeder E-Mail oder per Nachricht an " + email + " widerrufen. Nach dem Widerruf wird deine Adresse nicht mehr für den Versand verwendet.",
          ],
        },
        {
          title: "9. Online-Shop und Gutscheine",
          blocks: [
            "Für den Kauf von Gutscheinen und Artikeln aus unserem Geschenkeladen verarbeiten wir die Daten, die zur Vertragserfüllung nötig sind: Name, E-Mail-Adresse, Liefer- und Rechnungsadresse, bestellte Artikel sowie ggf. Name der beschenkten Person und Grußtext (Art. 6 Abs. 1 lit. b DSGVO). Rechnungsrelevante Daten bewahren wir gemäß § 132 BAO sieben Jahre lang auf (Art. 6 Abs. 1 lit. c DSGVO).",
            {
              list: [
                "Zahlungsabwicklung: Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irland. Deine Zahlungsdaten werden direkt bei Stripe eingegeben; wir erhalten keine vollständigen Kartendaten. Datenschutz: https://stripe.com/at/privacy",
                "Produktion und Versand von Merchandise: Printful (Printful Latvia AS, Riga, Lettland). Für die Lieferung übermitteln wir Name, Lieferadresse, E-Mail-Adresse und die bestellten Artikel. Datenschutz: https://www.printful.com/policies/privacy",
              ],
            },
          ],
        },
        {
          title: "10. Katzenadoption",
          blocks: [
            "Wenn du einen Adoptionsantrag ausfüllst, verarbeiten wir die darin angegebenen Daten (u. a. Name, Geburtsdatum, Kontaktdaten, Adresse sowie Angaben zu Haushalt, Wohnsituation und Erfahrung mit Katzen), um die Eignung für eine Adoption zu prüfen und mit dir Kontakt aufzunehmen (Art. 6 Abs. 1 lit. b DSGVO). Anträge werden gelöscht, sobald sie für die Vermittlung nicht mehr benötigt werden.",
          ],
        },
        {
          title: "11. Datenbank und Auftragsverarbeiter",
          blocks: [
            "Formulardaten, Bestellungen und Newsletter-Anmeldungen speichern wir in einer Datenbank bei Neon Inc., USA. Für den E-Mail-Versand nutzen wir einen externen E-Mail-Dienstleister. Mit allen Dienstleistern bestehen Auftragsverarbeitungsverträge. Bei Übermittlungen in die USA stützen wir uns auf das EU-US Data Privacy Framework bzw. auf Standardvertragsklauseln der EU-Kommission.",
          ],
        },
        {
          title: "12. Links zu sozialen Netzwerken",
          blocks: [
            "Auf unserer Website verlinken wir auf unsere Profile bei Instagram und TikTok. Es handelt sich um einfache Links; Daten werden erst übertragen, wenn du einen Link anklickst und die Seite des jeweiligen Netzwerks besuchst.",
          ],
        },
        {
          title: "13. Deine Rechte",
          blocks: [
            "Dir stehen grundsätzlich die Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch zu (Art. 15–21 DSGVO). Eine erteilte Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen. Wende dich dazu an " + email + ".",
            "Wenn du glaubst, dass die Verarbeitung deiner Daten gegen das Datenschutzrecht verstößt, kannst du dich bei der Aufsichtsbehörde beschweren. In Österreich ist dies die Datenschutzbehörde, Barichgasse 40–42, 1030 Wien, https://www.dsb.gv.at",
          ],
        },
      ],
    },
    en: {
      title: "Privacy policy",
      intro: "Protecting your personal data matters to us. We process your data only in accordance with the law (GDPR, Austrian Data Protection Act DSG and Telecommunications Act TKG 2021). This privacy policy explains the most important aspects of data processing on our website dashouse.at.",
      sections: [
        { title: "1. Controller", blocks: [controllerEn] },
        {
          title: "2. Hosting and server log files",
          blocks: [
            "Our website is hosted by Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA. When you visit the website, technical data sent by your browser is processed automatically: IP address, date and time of access, page visited, referrer URL, browser type and operating system.",
            "This data is required to operate the website securely and reliably (Art. 6(1)(f) GDPR) and is stored only for a short period. Vercel is certified under the EU-US Data Privacy Framework; standard contractual clauses have also been agreed.",
          ],
        },
        {
          title: "3. Optional site analytics",
          blocks: [
            "With your consent (Article 6(1)(a) GDPR), we measure page views, referral categories, language, device class and actions such as reservation clicks. We use temporary internal references to link purchases, saved applications and newsletter signups to a visit. Analytics excludes form contents, contact details and payment credentials. We count voucher interactions by placement and remember the last voucher link in the tab. The dh_visit cookie expires after 30 minutes of inactivity. We delete detailed analytics after 90 days and summary statistics after three years. The dh_measure cookie remembers your choice for 180 days. Withdraw consent for future tracking at any time under Analytics preferences in the footer. All services remain available if you decline.",
          ],
        },
        {
          title: "4. Cookies and local storage",
          blocks: [
            "We use the following cookies and browser storage to operate the website (§ 165(3) TKG 2021, Art. 6(1)(f) GDPR):",
            {
              list: [
                "dh_locale (cookie, 1 year): stores your selected language.",
                "Shopping cart (local storage): stores the items in your gift shop cart until you empty it or place an order.",
                "admin_session (cookie): only used for our team's login to the admin area.",
              ],
            },
            "You can delete cookies and local data in your browser settings at any time.",
          ],
        },
        {
          title: "5. Embedded third-party services",
          blocks: [
            "For some features we embed content from external providers. For technical reasons, your IP address is transmitted to the respective provider. The legal basis is our legitimate interest in an appealing and functional website (Art. 6(1)(f) GDPR).",
            {
              list: [
                "Google Fonts – Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland: delivery of web fonts. Privacy: https://policies.google.com/privacy",
                "Google Maps – Google Ireland Limited: shows our location on a map. Google may set cookies and transfer data to the USA (EU-US Data Privacy Framework).",
                "Google reviews: reviews are fetched server-side via the Google Places API; no data about you is sent to Google in the process. Reviewers' profile pictures may be loaded directly from Google servers.",
                "Reservly – table reservations via an embedded form. Reservly processes the data you enter to handle your reservation (Art. 6(1)(b) GDPR). Privacy: https://reservly.at/datenschutz/b2c/?r-slug=das-house-cafe-bar",
                "Ko-fi – Ko-fi Labs Limited, United Kingdom: embedded donation form. If you donate, Ko-fi processes your payment and contact details. Privacy: https://more.ko-fi.com/privacy",
                "Cloudinary – Cloudinary Ltd.: delivery of images via a content delivery network.",
              ],
            },
          ],
        },
        {
          title: "6. Contact form and email",
          blocks: [
            "If you contact us via the contact form or by email, we process your name, email address and message in order to answer your enquiry (Art. 6(1)(b) or (f) GDPR). The message is forwarded to us by email and is not stored permanently on the website. We delete the correspondence once it is no longer needed, unless statutory retention obligations apply.",
          ],
        },
        {
          title: "7. Feedback",
          blocks: [
            "You can send us feedback via the “Suggestions & feedback” button. We store your message, any contact details you choose to provide, and the page, language and browser identifier (user agent) in order to handle your feedback (Art. 6(1)(f) GDPR).",
          ],
        },
        {
          title: "8. Newsletter",
          blocks: [
            "If you subscribe to our newsletter, we store your email address, selected language, the place on the website where you signed up and the time of your consent. The legal basis is your consent (Art. 6(1)(a) GDPR).",
            "You can withdraw your consent at any time using the unsubscribe link in every email or by writing to " + email + ". After withdrawal, your address will no longer be used for mailings.",
          ],
        },
        {
          title: "9. Online shop and vouchers",
          blocks: [
            "When you buy vouchers or items from our gift shop, we process the data required to fulfil the contract: name, email address, delivery and billing address, items ordered and, where applicable, the recipient's name and a gift message (Art. 6(1)(b) GDPR). We retain invoice-related data for seven years in accordance with § 132 of the Austrian Federal Fiscal Code (BAO) (Art. 6(1)(c) GDPR).",
            {
              list: [
                "Payment processing: Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Ireland. You enter your payment details directly with Stripe; we never receive full card details. Privacy: https://stripe.com/at/privacy",
                "Merchandise production and shipping: Printful (Printful Latvia AS, Riga, Latvia). For delivery we pass on your name, delivery address, email address and the items ordered. Privacy: https://www.printful.com/policies/privacy",
              ],
            },
          ],
        },
        {
          title: "10. Cat adoption",
          blocks: [
            "If you fill in an adoption application, we process the data you provide (including name, date of birth, contact details, address and information about your household, living situation and experience with cats) to assess your suitability for adoption and to contact you (Art. 6(1)(b) GDPR). Applications are deleted once they are no longer needed for the adoption process.",
          ],
        },
        {
          title: "11. Database and processors",
          blocks: [
            "We store form submissions, orders and newsletter subscriptions in a database operated by Neon Inc., USA. We use an external email service provider to send emails. Data processing agreements are in place with all service providers. For transfers to the USA we rely on the EU-US Data Privacy Framework or the European Commission's standard contractual clauses.",
          ],
        },
        {
          title: "12. Links to social networks",
          blocks: [
            "Our website links to our profiles on Instagram and TikTok. These are plain links; no data is transferred until you click a link and visit the respective network's website.",
          ],
        },
        {
          title: "13. Your rights",
          blocks: [
            "You have the right to access, rectification, erasure, restriction of processing, data portability and objection (Art. 15–21 GDPR). You can withdraw any consent you have given at any time with effect for the future. To exercise your rights, contact " + email + ".",
            "If you believe that the processing of your data violates data protection law, you can lodge a complaint with the supervisory authority. In Austria this is the Datenschutzbehörde, Barichgasse 40–42, 1030 Vienna, https://www.dsb.gv.at",
          ],
        },
      ],
    },
  };
}

export function DatenschutzView({ contact }: { contact: LegalContact }) {
  return <LegalDocument docs={buildDocs(contact)} />;
}
