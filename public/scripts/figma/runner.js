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

  async function materializeRankingMedals(container) {
    if (!container) return () => {};
    const layers = await Promise.all(Array.from(container.querySelectorAll('.ranking-top-card')).map(async (card) => {
      const pseudo = getComputedStyle(card, '::before');
      const match = pseudo.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
      if (!match || pseudo.display === 'none') return null;
      const source = new Image();
      source.src = match[1];
      try { await source.decode(); } catch { return null; }
      const canvas = document.createElement('canvas');
      canvas.width = source.naturalWidth;
      canvas.height = source.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) return null;
      context.filter = pseudo.filter === 'none' ? 'none' : pseudo.filter;
      context.drawImage(source, 0, 0);
      const layer = document.createElement('img');
      layer.src = canvas.toDataURL('image/png');
      layer.alt = '';
      layer.setAttribute('aria-hidden', 'true');
      Object.assign(layer.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
      card.prepend(layer);
      return layer;
    }));
    return () => layers.forEach((layer) => layer?.remove());
  }

  function materializeRankingRowAccents(container) {
    if (!container) return () => {};
    const layers = Array.from(container.querySelectorAll('.ranking-row:not(.ranking-header)')).flatMap((row) => {
      const pseudo = getComputedStyle(row, '::before');
      if (pseudo.content === 'none' || pseudo.display === 'none' || !parseFloat(pseudo.width)) return [];
      const layer = document.createElement('span');
      layer.setAttribute('aria-hidden', 'true');
      Object.assign(layer.style, {
        position: 'absolute', top: '0', bottom: '0', left: '0', width: pseudo.width,
        backgroundImage: pseudo.backgroundImage, backgroundColor: pseudo.backgroundColor,
        pointerEvents: 'none',
      });
      row.prepend(layer);
      return [layer];
    });
    return () => layers.forEach((layer) => layer.remove());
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

    // Mixed inline text and mention pills can overlap after Figma imports the
    // paragraph. Preserve each rendered line and pill at its measured position.
    const mentionMessages = Array.from(container.querySelectorAll('.social-message__text:has(.mention-text--received), .social-message__text:has(.mention-text--sent)'))
      .flatMap((message) => {
        const bounds = message.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return [];
        const style = message.getAttribute('style');
        const color = getComputedStyle(message).color;
        const copies = [];
        const mentions = [];
        const place = (copy, rect) => {
          Object.assign(copy.style, { position: 'absolute', left: `${rect.left - bounds.left - message.clientLeft}px`, top: `${rect.top - bounds.top - message.clientTop}px`, margin: '0' });
          copies.push(copy);
        };
        Array.from(message.childNodes).forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const rect = node.getBoundingClientRect();
            const copy = node.cloneNode(true);
            place(copy, rect);
            Object.assign(copy.style, { width: `${rect.width}px`, height: `${rect.height}px`, boxSizing: 'border-box', whiteSpace: 'nowrap', visibility: 'visible' });
            mentions.push({ node, style: node.getAttribute('style') });
          } else if (node.nodeType === Node.TEXT_NODE && node.textContent) {
            const range = document.createRange();
            let start = 0;
            while (start < node.length) {
              range.setStart(node, start);
              range.setEnd(node, start + 1);
              const first = range.getBoundingClientRect();
              let end = start + 1;
              while (end < node.length) {
                range.setEnd(node, end + 1);
                if (range.getClientRects().length > 1) break;
                end++;
              }
              range.setEnd(node, end);
              const rect = range.getBoundingClientRect();
              if (rect.width && first.height) {
                const copy = document.createElement('span');
                copy.textContent = node.textContent.slice(start, end);
                place(copy, rect);
                Object.assign(copy.style, { color, whiteSpace: 'pre', lineHeight: 'normal' });
              }
              start = end;
            }
          }
        });
        message.style.position = 'relative';
        message.style.color = 'transparent';
        mentions.forEach(({ node }) => { node.style.visibility = 'hidden'; });
        copies.forEach((copy) => message.appendChild(copy));
        return [{ message, style, mentions, copies }];
      });

    // Materialize the guide's nested scale as actual layout sizes. Figma's
    // importer does not consistently apply transforms or CSS zoom to children.
    const frameworkSamples = Array.from(container.querySelectorAll('.framework-preview-scale > .game-companion-client'))
      .flatMap((element) => {
        const rect = element.getBoundingClientRect();
        const scale = element.offsetWidth ? rect.width / element.offsetWidth : 1;
        if (!(scale > 0 && scale < 1)) return [];
        const items = [element, ...element.querySelectorAll('*')].map((node) => {
          const computed = getComputedStyle(node);
          const properties = [];
          for (const name of computed) {
            if (name.startsWith('--') || name === 'transform' || name === 'transform-origin') continue;
            const value = computed.getPropertyValue(name);
            if (/[-\d.]px\b/.test(value) && !/url\(/.test(value)) {
              properties.push([name, value.replace(/(-?(?:\d+\.?\d*|\.\d+))px\b/g, (_, n) => `${Number(n) * scale}px`)]);
            }
          }
          return { node, style: node.getAttribute('style'), properties };
        });
        items.forEach(({ node, properties }) => properties.forEach(([name, value]) => node.style.setProperty(name, value, 'important')));
        element.style.setProperty('transform', 'none', 'important');
        return [{ items }];
      });
    const frameworkHeaders = Array.from(container.querySelectorAll('.framework-guide .guide-header > div:first-child'))
      .map((element) => {
        const style = element.getAttribute('style');
        const label = element.querySelector('span');
        const labelStyle = label?.getAttribute('style');
        const labelWidth = label ? Math.max(300, label.getBoundingClientRect().width + 8) : 0;
        element.style.width = `${Math.max(element.getBoundingClientRect().width, labelWidth)}px`;
        element.style.flexShrink = '0';
        if (label) Object.assign(label.style, { display: 'block', width: `${labelWidth}px`, whiteSpace: 'nowrap' });
        return { element, style, label, labelStyle };
      });

    // The member grid uses display: contents and flex order to overlap the
    // level badge with the avatar. Preserve the actual positions for Figma.
    const groupMembers = Array.from(container.querySelectorAll('.group-settings-member-profile'))
      .flatMap((profile) => {
        const name = profile.querySelector('.client-user-name__text');
        const badge = profile.querySelector('.client-user-level-badge');
        if (!name || !badge || getComputedStyle(name).order !== '2') return [];
        const profileRect = profile.getBoundingClientRect();
        if (!profileRect.width || !profileRect.height) return [];
        const profileStyle = profile.getAttribute('style');
        const items = [name, badge].map((element) => {
          const rect = element.getBoundingClientRect();
          const style = element.getAttribute('style');
          const copy = element.cloneNode(true);
          Object.assign(copy.style, {
            position: 'absolute', left: `${rect.left - profileRect.left - profile.clientLeft}px`,
            top: `${rect.top - profileRect.top - profile.clientTop}px`,
            width: `${rect.width}px`, height: `${rect.height}px`,
            margin: '0', boxSizing: 'border-box', visibility: 'visible',
          });
          element.style.visibility = 'hidden';
          profile.appendChild(copy);
          return { element, copy, style };
        });
        profile.style.position = 'relative';
        return [{ profile, profileStyle, items }];
      });

    // Figma loses the position of the first image in this layered background.
    // Keep the gradients and expose the illustration as a positioned image.
    const identityArtwork = Array.from(container.querySelectorAll('.identity-flow-dialog > .windows-dialog-panel__header'))
      .flatMap((header) => {
        const background = window.getComputedStyle(header).backgroundImage;
        const match = /^url\(["']?([^"')]+)["']?\),\s*/.exec(background);
        if (!match) return [];
        const style = header.getAttribute('style');
        const image = document.createElement('img');
        const height = 132;
        const width = height * 250 / 242;
        image.src = match[1];
        image.alt = '';
        Object.assign(image.style, {
          position: 'absolute', left: `${header.clientWidth - 24 - width}px`,
          top: `${header.clientHeight - height}px`, width: `${width}px`, height: `${height}px`,
          maxWidth: 'none', zIndex: '0', pointerEvents: 'none',
        });
        header.style.backgroundImage = background.slice(match[0].length);
        header.prepend(image);
        return [{ header, image, style }];
      });

    // Preserve the rendered bottom alignment of the login artwork caption.
    const loginCaptions = Array.from(container.querySelectorAll('.gc-login-brand-copy'))
      .filter((element) => window.getComputedStyle(element.parentElement).position === 'relative')
      .map((element) => {
        const parent = element.parentElement;
        const rect = element.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        const style = element.getAttribute('style');
        Object.assign(element.style, {
          position: 'absolute', left: `${rect.left - parentRect.left - parent.clientLeft}px`,
          top: `${rect.top - parentRect.top - parent.clientTop}px`, width: `${rect.width}px`, margin: '0',
        });
        return { element, style };
      });

    // Custom choice controls draw their check with a pseudo-element, which
    // the Figma importer does not preserve on input elements.
    const customChecks = Array.from(container.querySelectorAll('.group-create-dialog .social-select-friend input[type="checkbox"]:checked, .companion-share-dialog .companion-share-friends input[type="checkbox"]:checked, .voice-invite-dialog .social-select-friend input[type="checkbox"]:checked'))
      .filter((input) => window.getComputedStyle(input).appearance === 'none')
      .map((input) => {
        const parent = input.parentElement;
        const rect = input.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        const style = parent.getAttribute('style');
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        marker.setAttribute('viewBox', '0 0 20 20');
        marker.setAttribute('width', String(rect.width));
        marker.setAttribute('height', String(rect.height));
        marker.innerHTML = '<path d="M5.5 10.2 8.5 13.2 14.5 7.2" fill="none" stroke="#292200" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
        Object.assign(marker.style, { position: 'absolute', left: `${rect.left - parentRect.left - parent.clientLeft}px`, top: `${rect.top - parentRect.top - parent.clientTop}px`, pointerEvents: 'none' });
        parent.style.position = 'relative';
        parent.insertBefore(marker, input);
        return { parent, marker, style };
      });

    // Native range tracks and thumbs are browser-painted and are not exported
    // by the DOM importer. Recreate their current value as ordinary shapes.
    const rangeControls = Array.from(container.querySelectorAll('input[type="range"]'))
      .filter((input) => {
        const rect = input.getBoundingClientRect();
        const computed = getComputedStyle(input);
        return rect.width > 0 && rect.height > 0 && computed.visibility !== 'hidden' && Number(computed.opacity) > 0;
      })
      .map((input) => {
        const rect = input.getBoundingClientRect();
        const computed = getComputedStyle(input);
        const min = Number(input.min || 0);
        const max = Number(input.max || 100);
        const fraction = max > min ? Math.max(0, Math.min(1, (Number(input.value) - min) / (max - min))) : 0;
        const accent = computed.accentColor === 'auto' ? '#374151' : computed.accentColor;
        const marker = document.createElement('span');
        const track = document.createElement('span');
        const fill = document.createElement('span');
        const thumb = document.createElement('span');
        Object.assign(marker.style, { position: 'relative', display: 'inline-block', flex: computed.flex, width: `${rect.width}px`, height: `${rect.height}px`, margin: computed.margin, verticalAlign: 'middle' });
        const vertical = computed.writingMode.startsWith('vertical');
        if (vertical) {
          const fromBottom = computed.direction === 'rtl';
          Object.assign(track.style, { position: 'absolute', left: '50%', top: '8px', bottom: '8px', width: '4px', marginLeft: '-2px', borderRadius: '999px', background: '#dfe2e8' });
          Object.assign(fill.style, { position: 'absolute', left: '0', width: '100%', height: `${fraction * 100}%`, [fromBottom ? 'bottom' : 'top']: '0', borderRadius: 'inherit', background: accent });
          Object.assign(thumb.style, { position: 'absolute', left: '50%', marginLeft: '-8px', [fromBottom ? 'bottom' : 'top']: `calc(${fraction * 100}% - ${fraction * 16}px)`, width: '16px', height: '16px', borderRadius: '50%', background: accent });
        } else {
          Object.assign(track.style, { position: 'absolute', left: '0', right: '0', top: '50%', height: '4px', marginTop: '-2px', borderRadius: '999px', background: '#dfe2e8' });
          Object.assign(fill.style, { display: 'block', width: `${fraction * 100}%`, height: '100%', borderRadius: 'inherit', background: accent });
          Object.assign(thumb.style, { position: 'absolute', left: `calc(${fraction * 100}% - ${fraction * 16}px)`, top: '50%', marginTop: '-8px', width: '16px', height: '16px', borderRadius: '50%', background: accent });
        }
        track.appendChild(fill);
        marker.append(track, thumb);
        const style = input.getAttribute('style');
        input.before(marker);
        input.style.display = 'none';
        return { input, marker, style };
      });

    // Native choice controls are painted by the browser and may be omitted by
    // Figma's DOM importer. Replace their visible paint only during capture.
    const radioControls = Array.from(container.querySelectorAll('input[type="radio"], input[type="checkbox"]'))
      .filter((input) => {
        const style = window.getComputedStyle(input);
        const rect = input.getBoundingClientRect();
        return style.appearance !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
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

    // Current form values are properties, rather than DOM text, and the
    // importer can otherwise capture the placeholder instead of the value.
    const textControls = Array.from(container.querySelectorAll('textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="url"], input[type="number"], input[type="password"]'))
      .filter((input) => {
        const style = window.getComputedStyle(input);
        const rect = input.getBoundingClientRect();
        return input.value && style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
      })
      .map((input) => {
        const style = window.getComputedStyle(input);
        const rect = input.getBoundingClientRect();
        const marker = document.createElement("div");
        const multiline = input.tagName === "TEXTAREA";
        Object.assign(marker.style, {
          boxSizing: "border-box", display: "flex", alignItems: multiline ? "flex-start" : "center",
          width: `${rect.width}px`, height: `${rect.height}px`, minWidth: "0", flex: style.flex,
          margin: style.margin, padding: style.padding, border: style.border, borderRadius: style.borderRadius,
          background: style.backgroundColor, color: style.color, font: style.font, lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing, textAlign: style.textAlign, overflow: "hidden",
          whiteSpace: multiline ? "pre-wrap" : "pre", overflowWrap: multiline ? "anywhere" : "normal",
        });
        marker.textContent = input.type === "password" ? "•".repeat(input.value.length) : input.value;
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
    const tabIndicators = Array.from(container.querySelectorAll(".woodpecker-tabs .theme-category-tabs__tab.is-active, .companion-tabs__tab.is-active, .workbench-notification-center__tabs button[aria-selected='true'], .wallet-ledger-category-tabs.theme-category-tabs--navigation .theme-category-tabs__tab.is-active"))
      .flatMap((element) => {
        const pseudo = window.getComputedStyle(element, "::after");
        if (pseudo.content === "none" || pseudo.display === "none") return [];
        const indicator = document.createElement("span");
        Object.assign(indicator.style, {
          position: "absolute", left: pseudo.left, right: pseudo.right,
          bottom: pseudo.bottom, width: pseudo.width, height: pseudo.height, transform: pseudo.transform,
          borderRadius: pseudo.borderRadius, background: pseudo.backgroundColor,
        });
        element.appendChild(indicator);
        return [indicator];
      });

    // Materialize white curved transitions that the importer omits.
    const topUpHeaderTransitions = Array.from(container.querySelectorAll('.premium-topup-dialog > header, .workbench-service-application-dialog > header, .bean-exchange-dialog > header, .bean-withdraw-dialog > header'))
      .flatMap((header) => {
        const pseudo = getComputedStyle(header, '::after');
        if (pseudo.content === 'none' || pseudo.display === 'none') return [];
        const shape = document.createElement('span');
        Object.assign(shape.style, {
          position: 'absolute', left: pseudo.left, right: pseudo.right, bottom: pseudo.bottom,
          height: pseudo.height, borderRadius: pseudo.borderRadius, background: pseudo.backgroundColor,
          pointerEvents: 'none',
        });
        header.appendChild(shape);
        return [shape];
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

    // Preserve right-aligned action positions when the importer drops flex-end.
    const positionedActions = Array.from(container.querySelectorAll('.workbench-global-notice .workbench-notice-actions, .game-order-drawer .order-detail-actions, .voice-tree-section-actions'))
      .flatMap((element) => {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) return [];
        const buttons = Array.from(element.children).map((button) => ({
          element: button, style: button.getAttribute('style'), rect: button.getBoundingClientRect(),
        }));
        const style = element.getAttribute('style');
        Object.assign(element.style, { position: 'relative', width: `${rect.width}px`, height: `${rect.height}px`, boxSizing: 'border-box' });
        buttons.forEach(({ element: button, rect: buttonRect }) => {
          Object.assign(button.style, {
            position: 'absolute', left: `${buttonRect.left - rect.left - element.clientLeft}px`,
            top: `${buttonRect.top - rect.top - element.clientTop}px`, width: `${buttonRect.width}px`,
            height: `${buttonRect.height}px`, margin: '0', boxSizing: 'border-box',
          });
        });
        return [{ element, style, buttons }];
      });

    // Freeze the real spacer so the importer retains bottom-aligned chats.
    const chatSpacers = Array.from(container.querySelectorAll('.chat-bottom-spacer')).map((element) => ({ element, style: element.getAttribute('style'), height: element.offsetHeight }));
    chatSpacers.forEach(({ element, height }) => {
      Object.assign(element.style, { height: `${height}px`, minHeight: `${height}px`, flex: `0 0 ${height}px` });
    });

    // Replace the native details element with its visible content for capture.
    const voiceModes = Array.from(container.querySelectorAll('.voice-mic-mode__glass'))
      .flatMap((details) => {
        const summary = details.querySelector(':scope > summary');
        if (!summary || !summary.getBoundingClientRect().width) return [];
        const computed = getComputedStyle(summary);
        const replacement = document.createElement('div');
        const face = document.createElement('div');
        for (const property of ['display', 'align-items', 'justify-content', 'gap', 'min-height', 'padding', 'overflow', 'border', 'border-radius', 'background', 'box-shadow', 'color', 'font-size', 'white-space', 'box-sizing']) {
          face.style.setProperty(property, computed.getPropertyValue(property));
        }
        replacement.style.position = 'relative';
        replacement.style.flex = '1';
        replacement.style.minWidth = '0';
        face.innerHTML = summary.innerHTML;
        replacement.appendChild(face);
        if (details.open) {
          const options = details.querySelector(':scope > .voice-mic-mode__options');
          if (options) replacement.appendChild(options.cloneNode(true));
        }
        details.replaceWith(replacement);
        return [{ details, replacement }];
      });

    // Grid self-alignment can be lost when a request card is imported.
    // Keep the action row in flow and position its controls against its right edge.
    const requestActions = Array.from(container.querySelectorAll('.workbench-overview-columns .workbench-request > .workbench-actions'))
      .flatMap((actions) => {
        const rect = actions.getBoundingClientRect();
        if (!rect.width || !rect.height) return [];
        const actionStyle = actions.getAttribute('style');
        const buttons = Array.from(actions.children).map((button) => ({
          element: button, style: button.getAttribute('style'), rect: button.getBoundingClientRect(),
        }));
        Object.assign(actions.style, {
          position: 'relative', width: '100%', height: `${rect.height}px`,
          minWidth: '0', justifySelf: 'stretch', boxSizing: 'border-box',
        });
        buttons.forEach(({ element, rect: buttonRect }) => {
          Object.assign(element.style, {
            position: 'absolute', right: `${rect.right - buttonRect.right - actions.clientLeft}px`,
            top: `${buttonRect.top - rect.top - actions.clientTop}px`, width: `${buttonRect.width}px`,
            height: `${buttonRect.height}px`, margin: '0', boxSizing: 'border-box',
          });
        });
        return [{ actions, actionStyle, buttons }];
      });

    // Native scrollbars are browser chrome and are not captured as Figma layers.
    // Materialize the invite list scrollbar for capture, retaining its current position.
    const inviteScrollbars = Array.from(container.querySelectorAll('.voice-invite-friends')).flatMap((element) => {
      const parent = element.parentElement;
      if (!parent || element.scrollHeight <= element.clientHeight + 1) return [];
      const rect = element.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const scale = rect.height / element.clientHeight || 1;
      const height = element.clientHeight;
      const thumbHeight = Math.max(20, height * height / element.scrollHeight);
      const thumbTop = (height - thumbHeight) * element.scrollTop / (element.scrollHeight - height);
      const parentStyle = parent.getAttribute('style');
      if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      const track = document.createElement('div');
      const thumb = document.createElement('div');
      Object.assign(track.style, { position: 'absolute', left: `${(rect.right - parentRect.left) / scale - 6}px`, top: `${(rect.top - parentRect.top) / scale}px`, width: '6px', height: `${height}px`, borderRadius: '6px', background: '#f2f3f9', pointerEvents: 'none', zIndex: '2' });
      Object.assign(thumb.style, { position: 'absolute', left: '0', top: `${thumbTop}px`, width: '6px', height: `${thumbHeight}px`, borderRadius: '6px', background: '#aeb5c2' });
      track.appendChild(thumb);
      parent.appendChild(track);
      return [{ parent, parentStyle, track }];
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
      if (element.classList.contains('order-review-form')) {
        element.style.boxSizing = 'border-box';
        element.style.height = `${rect.height}px`;
        element.style.flex = `0 0 ${rect.height}px`;
      }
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
      inviteScrollbars.forEach(({ parent, parentStyle, track }) => {
        track.remove();
        if (parentStyle === null) parent.removeAttribute("style");
        else parent.setAttribute("style", parentStyle);
      });
      mentionMessages.forEach(({ message, style, mentions, copies }) => {
        copies.forEach((copy) => copy.remove());
        mentions.forEach(({ node, style: originalStyle }) => {
          if (originalStyle === null) node.removeAttribute('style');
          else node.setAttribute('style', originalStyle);
        });
        if (style === null) message.removeAttribute('style');
        else message.setAttribute('style', style);
      });
      groupMembers.forEach(({ profile, profileStyle, items }) => {
        items.forEach(({ element, copy, style }) => {
          copy.remove();
          if (style === null) element.removeAttribute('style');
          else element.setAttribute('style', style);
        });
        if (profileStyle === null) profile.removeAttribute('style');
        else profile.setAttribute('style', profileStyle);
      });
      identityArtwork.forEach(({ header, image, style }) => {
        image.remove();
        if (style === null) header.removeAttribute('style');
        else header.setAttribute('style', style);
      });
      loginCaptions.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
      });
      radioControls.forEach(({ input, marker, savedStyle }) => {
        marker.remove();
        if (savedStyle === null) input.removeAttribute("style");
        else input.setAttribute("style", savedStyle);
      });
      rangeControls.forEach(({ input, marker, style }) => {
        marker.remove();
        if (style === null) input.removeAttribute('style');
        else input.setAttribute('style', style);
      });
      customChecks.forEach(({ parent, marker, style }) => {
        marker.remove();
        if (style === null) parent.removeAttribute('style');
        else parent.setAttribute('style', style);
      });
      selectControls.forEach(({ select, marker, savedStyle }) => {
        marker.remove();
        if (savedStyle === null) select.removeAttribute("style");
        else select.setAttribute("style", savedStyle);
      });
      textControls.forEach(({ input, marker, savedStyle }) => {
        marker.remove();
        if (savedStyle === null) input.removeAttribute("style");
        else input.setAttribute("style", savedStyle);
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
      positionedActions.forEach(({ element, style, buttons }) => {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
        buttons.forEach(({ element: button, style: buttonStyle }) => {
          if (buttonStyle === null) button.removeAttribute('style');
          else button.setAttribute('style', buttonStyle);
        });
      });
      chatSpacers.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
      });
      voiceModes.forEach(({ details, replacement }) => replacement.replaceWith(details));
      frameworkSamples.forEach(({ items }) => items.forEach(({ node, style }) => {
        if (style === null) node.removeAttribute('style');
        else node.setAttribute('style', style);
      }));
      frameworkHeaders.forEach(({ element, style, label, labelStyle }) => {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
        if (label) {
          if (labelStyle === null) label.removeAttribute('style');
          else label.setAttribute('style', labelStyle);
        }
      });
      requestActions.forEach(({ actions, actionStyle, buttons }) => {
        if (actionStyle === null) actions.removeAttribute('style');
        else actions.setAttribute('style', actionStyle);
        buttons.forEach(({ element, style }) => {
          if (style === null) element.removeAttribute('style');
          else element.setAttribute('style', style);
        });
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
      topUpHeaderTransitions.forEach((element) => element.remove());
      centeredPages.forEach(({ element, style }) => {
        if (style === null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      });
    };
  }

  function liftDrawerDialogsForCapture(container) {
    const frame = container?.querySelector('.windows-client-frame');
    if (!frame) return () => {};
    const frameRect = frame.getBoundingClientRect();
    const dialogs = Array.from(frame.querySelectorAll(':is(.windows-client-frame__right-panel, .social-profile-panel) :is(.windows-dialog-overlay, .store-overlay[data-overlay="premium-card-top-up"]), .order-action-overlay:has(.order-review-dialog), .client-confirmation > [data-overlay="order-review-delete-confirm"]'))
      .filter((element) => element.getBoundingClientRect().width > 0)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const parent = element.parentNode;
        const next = element.nextSibling;
        const style = element.getAttribute('style');
        const scrollPositions = [element, ...element.querySelectorAll('*')]
          .filter((node) => node.scrollTop !== 0 || node.scrollLeft !== 0)
          .map((node) => ({ node, top: node.scrollTop, left: node.scrollLeft }));
        frame.appendChild(element);
        Object.assign(element.style, {
          position: 'absolute', inset: 'auto',
          left: `${rect.left - frameRect.left - frame.clientLeft}px`,
          top: `${rect.top - frameRect.top - frame.clientTop}px`,
          width: `${rect.width}px`, height: `${rect.height}px`,
          boxSizing: 'border-box', zIndex: '1000',
        });
        scrollPositions.forEach(({ node, top, left }) => node.scrollTo({ top, left, behavior: 'auto' }));
        return { element, parent, next, style, scrollPositions };
      });
    return () => dialogs.forEach(({ element, parent, next, style, scrollPositions }) => {
      parent.insertBefore(element, next);
      if (style === null) element.removeAttribute('style');
      else element.setAttribute('style', style);
      scrollPositions.forEach(({ node, top, left }) => node.scrollTo({ top, left, behavior: 'auto' }));
    });
  }

  function liftTitlebarOverlaysForCapture(container) {
    const frame = container?.querySelector('.windows-client-frame');
    if (!frame) return () => {};
    const frameRect = frame.getBoundingClientRect();
    const items = Array.from(frame.querySelectorAll('.client-update-entry__popover, [data-overlay="screen-recording-prompt"], .screen-recording-float, .client-profile-popover'))
      .filter((element) => element.getBoundingClientRect().width > 0)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const parent = element.parentNode;
        const next = element.nextSibling;
        const style = element.getAttribute('style');
        frame.appendChild(element);
        Object.assign(element.style, {
          position: 'absolute', inset: 'auto', left: `${rect.left - frameRect.left - frame.clientLeft}px`,
          top: `${rect.top - frameRect.top - frame.clientTop}px`, width: `${rect.width}px`,
          height: `${rect.height}px`, boxSizing: 'border-box', zIndex: '1000',
        });
        return { element, parent, next, style };
      });
    return () => items.forEach(({ element, parent, next, style }) => {
      parent.insertBefore(element, next);
      if (style === null) element.removeAttribute('style');
      else element.setAttribute('style', style);
    });
  }

  function liftServicePickerForCapture(container) {
    const picker = container?.querySelector('.match-panel__form .match-service-cascade');
    const form = picker?.closest('.match-panel__form');
    if (!picker || !form) return () => {};
    const rect = picker.getBoundingClientRect();
    const formRect = form.getBoundingClientRect();
    const parent = picker.parentNode;
    const next = picker.nextSibling;
    const style = picker.getAttribute('style');
    form.appendChild(picker);
    Object.assign(picker.style, {
      position: 'absolute', left: `${rect.left - formRect.left - form.clientLeft + form.scrollLeft}px`,
      top: `${rect.top - formRect.top - form.clientTop + form.scrollTop}px`,
      right: 'auto', width: `${rect.width}px`, height: `${rect.height}px`,
      boxSizing: 'border-box', zIndex: '1000',
    });
    return () => {
      parent.insertBefore(picker, next);
      if (style === null) picker.removeAttribute('style');
      else picker.setAttribute('style', style);
    };
  }

  function liftServerMenuForCapture(container) {
    const frame = container?.querySelector('.windows-client-frame');
    const menu = frame?.querySelector('.voice-server-menu');
    if (!frame || !menu) return () => {};
    const rect = menu.getBoundingClientRect();
    if (!rect.width || !rect.height) return () => {};
    const frameRect = frame.getBoundingClientRect();
    const style = menu.getAttribute('style');
    const copy = menu.cloneNode(true);
    Object.assign(copy.style, {
      position: 'absolute', inset: 'auto',
      left: `${rect.left - frameRect.left - frame.clientLeft}px`,
      top: `${rect.top - frameRect.top - frame.clientTop}px`,
      width: `${rect.width}px`, height: `${rect.height}px`,
      boxSizing: 'border-box', zIndex: '1000',
    });
    menu.style.visibility = 'hidden';
    frame.appendChild(copy);
    return () => {
      copy.remove();
      if (style === null) menu.removeAttribute('style');
      else menu.setAttribute('style', style);
    };
  }

  function liftRoomHintsForCapture(container) {
    const frame = container?.querySelector('.windows-client-frame');
    if (!frame) return () => {};
    const frameRect = frame.getBoundingClientRect();
    const hints = Array.from(frame.querySelectorAll('.voice-subchannel__hover-hint'))
      .filter((hint) => {
        const rect = hint.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(hint).visibility === 'visible';
      })
      .map((hint) => {
        const rect = hint.getBoundingClientRect();
        const style = hint.getAttribute('style');
        const copy = hint.cloneNode(true);
        Object.assign(copy.style, {
          display: 'block', position: 'absolute', inset: 'auto',
          left: `${rect.left - frameRect.left - frame.clientLeft}px`,
          top: `${rect.top - frameRect.top - frame.clientTop}px`,
          width: `${rect.width}px`, height: `${rect.height}px`,
          boxSizing: 'border-box', zIndex: '1000',
        });
        hint.style.visibility = 'hidden';
        frame.appendChild(copy);
        return { hint, style, copy };
      });
    return () => hints.forEach(({ hint, style, copy }) => {
      copy.remove();
      if (style === null) hint.removeAttribute('style');
      else hint.setAttribute('style', style);
    });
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
    // Date pickers render in a body portal, outside the selected canvas.
    // Record their on-screen position before removing the preview scale.
    const canvasRect = container?.getBoundingClientRect();
    const scaleX = canvasRect && container.offsetWidth ? canvasRect.width / container.offsetWidth : 1;
    const scaleY = canvasRect && container.offsetHeight ? canvasRect.height / container.offsetHeight : 1;
    const datePopovers = container && canvasRect ? Array.from(document.querySelectorAll('.client-date-picker__popover'))
      .filter((element) => !container.contains(element) && element.getBoundingClientRect().width > 0)
      .map((element) => ({ element, rect: element.getBoundingClientRect() })) : [];
    // Modal dialogs live in the browser's top layer, independently of the
    // canvas stacking order and scale. Capture their visible geometry first.
    const cropDialogs = container && canvasRect ? Array.from(container.querySelectorAll('dialog.image-crop-dialog[open]'))
      .filter((element) => element.getBoundingClientRect().width > 0)
      .map((element) => ({
        element, rect: element.getBoundingClientRect(), style: element.getAttribute('style'),
        backdrop: getComputedStyle(element, '::backdrop').backgroundColor,
        palette: element.closest('[data-prototype-palette]')?.getAttribute('data-prototype-palette'),
      })) : [];
    const restoreCanvas = prepareCanonicalCanvas(container);
    try {
      const contentViewport = container?.querySelector(".prototype-content-scroll") || container;
      await triggerLazyLoad(contentViewport);
      await waitForImages(container);
      await waitForFonts();
      await sleep(500);

      const portalCopies = datePopovers.map(({ element, rect }) => {
        const copy = element.cloneNode(true);
        Object.assign(copy.style, {
          position: 'absolute', left: `${(rect.left - canvasRect.left) / scaleX}px`,
          top: `${(rect.top - canvasRect.top) / scaleY}px`, width: `${rect.width / scaleX}px`,
          transform: `scale(${1 / scaleX}, ${1 / scaleY})`, transformOrigin: 'top left',
        });
        // The portal itself is not scaled by the preview; retain its own size.
        copy.style.width = `${rect.width}px`;
        container.appendChild(copy);
        return copy;
      });
      const cropCopies = cropDialogs.map(({ element, rect, backdrop, palette }) => {
        const layer = document.createElement('div');
        if (palette) layer.setAttribute('data-prototype-palette', palette);
        Object.assign(layer.style, { position: 'absolute', inset: '0', zIndex: '10000', background: backdrop, pointerEvents: 'none' });
        const copy = document.createElement('div');
        copy.className = element.className;
        Array.from(element.children).forEach((child) => copy.appendChild(child.cloneNode(true)));
        Object.assign(copy.style, {
          display: 'block', position: 'absolute', inset: 'auto', margin: '0',
          left: `${(rect.left - canvasRect.left) / scaleX}px`, top: `${(rect.top - canvasRect.top) / scaleY}px`,
          width: `${rect.width}px`, height: `${rect.height}px`, maxWidth: 'none', maxHeight: 'none',
          transform: `scale(${1 / scaleX}, ${1 / scaleY})`, transformOrigin: 'top left',
        });
        layer.appendChild(copy);
        container.appendChild(layer);
        // Figma does not reliably clip the header's fill to its parent frame.
        // Give the header the dialog's top radii directly in the capture copy.
        const header = copy.querySelector(':scope > header');
        if (header) {
          const dialogStyle = getComputedStyle(copy);
          header.style.borderTopLeftRadius = dialogStyle.borderTopLeftRadius;
          header.style.borderTopRightRadius = dialogStyle.borderTopRightRadius;
        }
        // The importer cannot represent the checkerboard conic gradient, the
        // large spread shadow used as a crop mask, or the fine grid gradients.
        // Materialize them as ordinary image and rectangle layers for capture.
        const frame = copy.querySelector('.image-crop-frame');
        const selection = frame?.querySelector('.image-crop-selection');
        if (frame && selection) {
          // Preserve the centered grid item using explicit flex alignment:
          // Figma's importer drops the auto margins on the CSS grid item.
          const body = frame.parentElement;
          Object.assign(body.style, { display: 'flex', flexDirection: 'column', alignItems: 'stretch' });
          Object.assign(frame.style, { alignSelf: 'center', margin: '0', flexShrink: '0' });
          const width = frame.clientWidth;
          const height = frame.clientHeight;
          const checker = document.createElement('canvas');
          checker.width = width;
          checker.height = height;
          const context = checker.getContext('2d');
          if (context && width && height) {
            context.fillStyle = '#ddd';
            context.fillRect(0, 0, width, height);
            context.fillStyle = '#bbb';
            for (let y = 0; y < height; y += 8) {
              for (let x = 0; x < width; x += 8) {
                if ((x / 8 + y / 8) % 2 === 0) context.fillRect(x, y, 8, 8);
              }
            }
            const background = document.createElement('img');
            background.src = checker.toDataURL('image/png');
            Object.assign(background.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
            frame.prepend(background);
            frame.style.backgroundImage = 'none';
            const image = frame.querySelector('img:not(:first-child)');
            if (image) image.style.position = 'relative';
          }
          const left = selection.offsetLeft;
          const top = selection.offsetTop;
          const right = Math.min(width, left + selection.offsetWidth);
          const bottom = Math.min(height, top + selection.offsetHeight);
          [[0, 0, width, top], [0, bottom, width, height - bottom], [0, top, left, bottom - top], [right, top, width - right, bottom - top]].forEach(([x, y, w, h]) => {
            if (w <= 0 || h <= 0) return;
            const mask = document.createElement('div');
            Object.assign(mask.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, background: 'rgba(0, 0, 0, 0.38)' });
            frame.insertBefore(mask, selection);
          });
          selection.style.boxShadow = 'none';
          const grid = selection.querySelector('.image-crop-grid');
          if (grid) {
            grid.style.background = 'none';
            [1, 2].forEach((index) => {
              const vertical = document.createElement('span');
              const horizontal = document.createElement('span');
              Object.assign(vertical.style, { position: 'absolute', left: `${index * 100 / 3}%`, top: '0', bottom: '0', width: '1px', background: 'rgba(255, 255, 255, 0.65)' });
              Object.assign(horizontal.style, { position: 'absolute', top: `${index * 100 / 3}%`, left: '0', right: '0', height: '1px', background: 'rgba(255, 255, 255, 0.65)' });
              grid.append(vertical, horizontal);
            });
          }
        }
        element.style.display = 'none';
        return layer;
      });
      const restoreDialogs = liftDrawerDialogsForCapture(container);
      const restoreTitlebarOverlays = liftTitlebarOverlaysForCapture(container);
      const restoreServicePicker = liftServicePickerForCapture(container);
      const restoreServerMenu = liftServerMenuForCapture(container);
      const restoreRoomHints = liftRoomHintsForCapture(container);
      const restoreMedals = await materializeRankingMedals(container);
      const restoreRowAccents = materializeRankingRowAccents(container);
      const restoreVisibleLayout = freezeVisibleLayoutForCapture(container);
      try {
        const result = await window.figma.captureForDesign({
          selector: selector,
        });
        if (!result?.success) throw new Error(result?.error || 'Figma capture failed');
        return result;
      } finally {
        restoreVisibleLayout();
        restoreRowAccents();
        restoreMedals();
        restoreRoomHints();
        restoreServerMenu();
        restoreServicePicker();
        restoreTitlebarOverlays();
        restoreDialogs();
        cropCopies.forEach((copy) => copy.remove());
        cropDialogs.forEach(({ element, style }) => {
          if (style === null) element.removeAttribute('style');
          else element.setAttribute('style', style);
        });
        portalCopies.forEach((copy) => copy.remove());
      }
    } finally {
      restoreCanvas();
    }
  } catch (error) {
    console.error("[captureForDesign] failed:", error);
    throw error;
  }
});
