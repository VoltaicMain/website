(() => {
    // Bei 68 % der verfügbaren Breite oder Höhe öffnet sich die Folie.
    const SCHWELLE = 0.68;
    const world = document.querySelector<HTMLElement>("#world")!;
    const dialog = document.querySelector("dialog")!;
    const slides = Array.from(document.querySelectorAll<HTMLElement>(".slide"));
    const step = 360, width = 16 * step + 450;
    let x = 0, y = 0, scale = 1, active = -1;
    let drawing = "";

    // Pro Jahr ein Knoten. Doppelte Jahre teilen sich einen Knoten.
    for (let i = 0; i <= 16; i++) {
        const a = i * step;
        drawing += `<circle cx="${a}" r="7" fill="#ff956a" stroke="#10131b" stroke-width="3"/>
            <text x="${a}" y="38" text-anchor="middle" fill="#fff"
                font-family="monospace" font-size="21">${2010 + i}</text>`;
    }

    const points = slides.map((slide, i) => {
        slide.style.backgroundColor = getComputedStyle(slide).backgroundColor;
        const a = (Number(slide.dataset.year) - 2010) * step;
        const sign = i % 2 ? 1 : -1;
        const b = sign * (165 + Math.random() * 110);
        slide.style.left = a + 96 + "px";
        slide.style.top = b - 72 + "px";
        drawing += `<path d="M${a} 0 q48 0 48 ${sign * 48}
            V${b - sign * 36} q0 ${sign * 36} 36 ${sign * 36} h12"
            fill="none" stroke="#ff956a" stroke-width="3"/>`;
        slide.onclick = e => {
            if (!dragged && e.target === slide && !dialog.open) openSlide(i);
        };
        slide.querySelector("h2")!.style.pointerEvents = "none";
        return { x: a + 224, y: b };
    });
    world.querySelector("svg")!.innerHTML =
        `<path d="M0 0 H${16 * step}" stroke="#ff956a" stroke-width="5"/>` + drawing;

    const fitScale = () => Math.min(innerWidth / width, innerHeight / 870);
    const limit = () => SCHWELLE * Math.min(innerWidth / 256, innerHeight / 144);
    function paint() {
        x = Math.max(innerWidth * .5 - (width - 100) * scale, Math.min(innerWidth / 2, x));
        y = Math.max(innerHeight / 2 - 300 * scale, Math.min(innerHeight / 2 + 300 * scale, y));
        world.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    }
    function reset(all = false) {
        scale = all ? fitScale() : Math.max(fitScale(), Math.min(innerHeight / 880, innerWidth / 465));
        x = all ? (innerWidth - (width - 100) * scale) / 2 : 50 * scale;
        y = innerHeight / 2;
        paint();
    }
    function openSlide(i: number) {
        active = i;
        dialog.append(slides[i]);
        dialog.showModal();
    }
    function back() {
        if (active < 0) return;
        world.insertBefore(slides[active], slides[active + 1] ?? null);
        const point = points[active];
        active = -1;
        dialog.close();
        scale = Math.min(scale, limit() * .65);
        x = innerWidth / 2 - point.x * scale;
        y = innerHeight / 2 - point.y * scale;
        paint();
    }
    dialog.oncancel = e => { e.preventDefault(); back(); };
    document.querySelector<HTMLButtonElement>("#back")!.onclick = back;

    function zoom(factor: number, mx: number, my: number, center = false) {
        if (dialog.open) {
            if (factor < 1) back();
            return;
        }
        const u = (mx - x) / scale, v = (my - y) / scale;
        const distances = points.map(p => Math.hypot(u - p.x, v - p.y));
        const i = distances.indexOf(Math.min(...distances));
        const point = points[i];
        const over = Math.abs(u - point.x) <= 129 && Math.abs(v - point.y) <= 73;
        const next = Math.max(fitScale(), scale * factor);
        if (factor > 1 && next >= limit() && (over || center)) {
            openSlide(i);
            return;
        }
        scale = Math.min(limit(), next);
        x = mx - (center && factor > 1 ? point.x : u) * scale;
        y = my - (center && factor > 1 ? point.y : v) * scale;
        paint();
    }
    window.addEventListener("wheel", e => {
        e.preventDefault();
        if (!e.deltaY) return;
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
        zoom(Math.exp(-Math.sign(d) * Math.min(.45, Math.abs(d) * (e.ctrlKey ? .009 : .002))),
            e.clientX, e.clientY);
    }, { passive: false });

    document.querySelector<HTMLButtonElement>("#fit")!.onclick = () => reset(true);
    document.querySelector<HTMLButtonElement>("#plus")!.onclick = () => zoom(1.4, innerWidth/2, innerHeight/2, true);
    document.querySelector<HTMLButtonElement>("#minus")!.onclick = () => zoom(1/1.4, innerWidth/2, innerHeight/2);

    // Ein Finger verschiebt, zwei Finger zoomen.
    const fingers = new Map<number, PointerEvent>();
    let dragged = false;
    function gesture() {
        const [a, b = a] = Array.from(fingers.values());
        return { x: (a.clientX+b.clientX)/2, y: (a.clientY+b.clientY)/2,
            distance: Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY) };
    }
    window.addEventListener("pointerdown", e => {
        if (e.button !== 0 || (e.target as Element).closest("nav")) return;
        if ((e.target as Element).closest("button") && e.pointerType !== "touch") return;
        if (!fingers.size) dragged = false;
        fingers.set(e.pointerId, e);
        (e.target as Element).setPointerCapture(e.pointerId);
    });
    window.addEventListener("pointermove", e => {
        if (!fingers.has(e.pointerId)) return;
        const old = gesture();
        fingers.set(e.pointerId, e);
        const now = gesture();
        if (now.distance && old.distance) {
            dragged = true;
            zoom(now.distance / old.distance, now.x, now.y);
        } else if (!dialog.open) {
            const dx = now.x - old.x, dy = now.y - old.y;
            if (dx || dy) dragged = true;
            x += dx; y += dy;
            paint();
        }
    });
    for (const type of ["pointerup", "pointercancel"] as const)
        window.addEventListener(type, e => fingers.delete(e.pointerId));
    window.addEventListener("resize", () => { if (!dialog.open) reset(); });
    reset();
})();
