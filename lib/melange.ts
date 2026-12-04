/**
 * Mélange de Fisher-Yates sur le générateur cryptographique du navigateur
 * (Web Crypto, aussi disponible dans Node). Math.random() n'est pas utilisé :
 * il est prévisible, et SonarCloud le signale (règle S2245).
 */

type Source = (borne: number) => number;

/** Entier uniforme dans [0, borne[, sans biais de modulo (tirage avec rejet). */
export function entierAleatoire(borne: number): number {
  if (!Number.isInteger(borne) || borne <= 0 || borne > 2 ** 32) throw new RangeError("borne invalide");
  const plafond = Math.floor(2 ** 32 / borne) * borne;
  const tirage = new Uint32Array(1);
  do crypto.getRandomValues(tirage);
  while (tirage[0] >= plafond);
  return tirage[0] % borne;
}

/** Renvoie une copie mélangée, sans modifier la liste reçue. */
export function melanger<T>(liste: readonly T[], aleatoire: Source = entierAleatoire): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = aleatoire(i + 1);
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
