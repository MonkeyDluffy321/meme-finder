// Run against a local Streamlit app open in a Chrome DevTools Protocol tab.
// Node 22+ supplies fetch and WebSocket. No npm packages are needed.
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

const [appUrl, debuggerUrl] = process.argv.slice(2);
const pages = await (await fetch(debuggerUrl + "/json/list")).json();
const page = pages.find(tab => tab.type === "page" && tab.url.startsWith(appUrl));
assert.ok(page, "Open the local app in the browser first");
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener("open", resolve, { once: true }));
let counter = 0;
const pending = new Map();
socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!pending.has(id)) return;
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (error) reject(Error(error.message));
    else resolve(result);
};
function call(method, params) {
    const id = ++counter;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
    });
}
async function evaluate(expression) {
    const reply = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (reply.exceptionDetails) throw Error(reply.exceptionDetails.exception?.description);
    return reply.result.value;
}
async function wait(expression) {
    for (let attempt = 0; attempt < 100; attempt++) {
        const value = await evaluate(expression);
        if (value) return value;
        await pause(150);
    }
    throw Error("Timed out: " + expression + "\n" + (await evaluate("document.body.innerText")).slice(-1500));
}
async function upload(selector, color) {
    await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
    await evaluate(`(async () => {
        const c = document.createElement('canvas'); c.width = 400; c.height = 300;
        c.getContext('2d').fillStyle = ${JSON.stringify(color)};
        c.getContext('2d').fillRect(0, 0, 400, 300);
        const blob = await new Promise(done => c.toBlob(done));
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'test.png', {type:'image/png'}));
        const input = document.querySelector(${JSON.stringify(selector)});
        input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles:true}));
    })()`);
}
async function drag(startX, startY) {
    const surface = `(() => {
        for (const el of document.querySelectorAll('*')) {
            const surface = el.shadowRoot?.querySelector('.konvajs-content');
            if (surface) return surface;
        }
        return document.querySelector('.konvajs-content');
    })()`;
    const r = await wait(`(() => {const e = ${surface}; if (!e) return;
        e.scrollIntoView({block:'center'}); return e.getBoundingClientRect().toJSON()})()`);
    const x = r.x + startX * r.width, y = r.y + startY * r.height;
    await call("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x, y });
    for (let n = 1; n <= 5; n++)
        await call("Input.dispatchMouseEvent", { type: "mouseMoved", buttons: 1,
            x: x + n * r.width * 0.04, y: y + n * r.height * 0.04 });
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left",
        x: x + r.width * 0.2, y: y + r.height * 0.2 });
}
try {
    await call("Page.reload", {});
    await pause(1500);
    await wait("!!document.querySelector('.st-key-create button')");
    await evaluate("document.querySelector('.st-key-create button').click()");
    await upload(".st-key-creator_source input[type=file]", "black");
    await wait("!!document.querySelector('.st-key-creator_canvas_mode input')");
    await pause(800);
    await evaluate("document.querySelector('.st-key-creator_canvas_mode input').click()");
    await drag(0.15, 0.07);
    for (const axis of ["x", "y"]) {
        await wait(`document.querySelector('.st-key-creator_caption_0_1_${axis}')?.innerText.includes('25.00')`);
    }
    console.log("Browser caption drag synchronized both position sliders to 25%.");
    await evaluate("document.querySelector('.st-key-creator_add_image button').click()");
    await upload(".st-key-creator_editor input[type=file]", "blue");
    const field = axis => `.st-key-creator_image_0_1_1_${axis}_number input`;
    await wait(`!!document.querySelector('${field("x")}')`);
    const initial = await evaluate(`Number(document.querySelector('${field("x")}').value)`);
    await drag(initial / 100 + 0.08, initial / 100 + 0.09);
    for (const axis of ["x", "y"])
        await wait(`Number(document.querySelector('${field(axis)}')?.value) === ${initial + 20}`);
    console.log("Browser image drag synchronized both numeric position controls.");
} finally {
    socket.close();
}


