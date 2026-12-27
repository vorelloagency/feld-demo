import { gsap } from "./register";

/** Una imagen que llega cuando su lugar ya está a la vista entra con un fundido, no de golpe. */
export function fadeInLate(images: Iterable<HTMLImageElement>) {
  for (const image of images) {
    if (image.complete) continue;
    gsap.set(image, { opacity: 0 });
    image
      .decode()
      .catch(() => {})
      .then(() => gsap.to(image, { opacity: 1, duration: 0.4, clearProps: "opacity" }));
  }
}
