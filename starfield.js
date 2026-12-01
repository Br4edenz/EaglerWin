(() => {
  const appShell = document.querySelector(".app-shell");
  if (!appShell) return;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, active: false };
  let trailParticles = [];
  const colors = [
    { fill: "rgba(196, 166, 106, 0.6)", line: "196, 166, 106" },
    { fill: "rgba(140, 117, 183, 0.57)", line: "140, 117, 183" },
    { fill: "rgba(240, 238, 233, 0.52)", line: "240, 238, 233" }
  ];
  let trailColors = ["196, 166, 106", "140, 117, 183"];
  const maxTrailDistance = 10;
  let particles = [];
  let width = 0;
  let height = 0;
  let frameId = 0;
  let lastTrailSpawn = 0;

  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;z-index:0;width:100%;height:100%;pointer-events:none";
  appShell.style.position = "relative";
  appShell.style.zIndex = "1";
  document.body.prepend(canvas);

  function syncThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    const gold = styles.getPropertyValue("--gold-rgb").trim() || "196, 166, 106";
    const violet = styles.getPropertyValue("--violet-rgb").trim() || "140, 117, 183";
    colors[0] = { fill: `rgba(${gold}, 0.6)`, line: gold };
    colors[1] = { fill: `rgba(${violet}, 0.57)`, line: violet };
    trailColors = [gold, violet];
  }

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = Math.min(96, Math.max(34, Math.round((width * height) / 21000)));
    particles = Array.from({ length: count }, () => {
      const colorIndex = Math.floor(Math.random() * colors.length);
      const speed = 0.035 + Math.random() * 0.11;
      const angle = Math.random() * Math.PI * 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1 + Math.random() * 1.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        colorIndex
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
      const color = colors[particle.colorIndex];
      context.fillStyle = color.fill;
      context.shadowColor = color.fill;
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
      context.strokeStyle = `rgba(${color.line}, ${opacity})`;
      context.lineWidth = 1.6;
      context.moveTo(pointer.x, pointer.y);
      context.lineTo(particle.x, particle.y);
      context.stroke();
    }

    const now = performance.now();
    for (let index = trailParticles.length - 1; index >= 0; index -= 1) {
      const particle = trailParticles[index];
      if (now - particle.born >= particle.lifetime) {
        trailParticles.splice(index, 1);
        continue;
      }

      const progress = (now - particle.born) / particle.lifetime;
      const opacity = 1 - progress;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.rotation += particle.spin;
      if (Math.hypot(particle.x - pointer.x, particle.y - pointer.y) > maxTrailDistance) {
        trailParticles.splice(index, 1);
        continue;
      }

      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.globalAlpha = opacity * 0.65;
      context.fillStyle = `rgb(${particle.color})`;
      context.shadowColor = `rgb(${particle.color})`;
      context.shadowBlur = 3;
      context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
      context.restore();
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
    if (reducedMotion.matches) trailParticles = [];
    if (reducedMotion.matches || document.hidden) draw();
    else frameId = window.requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", event => {
    const deltaX = event.clientX - pointer.x;
    const deltaY = event.clientY - pointer.y;
    const distance = Math.hypot(deltaX, deltaY);

    if (!reducedMotion.matches) {
      const now = performance.now();
      const movingFast = distance > 12;
      if (movingFast) {
        trailParticles = trailParticles.filter(particle =>
          Math.hypot(particle.x - event.clientX, particle.y - event.clientY) <= 6
        );
      }

      const spawnInterval = movingFast ? 40 : 20;
      if (now - lastTrailSpawn >= spawnInterval) {
        trailParticles.push({
          x: event.clientX,
          y: event.clientY,
          size: 1.2 + Math.random() * 0.8,
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.08,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -0.05 - Math.random() * 0.15,
          color: trailColors[Math.floor(Math.random() * trailColors.length)],
          born: now,
          lifetime: 160 + Math.random() * 80
        });
        lastTrailSpawn = now;
      }

      if (trailParticles.length > 24) trailParticles.splice(0, trailParticles.length - 24);
    }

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
  window.addEventListener("site-theme-change", syncThemeColors);
  syncThemeColors();
  resize();
})();
