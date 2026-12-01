/* ============================================================
   webgl-scenes.js — Three.js WebGL 3D Centerpieces + Canvas 2D Fallbacks
   Skill 3D Gyroscopic Energy Constellation anchored over hand (p4)
   ============================================================ */
(function () {
  var Z = window.ZK3D;
  if (!Z) return;

  function makeGlowSprite(THREE) {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.32, "rgba(255,255,255,0.68)");
    g.addColorStop(0.7, "rgba(255,255,255,0.16)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /* Home backdrop runs purely via lightweight CSS ambient layers (no heavy WebGL wireframe) */

  /* ========================================================================
     SCENE 3: SKILL 3D GYROSCOPIC ENERGY CONSTELLATION (p4, anchored over hand)
     ======================================================================== */
  function mountSkillWebgl(stageEl) {
    var noop = {
      setColor: function () {},
      pulse: function () {},
      setTilt: function () {},
      destroy: function () {},
    };
    if (!stageEl || Z.isReduced || Z.tier !== "webgl" || !Z.hasThree()) return noop;

    var THREE = window.THREE;
    var canvas = document.createElement("canvas");
    canvas.className = "sk-webgl";
    canvas.setAttribute("aria-hidden", "true");
    var orbitEl = stageEl.querySelector(".sk-orbit");
    if (orbitEl) stageEl.insertBefore(canvas, orbitEl);
    else stageEl.appendChild(canvas);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch (e) {
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      return noop;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    camera.position.set(0, 0, 7.6);

    var root = new THREE.Group();
    scene.add(root);

    var r1Geo = new THREE.TorusGeometry(2.38, 0.016, 8, 72);
    var r1Mat = new THREE.MeshBasicMaterial({ color: 0x14181f, transparent: true, opacity: 0.24 });
    var r1 = new THREE.Mesh(r1Geo, r1Mat);
    root.add(r1);

    var r2Geo = new THREE.TorusGeometry(1.82, 0.014, 8, 64);
    var r2Mat = new THREE.MeshBasicMaterial({ color: 0xd9731f, transparent: true, opacity: 0.34 });
    var r2 = new THREE.Mesh(r2Geo, r2Mat);
    r2.rotation.x = 0.78;
    root.add(r2);

    var r3Geo = new THREE.TorusGeometry(1.24, 0.012, 8, 56);
    var r3Mat = new THREE.MeshBasicMaterial({ color: 0x14181f, transparent: true, opacity: 0.18 });
    var r3 = new THREE.Mesh(r3Geo, r3Mat);
    r3.rotation.y = 1.05;
    r3.rotation.x = -0.52;
    root.add(r3);

    var isMobile = window.innerWidth <= 820;
    var count = isMobile ? 28 : 40;
    var pts = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var u = Math.random(),
        v = Math.random();
      var theta = u * Math.PI * 2;
      var phi = Math.acos(2 * v - 1);
      var rad = 1.48 + Math.random() * 1.1;
      pts[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pts[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
      pts[i * 3 + 2] = rad * Math.cos(phi);
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    var sprite = makeGlowSprite(THREE);
    var pMat = new THREE.PointsMaterial({
      color: 0xd9731f,
      size: isMobile ? 0.13 : 0.15,
      map: sprite,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    var cloud = new THREE.Points(pGeo, pMat);
    root.add(cloud);

    var curCol = new THREE.Color("#14181f");
    var tgtCol = new THREE.Color("#14181f");
    var tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      burst = 0;
    var alive = true,
      raf = 0,
      lastSk = 0;

    function syncPosition() {
      if (!orbitEl || !canvas.isConnected) return;
      var cs = getComputedStyle(orbitEl);
      canvas.style.left = cs.left;
      canvas.style.top = cs.top;
      var w = Math.min(480, Math.max(160, canvas.clientWidth));
      var h = Math.min(480, Math.max(160, canvas.clientHeight));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
    }
    syncPosition();
    window.addEventListener("resize", syncPosition, { passive: true });
    requestAnimationFrame(function () {
      canvas.classList.add("is-live");
    });

    var pgEl = document.getElementById("pg");
    function loop(now) {
      if (!alive || !canvas.isConnected) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden || (pgEl && pgEl.classList.contains("sk-scrolled")) || now - lastSk < 32)
        return;
      lastSk = now;
      var t = now * 0.001;
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      burst *= 0.9;
      curCol.lerp(tgtCol, 0.1);
      r1Mat.color.copy(curCol);
      r2Mat.color.copy(curCol);
      r3Mat.color.copy(curCol);
      pMat.color.copy(curCol);

      r1.rotation.x = 0.55 + cy * 0.65 + t * 0.25;
      r1.rotation.y = cx * 0.75 + t * 0.32;
      r2.rotation.x = -0.68 - cy * 0.55 - t * 0.36;
      r2.rotation.z = t * 0.28 + cx * 0.45;
      r3.rotation.y = t * 0.42 + burst * 1.4;
      r3.rotation.x = t * 0.26;
      cloud.rotation.y = -t * 0.18 + cx * 0.6;
      cloud.rotation.x = cy * 0.5;
      root.scale.setScalar(1 + burst * 0.2);

      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(loop);

    return {
      setColor: function (hex) {
        try {
          if (hex) tgtCol.set(hex);
        } catch (e) {}
      },
      pulse: function (strength) {
        burst = Math.min(1.5, burst + (strength || 0.75));
      },
      setTilt: function (nx, ny) {
        tx = nx || 0;
        ty = ny || 0;
      },
      destroy: function () {
        alive = false;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener("resize", syncPosition);
        r1Geo.dispose();
        r1Mat.dispose();
        r2Geo.dispose();
        r2Mat.dispose();
        r3Geo.dispose();
        r3Mat.dispose();
        pGeo.dispose();
        pMat.dispose();
        sprite.dispose();
        renderer.dispose();
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      },
    };
  }

  Z.mountSkillWebgl = mountSkillWebgl;
})();
