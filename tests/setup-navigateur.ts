/**
 * Chargé avant chaque fichier de test (vitest.config.mts). Dans l'environnement jsdom,
 * simule au plus simple ce que jsdom n'implémente pas. Sans effet dans l'environnement node.
 */
if (typeof window !== "undefined") {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const dialogue = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  dialogue.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  dialogue.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
  window.matchMedia ??= ((requete: string) => ({
    matches: requete.includes("reduce"),
    media: requete,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  window.scrollTo = () => undefined;
}
