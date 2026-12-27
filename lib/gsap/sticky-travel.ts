/**
 * Lo que se desplaza la página mientras `stage` sigue pegado arriba dentro de `scene`.
 * Con `bottom bottom` la barra del celular lo correría. El margen negativo es la parte
 * de la escena que pasa por debajo de esa barra.
 */
export const stickyTravel = (scene: HTMLElement, stage: HTMLElement) =>
  scene.offsetHeight - stage.offsetHeight - parseFloat(getComputedStyle(stage).marginBottom);
