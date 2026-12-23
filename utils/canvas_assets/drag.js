// Konva uses clockwise screen angles. The draft uses counterclockwise degrees.
const radians = degrees => degrees * Math.PI / 180;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const fraction = (pixels, extent, low) => clamp(Math.round(100 * pixels / extent) / 100, low, 1);

export default function render({ parentElement, data, setTriggerValue }) {
    parentElement.querySelector("[data-creator-stage]")?.dispose();
    const host = document.createElement("div");
    host.dataset.creatorStage = "";
    const surface = document.createElement("div");
    const picker = document.createElement("select");
    picker.setAttribute("aria-label", "Canvas target");
    picker.add(new Option("Select directly on canvas", ""));
    host.append(picker, surface);
    parentElement.append(host);
    surface.style.touchAction = "none";
    const stage = new K.Stage({ container: surface, width: 1, height: 1 });
    const layer = new K.Layer();
    stage.add(layer);
    layer.getCanvas().setPixelRatio(1);
    const controls = new K.Group();
    const nodes = [];
    const order = data.objects.filter(item => item.kind === "image").map(item => item.id);
    const previous = parentElement.creatorSelection;
    const keepSelection = previous?.token === data.token &&
        (previous.revision === data.revision || (previous.order.length === order.length &&
            order.every(id => previous.order.includes(id)) && order.some((id, i) => id !== previous.order[i])));
    const selection = {token: data.token, revision: data.revision, order, target: "", locked: false};
    parentElement.creatorSelection = selection;
    let active = true, pending = false, selected;
    let touch = false, interrupted = false, pointerId = null;
    const listeners = new AbortController();

    function interrupt() {
        if (pointerId === null || pending) return;
        interrupted = true;
        pointerId = null;
        if (!selected) return;
        const { group, item, box, sprite, startX, startY } = selected;
        // Konva also tracks presses that have not crossed its drag threshold yet.
        for (const node of [group, ...controls.getChildren()]) {
            node.draggable(false);
            node.draggable(true);
        }
        group.position({ x: startX, y: startY });
        group.rotation(-(item.rotation || 0));
        box.width(item.width);
        if (item.kind === "image") {
            box.height(item.height);
            group.offset({ x: item.width/2, y: item.height/2 });
            fitImage(selected);
        } else {
            sprite.getParent().clipWidth(item.width);
        }
        positionHandles();
    }

    const capture = { capture: true, signal: listeners.signal };
    surface.addEventListener("pointerdown", event => {
        if (!event.isPrimary) {
            interrupt();
            event.stopPropagation();
            return;
        }
        interrupted = false;
        pointerId = event.pointerId;
        if (selection.locked) {
            stage.setPointersPositions(event);
            // Keep the locked target reachable in an overlap. A press outside
            // that target and its handles may select another visible object.
            if (!stage.getIntersection(stage.getPointerPosition())) {
                picker.value = "";
                applyPicker();
                layer.drawHit();
            }
        }
        const useTouch = event.pointerType === "touch";
        if (touch !== useTouch) {
            touch = useTouch;
            // Update the hit canvas before Konva picks the target for this press.
            layer.drawHit();
        }
    }, capture);
    surface.addEventListener("touchstart", event => {
        if (event.touches.length > 1 || interrupted) {
            interrupt();
            event.stopPropagation();
        }
    }, capture);
    window.addEventListener("pointerup", event => {
        if (event.pointerId === pointerId) pointerId = null;
    }, capture);
    surface.addEventListener("pointercancel", interrupt, capture);
    surface.addEventListener("lostpointercapture", event => {
        if (event.pointerId === pointerId) interrupt();
    }, capture);
    surface.addEventListener("touchcancel", interrupt, capture);
    window.addEventListener("blur", interrupt, { signal: listeners.signal });

    function bitmap(parent, url, config, loaded) {
        const sprite = new K.Image({ ...config, listening: false });
        parent.add(sprite);
        const image = new Image();
        image.onload = () => {
            if (!active) return;
            sprite.image(image);
            loaded?.();
        };
        image.onerror = () => {
            if (!active) return;
            layer.listening(false);
            picker.disabled = true;
            picker.options[0].text = "Canvas image unavailable. Use the slider controls.";
            picker.selectedIndex = 0;
        };
        image.src = url;
        return sprite;
    }

    function commit(item, operation, geometry) {
        if (!active || pending || interrupted) return;
        pending = true;
        layer.listening(false);
        setTriggerValue("drag", { operation, kind: item.kind, id: item.id,
            draft_token: data.token, expected_revision: data.revision,
            sequence: data.sequence + 1, ...geometry });
    }

    function fitImage(node) {
        const { sprite, item, box } = node;
        const image = sprite.image();
        if (!image) return;
        const w = box.width(), h = box.height();
        const ratios = [w / image.width, h / image.height];
        const scale = item.fit === "cover" ? Math.max(...ratios) : Math.min(...ratios);
        // Crop in source coordinates to avoid a huge intermediate for extreme aspect ratios.
        const sw = Math.min(image.width, w / scale), sh = Math.min(image.height, h / scale);
        sprite.setAttrs({ crop: { x: (image.width-sw)/2, y: (image.height-sh)/2, width: sw, height: sh },
            x: (w-sw*scale)/2, y: (h-sh*scale)/2, width: sw*scale, height: sh*scale });
    }

    function positionHandles() {
        if (!selected) return;
        const { group, box } = selected;
        const transform = group.getTransform();
        const scale = stage.scaleX();
        for (const handle of controls.getChildren()) {
            const p = transform.point({
                x: (1 + handle.getAttr("signX")) * box.width()/2,
                y: (1 + handle.getAttr("signY")) * box.height()/2 -
                    (handle.name() === "rotate" ? 18/scale : 0)
            });
            // Keep the width and rotation controls reachable at a clipped edge.
            if (selected.item.kind === "caption" || handle.name() === "rotate") {
                const inset = 5 / scale;
                p.x = clamp(p.x, inset, Math.max(inset, data.width - inset));
                p.y = clamp(p.y, inset, Math.max(inset, data.height - inset));
            }
            handle.position(p);
            handle.radius(5/scale);
        }
    }

    function addHandle(operation, sx, sy) {
        const handle = new K.Circle({ name: operation, signX: sx, signY: sy, draggable: true,
            fill: operation === "rotate" ? "#ffbd52" : "white", stroke: "#237998", strokeWidth: 2,
            strokeScaleEnabled: false });
        controls.add(handle);
        handle.hitFunc((context, shape) => {
            context.beginPath();
            context.arc(0, 0, touch ? 22/stage.scaleX() : shape.radius(), 0, Math.PI*2);
            context.closePath();
            context.fillStrokeShape(shape);
        });
        let geometry, start, startingAngle, grabOffset;
        handle.on("pointerdown", () => {
            start = stage.getRelativePointerPosition();
            grabOffset = { x: start.x - handle.x(), y: start.y - handle.y() };
            startingAngle = selected.group.rotation();
        });
        handle.on("dragstart", () => { geometry = undefined; });
        handle.on("dragmove", () => {
            if (interrupted || !start) return;
            const { item, group, box, sprite } = selected;
            const p = stage.getRelativePointerPosition();
            let dx = p.x - group.x(), dy = p.y - group.y();
            if (operation === "rotate") {
                const initialDirection = Math.atan2(start.x - group.x(), group.y() - start.y);
                const change = (Math.atan2(dx, -dy) - initialDirection) * 180 / Math.PI;
                const clockwise = Math.round(((startingAngle + change + 540) % 360) - 180);
                group.rotation(clockwise);
                geometry = { rotation: -clockwise };
            } else if (item.kind === "caption") {
                const width = fraction(item.width + p.x - start.x, data.width, 0.01);
                box.width(width * data.width);
                sprite.getParent().clipWidth(box.width());
                geometry = { width };
            } else {
                // Project the pointer onto the image's local axes and resize about its center.
                if (touch) { dx -= grabOffset.x; dy -= grabOffset.y; }
                const a = radians(group.rotation());
                const width = fraction(2*sx*(dx*Math.cos(a) + dy*Math.sin(a)), data.width, 0.01);
                const height = fraction(2*sy*(-dx*Math.sin(a) + dy*Math.cos(a)), data.height, 0.01);
                const w = Math.max(1, Math.floor(width * data.width));
                const h = Math.max(1, Math.floor(height * data.height));
                box.size({ width: w, height: h });
                group.offset({ x: w/2, y: h/2 });
                fitImage(selected);
                geometry = { width, height, x: fraction(group.x()-w/2, data.width, -1),
                    y: fraction(group.y()-h/2, data.height, -1) };
            }
            positionHandles();
        });
        handle.on("dragend", () => { if (geometry) commit(selected.item, operation, geometry); });
    }

    function select(node) {
        selection.target = node ? node.item.kind + node.item.id : "";
        if (selected === node) return;
        selected = node;
        controls.destroyChildren();
        for (const n of nodes) n.box.stroke(n === node ? "#38bdf8" : undefined);
        if (!node) return;
        if (node.item.kind === "image") {
            for (const sx of [-1, 1]) for (const sy of [-1, 1]) addHandle("resize", sx, sy);
            addHandle("rotate", 0, -1);
        } else {
            addHandle("resize", 1, 0);
        }
        positionHandles();
    }

    bitmap(layer, data.base, { width: data.width, height: data.height });
    function openImagePanel(item) {
        if (item?.kind === "image" && item.id !== data.panelImage && !pending && !interrupted)
            setTriggerValue("drag", {operation:"select", id:item.id, draft_token:data.token,
                expected_revision:data.revision});
    }
    for (const item of data.objects) {
        const image = item.kind === "image";
        const ox = image ? item.width/2 : 0, oy = image ? item.height/2 : 0;
        const startX = Math.floor(item.x * data.width) + ox;
        const startY = Math.floor(item.y * data.height) + oy;
        const group = new K.Group({ x: startX, y: startY, offsetX: ox, offsetY: oy,
            rotation: -(item.rotation || 0), draggable: true });
        layer.add(group);
        const content = new K.Group();
        group.add(content);
        const box = new K.Rect({ width: item.width, height: Math.max(image ? 1 : 16, item.height),
            fill: "transparent", strokeWidth: 2, strokeScaleEnabled: false });
        if (!image) content.clip({ x: 0, y: 0, width: item.width, height: item.height });
        const sprite = bitmap(content, item.url, { width: item.width, height: item.height,
            opacity: image ? item.opacity/100 : 1 }, () => { if (image) fitImage(node); });
        group.add(box);
        const node = { item, group, box, sprite, startX, startY };
        nodes.push(node);
        picker.add(new Option(item.kind + " " + (item.number ?? item.id), item.kind + item.id));
        group.on("pointerdown dragstart", () => {
            picker.value = item.kind + item.id;
            select(node);
        });
        // A completed click selects without interrupting a drag with a rerun.
        group.on("click tap", () => openImagePanel(item));
        group.on("dragmove", positionHandles);
        group.on("dragend", () => {
            const low = image ? -1 : 0;
            const position = (initial, delta, extent) => delta === 0 ? initial :
                fraction(initial * extent + delta, extent, low);
            commit(item, "drag", { x: position(item.x, group.x()-startX, data.width),
                y: position(item.y, group.y()-startY, data.height) });
        });
    }
    layer.add(controls);
    function applyPicker() {
        selection.locked = Boolean(picker.value);
        for (const { group, item } of nodes) group.listening(!picker.value || picker.value === item.kind + item.id);
        select(nodes.find(({ item }) => picker.value === item.kind + item.id));
    }
    picker.onchange = () => {
        applyPicker();
        openImagePanel(selected?.item);
    };
    if (data.focusImage != null && order.includes(data.focusImage)) {
        picker.value = "image" + data.focusImage;
        select(nodes.find(({item}) => picker.value === item.kind + item.id));
    } else if (keepSelection && previous.target) {
        if (previous.locked) {
            picker.value = previous.target;
            applyPicker();
        } else {
            picker.value = previous.target;
            select(nodes.find(({item}) => item.kind + item.id === previous.target));
        }
    }
    function resize() {
        const width = Math.max(1, Math.min(data.width, host.clientWidth));
        const scale = width / data.width;
        if (stage.width() === width && stage.scaleX() === scale) return;
        stage.size({ width, height: data.height * scale });
        stage.scale({ x: scale, y: scale });
        positionHandles();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    host.dispose = () => {
        if (!active) return;
        active = false;
        listeners.abort();
        observer.disconnect();
        stage.destroy();
        host.remove();
    };
    return host.dispose;
}
