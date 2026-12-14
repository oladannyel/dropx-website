const mover = document.getElementById("mover");
const track = mover?.parentElement;
const kitchen = track?.querySelector(".kit");
const home = track?.querySelector(".home");
if (mover && track && kitchen && home) {
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const update = () => {
    const bounds = track.getBoundingClientRect();
    const progress = reduced.matches
      ? 0.5
      : Math.min(
          1,
          Math.max(
            0,
            (innerHeight - bounds.top - bounds.height * 0.6) /
              (innerHeight * 0.62),
          ),
        );
    const start = kitchen.getBoundingClientRect();
    const from = start.right - start.width * 0.45;
    const to = home.getBoundingClientRect().left - mover.offsetWidth * 0.9;
    mover.style.transform =
      "translateX(" + (from + (to - from) * progress) + "px)";
  };
  let pending = false;
  addEventListener(
    "scroll",
    () => {
      if (pending || reduced.matches) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const rect = track.getBoundingClientRect();
        if (rect.bottom >= 0 && rect.top <= innerHeight) update();
      });
    },
    {
      passive: true,
    },
  );
  addEventListener("resize", update);
  reduced.addEventListener("change", update);
  update();
}
