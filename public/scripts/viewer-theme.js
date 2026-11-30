/* Bind display backgrounds, not model materials or scientific color scales. */
(() => {
  if (globalThis.BTSViewer) return;
  const root = document.documentElement;
  const tracked = new WeakSet();
  const constructors = new WeakMap();
  let palette, previous;
  function sync() {
    const mode = root.dataset.theme;
    if (mode === previous && palette) return;
    previous = mode;
    const css = getComputedStyle(root).getPropertyValue('--viewer-bg').trim();
    palette = /^#[0-9a-f]{6}$/i.test(css) ? css : mode === 'dark' ? '#302f2d' : '#e8dfce';
    window.dispatchEvent(new Event('bts:viewer-theme'));
  }
  new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['data-theme']});
  window.addEventListener('bts:themechange', sync);
  function color() {
    if (!palette) sync();
    return palette;
  }
  function attach(renderer) {
    if (tracked.has(renderer)) return renderer;
    const canvas = renderer.domElement;
    if (!canvas?.dataset || typeof renderer.render !== 'function') return renderer;
    tracked.add(renderer);
    canvas.setAttribute('data-bts-3d','');
    const raw = renderer.render.bind(renderer);
    const dispose = renderer.dispose.bind(renderer);
    let active = true, last = null, raf = 0, tint, originalClear;
    renderer.render = (scene, camera) => {
      if (!active || !canvas.isConnected || renderer.getRenderTarget() || renderer.xr?.isPresenting ||
          canvas.hasAttribute('data-bts-preserve-backdrop') || scene.userData?.preserveBackdrop) return raw(scene,camera);
      if (renderer.getScissorTest?.()) last = null;
      else last = [scene,camera];
      const matte = scene.background;
      if (matte && !matte.isColor) return raw(scene,camera); // authored environment sky or image
      const fog = scene.fog?.color;
      const alpha = renderer.getClearAlpha();
      if (matte?.isColor) {
        tint = (tint ?? matte.clone()).setStyle(color());
        scene.background = tint;
        if (fog?.equals(matte)) scene.fog.color = tint;
      } else {
        // Capture the original Color object without requiring a particular Three version.
        if (!originalClear) renderer.getClearColor({copy(value) { originalClear = value.clone(); return this; }});
        else renderer.getClearColor(originalClear);
        renderer.setClearColor(color(),alpha);
      }
      const backdrop = scene.children?.find(object => object.userData?.viewerMatte);
      const wasVisible = backdrop?.visible;
      if (backdrop) backdrop.visible = false;
      try { return raw(scene,camera); }
      finally {
        if (backdrop) backdrop.visible = wasVisible;
        scene.background = matte;
        if (fog) scene.fog.color = fog;
        if (!matte && originalClear) renderer.setClearColor(originalClear,alpha);
      }
    };
    const redraw = () => {
      if (raf || !last || !canvas.isConnected) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (active && last && canvas.isConnected && !renderer.getScissorTest?.()) renderer.render(...last);
      });
    };
    window.addEventListener('bts:viewer-theme',redraw);
    renderer.dispose = () => {
      active = false; last = null;
      window.removeEventListener('bts:viewer-theme',redraw);
      if (raf) cancelAnimationFrame(raf);
      dispose();
    };
    return renderer;
  }
  function constructorFor(Renderer) {
    let themed = constructors.get(Renderer);
    if (!themed) {
      themed = new Proxy(Renderer, {construct(target,args,newTarget) { return attach(Reflect.construct(target,args,newTarget)); }});
      constructors.set(Renderer,themed);
    }
    return themed;
  }
  function rgb() { return color().slice(1).match(/../g).map(v => parseInt(v,16)/255); }
  function clearGL(gl, r,g,b,a) {
    if (gl.canvas instanceof HTMLCanvasElement) gl.canvas.setAttribute('data-bts-3d','');
    if (!gl.canvas?.isConnected || gl.getParameter(gl.FRAMEBUFFER_BINDING)) return gl.clearColor(r,g,b,a);
    gl.clearColor(...rgb(),a);
  }
  globalThis.BTSViewer = Object.freeze({attach,constructorFor,color,rgb,clearGL});
})();
