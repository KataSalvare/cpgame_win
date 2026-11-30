(async (selector = "body") => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const withTimeout = (promise, ms) =>
    Promise.race([
      promise,
      new Promise((resolve) => setTimeout(resolve, ms)),
    ]);

  async function ensureCaptureScript() {
    if (window.figma?.captureForDesign) return;

    if (window.__figmaCaptureLoading) {
      await window.__figmaCaptureLoading;
      return;
    }

    window.__figmaCaptureLoading = (async () => {
      const res = await fetch("/scripts/figma/capture.js");
      if (!res.ok) {
        throw new Error(`Failed to load capture.js: ${res.status}`);
      }

      const scriptText = await res.text();
      const scriptEl = document.createElement("script");
      scriptEl.textContent = scriptText;
      document.head.appendChild(scriptEl);

      await withTimeout(
        new Promise((resolve, reject) => {
          const start = Date.now();

          (function check() {
            if (window.figma?.captureForDesign) return resolve();
            if (Date.now() - start > 5000) {
              return reject(new Error("captureForDesign did not initialize in time"));
            }
            setTimeout(check, 50);
          })();
        }),
        5500
      );
    })();

    try {
      await window.__figmaCaptureLoading;
    } finally {
      delete window.__figmaCaptureLoading;
    }
  }

  async function triggerLazyLoad(container) {
    const originalX = container ? container.scrollLeft : window.scrollX;
    const originalY = container ? container.scrollTop : window.scrollY;
    const step = Math.max(400, Math.floor((container?.clientHeight || window.innerHeight) * 0.8));

    let lastHeight = 0;
    let stableRounds = 0;
    let y = 0;

    const scrollContainer = container || window;
    const getScrollHeight = () => {
      if (container) {
        return container.scrollHeight;
      }
      return Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
    };

    while (stableRounds < 2) {
      const currentHeight = getScrollHeight();

      if (currentHeight === lastHeight) {
        stableRounds += 1;
      } else {
        stableRounds = 0;
        lastHeight = currentHeight;
      }

      for (; y < currentHeight; y += step) {
        if (container) {
          container.scrollTo({ top: y, behavior: "auto" });
        } else {
          window.scrollTo({ top: y, behavior: "auto" });
        }
        await sleep(180);
      }

      await sleep(500);
    }

    if (container) {
      container.scrollTo({ left: originalX, top: originalY, behavior: "auto" });
    } else {
      window.scrollTo({ left: originalX, top: originalY, behavior: "auto" });
    }
    await sleep(300);

    return { originalX, originalY };
  }

  function prepareCanonicalCanvas(container) {
    if (!container) return () => {};

    const wrapper = container.parentElement;
    const savedContainerStyle = container.getAttribute("style");
    const savedWrapperStyle = wrapper?.getAttribute("style");
    if (!container.style.transform.startsWith("scale(")) return () => {};

    const scrollAreas = Array.from(
      container.querySelectorAll(".prototype-content-scroll")
    ).map((element) => ({ element, top: element.scrollTop, left: element.scrollLeft }));

    // The workbench scales the 1920×1080 canvas with CSS transforms. Figma's
    // DOM capture reads layout coordinates, so capture at the unscaled size.
    if (wrapper) {
      wrapper.style.width = "1920px";
      wrapper.style.height = "1080px";
    }
    container.style.width = "1920px";
    container.style.height = "1080px";
    container.style.transform = "none";
    container.style.transformOrigin = "top left";

    return () => {
      if (savedContainerStyle === null) container.removeAttribute("style");
      else container.setAttribute("style", savedContainerStyle);
      if (wrapper) {
        if (savedWrapperStyle === null) wrapper.removeAttribute("style");
        else wrapper.setAttribute("style", savedWrapperStyle);
      }
      scrollAreas.forEach(({ element, top, left }) => {
        element.scrollTo({ top, left, behavior: "auto" });
      });
    };
  }

  function freezeVisibleLayoutForCapture(container) {
    if (!container) return () => {};

    const scrollAreas = Array.from(container.querySelectorAll("*"))
      .filter((element) => {
        const style = window.getComputedStyle(element);
        const canScrollX = /auto|scroll/.test(style.overflowX);
        const canScrollY = /auto|scroll/.test(style.overflowY);
        return (canScrollX && element.scrollWidth > element.clientWidth + 1)
          || (canScrollY && element.scrollHeight > element.clientHeight + 1);
      })
      .map((element) => ({
        element,
        top: element.scrollTop,
        left: element.scrollLeft,
        style: element.getAttribute("style"),
        children: Array.from(element.children).map((child) => ({
          element: child,
          style: child.getAttribute("style"),
          rect: child.getBoundingClientRect(),
        })),
        rect: element.getBoundingClientRect(),
      }))
      .filter(({ top, left }) => top > 1 || left > 1);

    const stickyElements = Array.from(container.querySelectorAll("*"))
      .filter((element) => window.getComputedStyle(element).position === "sticky")
      .map((element) => ({
        element,
        style: element.getAttribute("style"),
        rect: element.getBoundingClientRect(),
      }));

    // Measure each element's normal flow position before changing any scroll
    // containers. A sticky element at its normal position must retain its space.
    stickyElements.forEach(({ element }) => {
      element.style.position = "relative";
      element.style.top = "0px";
      element.style.bottom = "auto";
    });
    stickyElements.forEach((item) => {
      const normal = item.element.getBoundingClientRect();
      item.stuck = Math.abs(item.rect.top - normal.top) > 1 || Math.abs(item.rect.left - normal.left) > 1;
      if (item.style === null) item.element.removeAttribute("style");
      else item.element.setAttribute("style", item.style);
    });

    // Figma's capture format records the selected root's scroll offset, but
    // not offsets from nested scroll areas. Move each scrolled area's content
    // by that offset so the imported frame matches the visible viewport.
    scrollAreas.forEach(({ element, rect, children }) => {
      element.style.position = "relative";
      children.forEach(({ element: child, rect: childRect }) => {
        child.style.position = "absolute";
        child.style.left = `${childRect.left - rect.left - element.clientLeft}px`;
        child.style.top = `${childRect.top - rect.top - element.clientTop}px`;
        child.style.width = `${childRect.width}px`;
        child.style.height = `${childRect.height}px`;
        child.style.margin = "0";
      });
      element.style.overflow = "hidden";
      element.scrollTo({ left: 0, top: 0, behavior: "auto" });
    });

    // Sticky positioning depends on a live scroll container and is not
    // represented consistently by Figma. Keep the element in flow, then
    // offset it to the exact position it occupied in the browser viewport.
    stickyElements.forEach(({ element, rect, stuck }) => {
      element.style.position = stuck ? "absolute" : "relative";
      element.style.boxSizing = "border-box";
      element.style.width = `${rect.width}px`;
      element.style.top = "0px";
      element.style.left = "0px";
      element.style.right = "auto";
      element.style.bottom = "auto";
    });
    const flowRects = stickyElements.map(({ element }) => element.getBoundingClientRect());
    stickyElements.forEach(({ element, rect, stuck }, index) => {
      if (!stuck) return;
      const flowRect = flowRects[index];
      element.style.top = `${rect.top - flowRect.top}px`;
      element.style.left = `${rect.left - flowRect.left}px`;
    });

    return () => {
      stickyElements.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      });
      scrollAreas.forEach(({ element, style, children, top, left }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
        children.forEach(({ element: child, style: childStyle }) => {
          if (childStyle === null) child.removeAttribute("style");
          else child.setAttribute("style", childStyle);
        });
        element.scrollTo({ left, top, behavior: "auto" });
      });
    };
  }

  async function waitForImages(container) {
    const images = container 
      ? Array.from(container.querySelectorAll("img") || [])
      : Array.from(document.images || []);

    await Promise.allSettled(
      images.map((img) => {
        if (img.complete) return Promise.resolve();

        return withTimeout(
          new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          }),
          4000
        );
      })
    );
  }

  async function waitForFonts() {
    if (!document.fonts?.ready) return;
    await withTimeout(document.fonts.ready, 3000);
  }

  try {
    await ensureCaptureScript();

    const container = selector ? document.querySelector(selector) : null;
    const restoreCanvas = prepareCanonicalCanvas(container);
    try {
      const contentViewport = container?.querySelector(".prototype-content-scroll") || container;
      await triggerLazyLoad(contentViewport);
      await waitForImages(container);
      await waitForFonts();
      await sleep(500);

      const restoreVisibleLayout = freezeVisibleLayoutForCapture(container);
      try {
        return await window.figma.captureForDesign({
          selector: selector,
        });
      } finally {
        restoreVisibleLayout();
      }
    } finally {
      restoreCanvas();
    }
  } catch (error) {
    console.error("[captureForDesign] failed:", error);
    throw error;
  }
});
