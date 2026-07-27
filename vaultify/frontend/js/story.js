document.addEventListener("DOMContentLoaded", () => {
  const revealTargets = [
    ...document.querySelectorAll(".tl-item"),
    ...document.querySelectorAll(".inspire-card"),
    ...document.querySelectorAll(".mindset-item"),
    document.getElementById("quoteCard"),
  ].filter(Boolean);

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add("in"), (i % 3) * 90);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2, rootMargin: "0px 0px -60px 0px" });
    revealTargets.forEach((el) => io.observe(el));

    /* architecture diagram nodes animate in sequence */
    const archNodes = document.querySelectorAll(".arch-node");
    const archIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          archNodes.forEach((node, i) => setTimeout(() => node.classList.add("in"), i * 180));
          archIo.disconnect();
        }
      });
    }, { threshold: 0.3 });
    const diagram = document.getElementById("archDiagram");
    if (diagram) archIo.observe(diagram);
  } else {
    revealTargets.forEach((el) => el.classList.add("in"));
    document.querySelectorAll(".arch-node").forEach((n) => n.classList.add("in"));
  }
});
