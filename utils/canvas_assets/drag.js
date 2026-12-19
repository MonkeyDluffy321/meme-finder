// Streamlit provides a new snapshot after each committed edit.
export default function render({ parentElement, data, setTriggerValue }) {
    parentElement.querySelector("[data-creator-stage]")?.dispose();
    const host = document.createElement("div");
    host.dataset.creatorStage = "";
    const surface = document.createElement("div");
    const picker = document.createElement("select");
    picker.setAttribute("aria-label", "Canvas drag target");
    picker.add(new Option("Select directly on canvas", ""));
    host.append(picker, surface);
    parentElement.append(host);
    surface.style.touchAction = "none";
    const stage = new K.Stage({ container: surface, width: 1, height: 1 });
    const layer = new K.Layer();
    stage.add(layer);
    layer.getCanvas().setPixelRatio(1);
    const nodes = [];
    let active = true;
    let pending = false;

    function bitmap(parent, url, config) {
        const sprite = new K.Image({ ...config, listening: false });
        parent.add(sprite);
        const image = new Image();
        image.onload = () => {
            if (active) sprite.image(image);
        };
        image.onerror = () => {
            if (active) {
                layer.listening(false);
                picker.disabled = true;
                picker.options[0].text = "Canvas image unavailable. Use the position sliders.";
                picker.selectedIndex = 0;
            }
        };
        image.src = url;
    }

    bitmap(layer, data.base, { width: data.width, height: data.height });
    function highlight(target) {
        for (const { group, box, item } of nodes) {
            box.stroke(group === target ? "#38bdf8" : undefined);
            group.listening(!picker.value || picker.value === item.kind + item.id);
        }
    }

    for (const item of data.objects) {
        const startX = Math.floor(item.x * data.width);
        const startY = Math.floor(item.y * data.height);
        const group = new K.Group({ x: startX, y: startY, draggable: true });
        layer.add(group);
        bitmap(group, item.url, { x: item.dx, y: item.dy, width: item.width, height: item.height });
        const box = new K.Rect({ x: item.dx, y: item.dy, width: item.width,
            height: Math.max(item.kind === "caption" ? 16 : 1, item.height),
            fill: "transparent", strokeWidth: 2, strokeScaleEnabled: false });
        group.add(box);
        nodes.push({ group, box, item });
        picker.add(new Option(item.kind + " " + item.id, item.kind + item.id));
        group.on("pointerdown dragstart", () => highlight(group));
        group.on("dragend", () => {
            if (!active || pending) return;
            pending = true;
            layer.listening(false);
            const low = item.kind === "image" ? -1 : 0;
            // Use the sliders' one-percent grid for changed axes.
            const position = (initial, delta, extent) => delta === 0 ? initial :
                Math.min(1, Math.max(low, Math.round(100 * (initial + delta / extent)) / 100));
            setTriggerValue("drag", {
                operation: "drag", kind: item.kind, id: item.id, draft_token: data.token,
                expected_revision: data.revision, sequence: data.sequence + 1,
                x: position(item.x, group.x() - startX, data.width),
                y: position(item.y, group.y() - startY, data.height)
            });
        });
    }
    picker.onchange = () => highlight(nodes.find(({ item }) => picker.value === item.kind + item.id)?.group);
    function resize() {
        const width = Math.max(1, Math.min(data.width, host.clientWidth));
        const scale = width / data.width;
        stage.size({ width, height: data.height * scale });
        stage.scale({ x: scale, y: scale });
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    host.dispose = () => {
        if (!active) return;
        active = false;
        observer.disconnect();
        stage.destroy();
        host.remove();
    };
    return host.dispose;
}
