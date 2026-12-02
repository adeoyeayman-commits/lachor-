export const INTRO_KEY = "lachor.intro.v1";

/** Script placé dans <head> : masque l'ouverture avant affichage si elle a déjà été vue */
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem("${INTRO_KEY}"))document.documentElement.classList.add("no-intro")}catch(e){}`;
