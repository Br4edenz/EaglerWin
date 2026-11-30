(() => {
  const appShell = document.querySelector(".app-shell");
  if (!appShell) return;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, active: false };
  const colors = [
    { fill: "rgba(196, 166, 106, 0.6)", line: "196, 166, 106" },
    { fill: "rgba(140, 117, 183, 0.57)", line: "140, 117, 183" },
    { fill: "rgba(240, 238, 233, 0.52)", line: "240, 238, 233" }
  ];
  let particles = [];
  let width = 0;
  let height = 0;
  let frameId = 0;

  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;z-index:0;width:100%;height:100%;pointer-events:none";
  appShell.style.position = "relative";
  appShell.style.zIndex = "1";
  document.body.prepend(canvas);

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = Math.min(96, Math.max(34, Math.round((width * height) / 21000)));
    particles = Array.from({ length: count }, () => {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const speed = 0.035 + Math.random() * 0.11;
      const angle = Math.random() * Math.PI * 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1 + Math.random() * 1.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        fill: color.fill,
        line: color.line
      };
    });
    update();
  }

  function draw() {
    context.clearRect(0, 0, width, height);

    for (const particle of particles) {
      if (!reducedMotion.matches) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -4) particle.x = width + 4;
        else if (particle.x > width + 4) particle.x = -4;
        if (particle.y < -4) particle.y = height + 4;
        else if (particle.y > height + 4) particle.y = -4;
      }

      context.beginPath();
      context.fillStyle = particle.fill;
      context.shadowColor = particle.fill;
      context.shadowBlur = 10;
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;

      if (!pointer.active) continue;
      const deltaX = particle.x - pointer.x;
      const deltaY = particle.y - pointer.y;
      const distance = Math.hypot(deltaX, deltaY);
      const connectionRadius = 180;
      if (distance >= connectionRadius) continue;

      const opacity = (1 - distance / connectionRadius) * 0.42;
      context.beginPath();
      context.strokeStyle = `rgba(${particle.line}, ${opacity})`;
      context.lineWidth = 1;
      context.moveTo(pointer.x, pointer.y);
      context.lineTo(particle.x, particle.y);
      context.stroke();
    }
  }

  function animate() {
    frameId = 0;
    draw();
    if (!reducedMotion.matches && !document.hidden) {
      frameId = window.requestAnimationFrame(animate);
    }
  }

  function update() {
    if (frameId) window.cancelAnimationFrame(frameId);
    if (reducedMotion.matches || document.hidden) draw();
    else frameId = window.requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    if (reducedMotion.matches) draw();
  }, { passive: true });
  window.addEventListener("pointerout", event => {
    if (event.relatedTarget) return;
    pointer.active = false;
    if (reducedMotion.matches) draw();
  }, { passive: true });
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener?.("change", update);
  resize();
})();
