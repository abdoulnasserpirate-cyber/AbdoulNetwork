/* ==========================================================================
   Allô Multi-Services Maradi — Données modifiables
   --------------------------------------------------------------------------
   Modifiez ici les numéros, l'adresse, les tarifs de lessive et de repassage.
   Les pages HTML contiennent les mêmes valeurs en dur (pour le référencement
   et l'aperçu WhatsApp) : ce fichier les met à jour automatiquement à
   l'affichage. Pour un changement de numéro, pensez aussi aux balises
   <meta> des pages (recherche : 74 58 18 24).
   ========================================================================== */
window.ALLO_CONFIG = {
  marque: "Allô Multi-Services",
  ville: "Maradi",
  slogan: "Tous vos besoins, un seul appel.",
  contacts: {
    principal: "74 58 18 24",      // appel et WhatsApp
    whatsapp: "22774581824",       // format international, sans + ni espaces
    secondaires: ["88 57 92 90", "89 96 71 19"],
    indicatif: "+227"
  },
  adresse: "Maradi, quartier Guidan Kaji",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Guidan+Kaji+Maradi+Niger",
  depotLinge: "Cité Benghazi",
  zone: "Toute la ville de Maradi et ses environs",
  disponibilite: "7 jours sur 7, week-end compris",
  tarif: "Livraison à partir de 500 F CFA selon la zone",

  /* ---------- Lessive & repassage (affiche officielle) ----------
     Chaque « formule » est un forfait : label + prix en F CFA. */
  lessive: [
    {
      id: "complets",
      nom: "Complets",
      detail: "Tous types de tissus : pagne, bazin, etc.",
      icone: "shirt",
      formules: [
        { label: "12 complets", prix: 2000 },
        { label: "20 complets", prix: 2500 },
        { label: "25 complets", prix: 3000 }
      ]
    },
    {
      id: "draps",
      nom: "Draps complets",
      detail: "1 drap + 2 taies d’oreiller",
      icone: "bed",
      formules: [
        { label: "1 ensemble", prix: 200 },
        { label: "6 ensembles", prix: 1000 }
      ]
    },
    {
      id: "chemises",
      nom: "Chemises / T-shirts",
      detail: "",
      icone: "tshirt",
      formules: [
        { label: "1 pièce", prix: 100 },
        { label: "12 pièces", prix: 1000 }
      ]
    },
    {
      id: "jeans",
      nom: "Jeans",
      detail: "",
      icone: "jeans",
      formules: [
        { label: "1 pièce", prix: 150 },
        { label: "12 pièces", prix: 1500 }
      ]
    },
    {
      id: "shorts",
      nom: "Shorts / débardeurs",
      detail: "",
      icone: "shorts",
      formules: [
        { label: "12 pièces", prix: 800 }
      ]
    }
  ],
  repassage: [
    {
      id: "repassage",
      nom: "Repassage",
      detail: "Chaque complet (haut + bas)",
      icone: "iron",
      formules: [
        { label: "1 complet (haut + bas)", prix: 100 }
      ]
    }
  ]
};
