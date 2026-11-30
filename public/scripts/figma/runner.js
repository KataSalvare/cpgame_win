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

    const captureStyle = document.createElement("style");
    captureStyle.textContent = "#preview-container { width: 1920px !important; height: 1080px !important; transform: none !important; transform-origin: top left !important; }";
    document.head.appendChild(captureStyle);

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
      captureStyle.remove();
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

    // Native choice controls are painted by the browser and may be omitted by
    // Figma's DOM importer. Replace their visible paint only during capture.
    const radioControls = Array.from(container.querySelectorAll('input[type="radio"], input[type="checkbox"]'))
      .filter((input) => {
        const style = window.getComputedStyle(input);
        const rect = input.getBoundingClientRect();
        return style.appearance !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
      })
      .map((input) => {
        const style = window.getComputedStyle(input);
        const rect = input.getBoundingClientRect();
        const marker = document.createElement("span");
        const accent = style.accentColor === "auto" ? "#374151" : style.accentColor;
        const checkbox = input.type === "checkbox";
        Object.assign(marker.style, {
          display: "inline-flex", flex: "none", boxSizing: "border-box",
          width: `${rect.width}px`, height: `${rect.height}px`, margin: style.margin,
          border: `1px solid ${input.checked ? accent : "#767676"}`,
          borderRadius: checkbox ? "2px" : "50%", background: checkbox && input.checked ? accent : "#fff", alignItems: "center", justifyContent: "center",
          opacity: input.disabled ? "0.5" : "1",
        });
        if (input.checked) {
          const dot = document.createElement("span");
          if (checkbox) {
            dot.textContent = "✓";
            Object.assign(dot.style, { color: "#fff", font: `bold ${Math.max(9, rect.height - 2)}px Arial`, lineHeight: "1" });
          } else {
            Object.assign(dot.style, { display: "block", width: "50%", height: "50%", borderRadius: "50%", background: accent });
          }
          marker.appendChild(dot);
        }
        const savedStyle = input.getAttribute("style");
        input.before(marker);
        input.style.display = "none";
        return { input, marker, savedStyle };
      });

    // Select labels and native arrows are also browser-painted. Use the
    // selected option and a vector arrow while the Figma capture runs.
    const selectControls = Array.from(container.querySelectorAll("select"))
      .filter((select) => {
        const style = window.getComputedStyle(select);
        const rect = select.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0 && !select.multiple && select.size <= 1;
      })
      .map((select) => {
        const style = window.getComputedStyle(select);
        const rect = select.getBoundingClientRect();
        const marker = document.createElement("div");
        Object.assign(marker.style, {
          display: "flex", boxSizing: "border-box", alignItems: "center", justifyContent: "space-between",
          width: `${rect.width}px`, height: `${rect.height}px`, margin: style.margin,
          padding: style.padding, border: style.border, borderRadius: style.borderRadius,
          background: style.backgroundColor, color: style.color, font: style.font,
          opacity: style.opacity, overflow: "hidden", gap: "8px",
        });
        const text = document.createElement("span");
        text.textContent = select.selectedOptions[0]?.textContent ?? "";
        Object.assign(text.style, { overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" });
        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        arrow.setAttribute("width", "12"); arrow.setAttribute("height", "12"); arrow.setAttribute("viewBox", "0 0 12 12");
        arrow.style.flex = "none";
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M2.5 4.5 6 8l3.5-3.5"); path.setAttribute("fill", "none");
        path.setAttribute("stroke", style.color); path.setAttribute("stroke-width", "1.2");
        arrow.appendChild(path); marker.append(text, arrow);
        const savedStyle = select.getAttribute("style");
        select.before(marker);
        select.style.display = "none";
        return { select, marker, savedStyle };
      });

    // Materialize the centered content's computed margins: Figma does not
    // retain auto margins when it rebuilds the surrounding layout.
    const centeredPages = Array.from(container.querySelectorAll(".woodpecker-page"))
      .map((element) => ({ element, style: element.getAttribute("style"), computed: window.getComputedStyle(element) }));
    centeredPages.forEach(({ element, computed }) => {
      element.style.marginLeft = computed.marginLeft;
      element.style.marginRight = computed.marginRight;
    });

    // The active tab indicator is a pseudo-element, which the importer omits.
    const tabIndicators = Array.from(container.querySelectorAll(".woodpecker-tabs .theme-category-tabs__tab.is-active"))
      .flatMap((element) => {
        const pseudo = window.getComputedStyle(element, "::after");
        if (pseudo.content === "none" || pseudo.display === "none") return [];
        const indicator = document.createElement("span");
        Object.assign(indicator.style, {
          position: "absolute", left: pseudo.left, right: pseudo.right,
          bottom: pseudo.bottom, height: pseudo.height,
          borderRadius: pseudo.borderRadius, background: pseudo.backgroundColor,
        });
        element.appendChild(indicator);
        return [indicator];
      });

    // The capture importer does not preserve CSS multi-column layout. Freeze
    // each ticket at its rendered position so both masonry columns survive.
    const ticketLists = Array.from(container.querySelectorAll(".woodpecker-ticket-list"))
      .filter((element) => parseInt(window.getComputedStyle(element).columnCount, 10) > 1)
      .map((element) => ({
        element,
        style: element.getAttribute("style"),
        rect: element.getBoundingClientRect(),
        children: Array.from(element.children).map((child) => ({
          element: child,
          style: child.getAttribute("style"),
          rect: child.getBoundingClientRect(),
        })),
      }));
    ticketLists.forEach(({ element, rect, children }) => {
      element.style.position = "relative";
      element.style.height = `${rect.height}px`;
      element.style.columnCount = "auto";
      children.forEach(({ element: child, rect: childRect }) => {
        child.style.position = "absolute";
        child.style.left = `${childRect.left - rect.left - element.clientLeft}px`;
        child.style.top = `${childRect.top - rect.top - element.clientTop}px`;
        child.style.width = `${childRect.width}px`;
        child.style.margin = "0";
      });
    });

    // Figma imports display: contents as a real container, so its children no
    // longer participate in the message list's flex alignment. Give message
    // groups the same column alignment and spacing while capturing.
    const messageGroups = Array.from(container.querySelectorAll(".chat-message-group"))
      .filter((element) => window.getComputedStyle(element).display === "contents")
      .map((element) => ({ element, style: element.getAttribute("style") }));
    messageGroups.forEach(({ element }) => {
      const parentStyle = window.getComputedStyle(element.parentElement);
      element.style.display = "flex";
      element.style.flexDirection = "column";
      element.style.width = `${element.parentElement.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight)}px`;
      element.style.gap = parentStyle.rowGap;
      element.style.alignItems = element.querySelector(":scope > .social-message.is-self") ? "flex-end" : "flex-start";
    });
    const selfMessages = messageGroups.flatMap(({ element }) => {
      const message = element.querySelector(":scope > .social-message.is-self");
      if (!message) return [];
      const groupRect = element.getBoundingClientRect();
      const messageRect = message.getBoundingClientRect();
      const saved = { element: message, style: message.getAttribute("style") };
      element.style.height = `${groupRect.height}px`;
      element.style.position = "relative";
      message.style.position = "absolute";
      message.style.top = `${messageRect.top - groupRect.top}px`;
      message.style.right = "0";
      message.style.width = `${messageRect.width}px`;
      return [saved];
    });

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
        parentWidth: element.parentElement?.getBoundingClientRect().width,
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

    // Keep the original flow space when a sticky element becomes absolute.
    // Pin its parent's measured width first: removing a wide sticky child can
    // otherwise make an auto-sized flex parent shrink around its remaining items.
    const stickyParents = new Map();
    stickyElements.filter(({ stuck }) => stuck).forEach(({ element, parentWidth }) => {
      const parent = element.parentElement;
      if (!parent || stickyParents.has(parent)) return;
      stickyParents.set(parent, parent.getAttribute("style"));
      parent.style.boxSizing = "border-box";
      parent.style.width = `${parentWidth}px`;
    });
    const placeholders = [];
    stickyElements.forEach(({ element, rect, stuck }) => {
      const computed = window.getComputedStyle(element);
      const margin = computed.margin;
      const placeholder = stuck ? document.createElement("div") : null;
      element.style.position = stuck ? "absolute" : "relative";
      element.style.boxSizing = "border-box";
      element.style.width = `${rect.width}px`;
      element.style.top = "0px";
      element.style.left = "0px";
      element.style.right = "auto";
      element.style.bottom = "auto";
      if (placeholder) {
        Object.assign(placeholder.style, { boxSizing: "border-box", width: `${rect.width}px`, height: `${rect.height}px`, margin, flex: "none", opacity: "0" });
        element.before(placeholder);
        placeholders.push(placeholder);
      }
    });
    const flowRects = stickyElements.map(({ element }) => element.getBoundingClientRect());
    stickyElements.forEach(({ element, rect, stuck }, index) => {
      if (!stuck) return;
      const flowRect = flowRects[index];
      element.style.top = `${rect.top - flowRect.top}px`;
      element.style.left = `${rect.left - flowRect.left}px`;
    });

    return () => {
      radioControls.forEach(({ input, marker, savedStyle }) => {
        marker.remove();
        if (savedStyle === null) input.removeAttribute("style");
        else input.setAttribute("style", savedStyle);
      });
      selectControls.forEach(({ select, marker, savedStyle }) => {
        marker.remove();
        if (savedStyle === null) select.removeAttribute("style");
        else select.setAttribute("style", savedStyle);
      });
      placeholders.forEach((element) => element.remove());
      stickyElements.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      });
      stickyParents.forEach((style, element) => {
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
      messageGroups.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      });
      selfMessages.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      });
      ticketLists.forEach(({ element, style, children }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
        children.forEach(({ element: child, style: childStyle }) => {
          if (childStyle === null) child.removeAttribute("style");
          else child.setAttribute("style", childStyle);
        });
      });
      tabIndicators.forEach((element) => element.remove());
      centeredPages.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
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
