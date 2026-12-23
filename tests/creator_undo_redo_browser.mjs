// Run against a local Streamlit app open in a Chrome DevTools Protocol tab.
// Node 22+ supplies fetch and WebSocket. No npm packages are needed.
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

const [appUrl, debuggerUrl] = process.argv.slice(2);
const touch = process.argv.includes("--touch");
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
async function evaluate(expression, userGesture = false) {
    const reply = await call("Runtime.evaluate", { expression, userGesture, awaitPromise: true, returnByValue: true });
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
async function drag(startX, startY, deltaX = 0.2, deltaY = 0.2, target, rotate = false, cancel = false) {
    const surface = `(() => {
        for (const el of document.querySelectorAll('*')) {
            const surface = el.shadowRoot?.querySelector('.konvajs-content');
            if (surface) return surface;
        }
        return document.querySelector('.konvajs-content');
    })()`;
    const r = await wait(`(() => {const e = ${surface}; if (!e) return;
        e.scrollIntoView({block:'center'}); return e.getBoundingClientRect().toJSON()})()`);
    if (touch) {
        assert.ok(r.x >= -1 && r.right <= await evaluate("innerWidth") + 1);
        assert.ok(Math.abs(r.height - r.width * 0.75) < 1);
    }
    if (target) {
        await evaluate(`(() => {const picker = (${surface}).closest('[data-creator-stage]').querySelector('select');
            picker.value = ${JSON.stringify(target)}; picker.onchange();})()`);
        await pause(100);
    }
    const x = r.x + startX * r.width, y = r.y + startY * r.height - (rotate ? 18 : 0);
    const dx = r.width * deltaX + (rotate ? 18 : 0), dy = r.height * deltaY + (rotate ? 18 : 0);
    if (touch) {
        const scroll = `document.querySelector('[data-testid="stMain"]').scrollTop`;
        const before = await evaluate(scroll);
        // Start outside the visible dot to exercise the touch-only hit region.
        const offset = target && !rotate ? 10 : 0;
        await call("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[{x:x+offset,y}]});
        for (let n = 1; n <= 5; n++)
            await call("Input.dispatchTouchEvent", {type:"touchMove",
                touchPoints:[{x:x+offset+n*dx/5, y:y+n*dy/5}]});
        assert.ok(Math.abs(await evaluate(scroll) - before) < 2, "canvas gesture scrolled the page");
        await call("Input.dispatchTouchEvent", {type:cancel ? "touchCancel" : "touchEnd", touchPoints:[]});
        return;
    }
    await call("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x, y });
    for (let n = 1; n <= 5; n++)
        await call("Input.dispatchMouseEvent", { type: "mouseMoved", buttons: 1,
            x: x + n * dx / 5, y: y + n * dy / 5 });
    await call("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left",
        x: x + dx, y: y + dy });
}
const downloadDir = fs.mkdtempSync(join(tmpdir(), 'creator-download-'));
try {
    if (touch) {
        await call("Emulation.setTouchEmulationEnabled", {enabled:true, maxTouchPoints:5});
        await call("Emulation.setDeviceMetricsOverride", {width:360,height:800,deviceScaleFactor:2,mobile:true});
    }
    await call("Page.reload", {});
    await pause(1500);
    await wait("!!document.querySelector('.st-key-create button')");
    await evaluate("document.querySelector('.st-key-create button').click()");
    await upload(".st-key-creator_source input[type=file]", "black");
    await wait("!!document.querySelector('.st-key-creator_canvas_mode input')");
    await pause(800);
    await evaluate("document.querySelector('.st-key-creator_canvas_mode input').click()");

const {createHash}=await import('node:crypto');
const hash=b=>createHash('sha256').update(b).digest('hex');
await call('Browser.setDownloadBehavior',{behavior:'allowAndName',downloadPath:downloadDir,eventsEnabled:true});
const button=k=>"document.querySelector('.st-key-creator_"+k+" button')";
async function click(k){
 await wait(button(k)+"?.disabled===false");
 await evaluate(button(k)+".click()");
 await pause(950);
}
const surface="(Array.from(document.querySelectorAll('*')).map(e=>e.shadowRoot?.querySelector('.konvajs-content')).find(Boolean)||document.querySelector('.konvajs-content'))";
const snap=async()=> {
 await wait("!!"+surface);
 await pause(350);
 return evaluate(`(async()=>{
 const e=${surface};
 const img=document.querySelector('.st-key-creator_preview img');
 await img.decode();
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b))).map(x=>x.toString(16).padStart(2,'0')).join('');
 const png=await digest(await (await fetch(img.src)).arrayBuffer());
 const canvas=await digest(new TextEncoder().encode(e.querySelector('canvas').toDataURL()));
 const root=document.querySelector('.st-key-creator_editor');
 const nums=[...root.querySelectorAll('[data-testid=stNumberInput] input')].map(i=>Number(i.value));
 const sliders=[...root.querySelectorAll('[data-testid=stSlider] input[type=range]')].map(i=>i.valueAsNumber);
 return {png,canvas,nums,sliders,text:[...root.querySelectorAll('textarea')].map(i=>i.value)};
 })()`);
};
async function checkDownload(state){
    let guid, progress;
    function onDownload({data}) {
        const {method, params} = JSON.parse(data);
        if (method === 'Browser.downloadWillBegin' && params.suggestedFilename === 'meme.png' &&
            new URL(params.url).origin === new URL(appUrl).origin) guid = params.guid;
        if (method === 'Browser.downloadProgress' && params.guid === guid) progress = params;
    }
    socket.addEventListener('message', onDownload);
    try {
        await evaluate("document.querySelector('.st-key-creator_preview [data-testid=stDownloadButton] button, .st-key-creator_preview [data-testid=stDownloadButton] a').click()", true);
        for (let attempt = 0; attempt < 100; attempt++) {
            if (progress?.state === 'canceled') throw Error('Chrome canceled the PNG download');
            if (progress?.state === 'completed') {
                const path = join(downloadDir, guid);
                if (fs.existsSync(path)) {
                    assert.equal(hash(fs.readFileSync(path)), state.png);
                    fs.unlinkSync(path);
                    return;
                }
            }
            await pause(150);
        }
        throw Error('PNG download timed out: ' + (progress?.state ?? 'no download progress'));
    } finally {
        socket.removeEventListener('message', onDownload);
    }
}
await pause(1000);
assert.ok(await evaluate(button('undo')+'.disabled && '+button('redo')+'.disabled'));
console.log("PASS empty buttons");
let state=await snap();
async function cycle(label,act,verify){
 const before=state;
 await act();await pause(1100);
 const after=await snap();
 verify(after);
 assert.notDeepEqual(after,before);
 if(after.nums.length)assert.deepEqual(after.nums,after.sliders.slice(0,6));
 await click('undo');
 const undo=await snap();
 assert.deepEqual(undo,before);
 await click('redo');
 const redo=await snap();
 assert.deepEqual(redo,after);
 assert.ok(await evaluate(button('redo')+'.disabled'));
 console.log("PASS",label,"undo redo canvas preview and controls",after.nums);
 state=after;
 await checkDownload(state);
 console.log("PASS download",label);
}
const file=".st-key-creator_editor input[type=file]";
async function pickPanel(id) {
    const active = `document.querySelector('.st-key-creator_editor [class*="_${id}_panel"]')`;
    if (await evaluate(active + ' !== null')) return;
    await evaluate(`document.querySelector('[class*="_${id}_pick"] button').click()`, true);
    await wait(active + ' !== null');
}
if (process.argv.includes('--shared-panel')) {
    const panel = id => `.st-key-creator_editor [class*="_${id}_panel"]`;
    const sliderValues = id => `Array.from(document.querySelectorAll('${panel(id)} [data-testid=stSlider] input[type=range]')).map(e=>e.valueAsNumber)`;
    async function inspect(id, expected) {
        await wait(`(${sliderValues(id)}).length === 6`);
        await pause(500);
        assert.deepEqual(await evaluate(sliderValues(id)), expected);
        assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('${panel(id)} [data-testid=stNumberInput] input')).map(e=>Number(e.value))`), expected);
    }
    const first = [10, 10, 30, 30, 0, 100], second = [18, 18, 30, 30, 0, 100];
    await click('add_image');
    await upload(panel(1) + ' input[type=file]', 'blue');
    await inspect(1, first);
    await click('add_image');
    await upload(panel(2) + ' input[type=file]', 'red');
    await inspect(2, second);
    for (let pass = 0; pass < 3; pass++) {
        for (const [id, expected] of [[1, first], [2, second]]) {
            await pickPanel(id);
            await inspect(id, expected);
            await evaluate(`document.querySelector('${panel(id)} [class*="_${id}_x"] [type=range]').focus()`);
            for (const type of ['keyDown', 'keyUp'])
                await call('Input.dispatchKeyEvent', {type, key:'ArrowRight', code:'ArrowRight', windowsVirtualKeyCode:39});
            expected[0]++;
            await wait(`(${sliderValues(id)})[0] === ${expected[0]}`);
            await inspect(id, expected);
        }
    }
    const edited = await snap();
    await click('undo');
    second[0]--;
    await inspect(2, second);
    await click('redo');
    second[0]++;
    await inspect(2, second);
    assert.deepEqual(await snap(), edited);
    await checkDownload(edited);
    console.log('PASS shared panel remounts, repeated native slider edits, history and PNG export');
} else {
await cycle('add image',async()=>{await click('add_image');await upload(file,'blue')},s=>assert.equal(s.nums.length,6));
if (process.argv.includes('--visibility')) {
    const panel = id => `.st-key-creator_editor [class*="st-key-creator_image_"][class*="_${id}_panel"]`;
    const picker = `(${surface})?.closest('[data-creator-stage]')?.querySelector('select')`;
    async function press(id, action, label) {
        await pickPanel(id);
        const el = `document.querySelector('${panel(id)} [class*="_${id}_${action}"] button')`;
        await wait(`${el}?.disabled === false && ${el}.innerText.trim() === '${label}'`);
        await evaluate(el + '.click()', true);
    }
    async function checkScene(ids, rgb) {
        await wait(`Array.from(${picker}?.options ?? [], o => o.value).filter(v => v.startsWith('image')).join() === '${ids}'`);
        await wait(`(() => {
            const c = (${surface})?.querySelector('canvas');
            return c?.width && Array.from(c.getContext('2d').getImageData(c.width*.27,c.height*.27,1,1).data).join() === '${rgb},255';
        })()`);
        const snapshot = await snap();
        await checkDownload(snapshot);
        return snapshot.png;
    }
    await click('add_image');
    await upload(panel(2) + ' input[type=file]', 'red');
    const both = await checkScene('image1,image2', '255,0,0');
    // Select the exposed part of the lower image directly, without a drag.
    const point = await evaluate(`(() => {
        const el = ${surface};
        el.scrollIntoView({block:'center', behavior:'instant'});
        const r = el.getBoundingClientRect();
        return {x:r.left+.12*r.width, y:r.top+.25*r.height};
    })()`);
    if (touch) {
        await call('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[point]});
        await call('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } else {
        for (const type of ['mousePressed','mouseReleased'])
            await call('Input.dispatchMouseEvent', {type, ...point, button:'left', clickCount:1});
    }
    await wait(`!!document.querySelector('${panel(1)}') && !document.querySelector('${panel(2)}')`);
    await evaluate(`(() => { const p = ${picker}; p.value = 'image2'; p.onchange(); })()`);
    assert.equal(await evaluate(picker + '.value'), 'image2');
    await press(2, 'visibility', 'Hide');
    assert.equal(await checkScene('image1', '0,0,255'), state.png);
    assert.equal(await evaluate(picker + '.value'), '');
    await drag(.27, .27);
    await wait(`Number(document.querySelector('${panel(1)} [class*="_1_x_number"] input')?.value) === 30`);
    await pickPanel(2);
    assert.equal(await evaluate(`Number(document.querySelector('${panel(2)} [class*="_2_x_number"] input').value)`), 18);
    await click('undo'); // Restore the underlying image position.
    await click('undo'); // Restore visibility.
    assert.equal(await checkScene('image1,image2', '255,0,0'), both);
    await click('redo');
    await press(2, 'duplicate', 'Duplicate');
    await wait(`!!document.querySelector('${panel(3)}')`);
    assert.equal(await checkScene('image1', '0,0,255'), state.png);
    await press(3, 'visibility', 'Show');
    assert.notEqual(await checkScene('image1,image3', '255,0,0'), state.png);
    await click('undo'); // Hide the copy.
    await click('undo'); // Remove the copy.
    await press(2, 'visibility', 'Show');
    assert.equal(await checkScene('image1,image2', '255,0,0'), both);
    await click('undo');
    await click('undo');
    await click('undo'); // Return to the single-image fixture.
    assert.deepEqual(await snap(), state);
    console.log('PASS visibility, gesture pass-through, hidden duplication, history and PNG export');
}
if (process.argv.includes('--duplicate')) {
    const layerButton = (id, action) =>
        `document.querySelector('.st-key-creator_editor [class*="_${id}_${action}"] button')`;
    const picker = `(${surface})?.closest('[data-creator-stage]')?.querySelector('select')`;
    const original = state;
    await evaluate(layerButton(1, 'duplicate') + '.click()', true);
    await wait(`${picker}?.value === 'image2'`);
    const duplicated = await snap();
    assert.deepEqual(duplicated.nums, [14, 14, ...original.nums.slice(2)]);
    assert.deepEqual(duplicated.sliders.slice(0, 6), duplicated.nums);
    assert.notEqual(duplicated.png, original.png);
    await checkDownload(duplicated);
    await drag(.25, .25);
    await wait(`Number(document.querySelector('[class*="_2_x_number"] input')?.value) === 34`);
    const edited = await snap();
    assert.deepEqual(edited.nums, [34, 34, ...original.nums.slice(2)]);
    await checkDownload(edited);
    await pickPanel(1);
    const source = await snap();
    assert.deepEqual(source.nums, original.nums);
    assert.deepEqual(source.sliders.slice(0, 6), original.nums);
    await pickPanel(2);
    await evaluate(layerButton(2, 'remove') + '.click()', true);
    await wait(`!${layerButton(2, 'remove')}`);
    assert.equal((await snap()).png, original.png);
    await click('undo'); // Restore the edited copy.
    assert.equal((await snap()).png, edited.png);
    await click('undo'); // Restore its initial position.
    assert.equal((await snap()).png, duplicated.png);
    await click('undo'); // Undo the duplication itself.
    assert.deepEqual(await snap(), original);
    await click('redo');
    await wait(`${picker}?.value === 'image2'`);
    assert.deepEqual(await snap(), duplicated);
    await checkDownload(duplicated);
    for (let id = 3; id <= 8; id++) {
        await pickPanel(1);
        await wait(layerButton(1, 'duplicate') + '?.disabled === false');
        await evaluate(layerButton(1, 'duplicate') + '.click()', true);
        await wait(`${picker}?.value === 'image${id}'`);
    }
    const choices = "document.querySelectorAll('.st-key-creator_layer_selector button')";
    await wait(`${choices}.length === 8`);
    for (let id = 1; id <= 8; id++) {
        await pickPanel(id);
        assert.ok(await evaluate(layerButton(id, 'duplicate') + '.disabled'));
    }
    assert.ok(await evaluate(button('add_image') + '.disabled'));
    for (let id = 8; id >= 3; id--) {
        await click('undo');
        await wait(`${choices}.length === ${id - 1}`);
    }
    await pickPanel(1);
    assert.ok(await evaluate(layerButton(1, 'duplicate') + '.disabled === false'));
    console.log("PASS eight-layer limit and recovery through Undo");
    await click('undo');
    assert.deepEqual(await snap(), original);
    console.log("PASS duplicate selection, independent gesture and deletion, history and PNG export");
}
if (process.argv.includes('--ordering')) {
    await click('add_image');
    // Undo/Redo of the first upload advances the uploader epoch.
    const panel = id => `.st-key-creator_editor [class*="st-key-creator_image_"][class*="_${id}_panel"]`;
    await upload(panel(2) + " input[type=file]", "red");
    const picker = `(${surface})?.closest('[data-creator-stage]')?.querySelector('select')`;
    await wait(`(() => {
        const select = ${picker};
        if (!select || select.disabled || !['image1','image2'].every(id =>
            Array.from(select.options).some(option => option.value === id))) return false;
        select.value = 'image1';
        select.onchange();
        return true;
    })()`);
    const control = direction => `document.querySelector('${panel(1)} [class*="_1_${direction}"] button')`;
    const reorder = async direction => {
        await wait(control(direction) + '?.disabled === false');
        await evaluate(control(direction) + '.click()', true);
    };
    async function verifyOrder(front, rgb) {
        const order = front === 1 ? 'image2,image1' : 'image1,image2';
        await wait(`Array.from(${picker}?.options ?? [], o => o.value).filter(v => v.startsWith('image')).join(',') === '${order}'`);
        assert.equal(await wait(`${picker}?.value === 'image1'`), true);
        assert.ok(await wait(control(front === 1 ? 'forward' : 'backward') + '?.disabled === true'));
        // Both opaque image boxes cover this interior point, away from handles.
        await wait(`(() => { const c = (${surface})?.querySelector('canvas');
            if (!c?.width || !c.height) return false;
            return Array.from(c.getContext('2d').getImageData(c.width*.27,c.height*.27,1,1).data).join(',') === '${rgb},255';
        })()`);
        await wait(`(() => {
            const img = document.querySelector('.st-key-creator_preview img');
            if (!img?.complete || !img.naturalWidth) return false;
            const c = document.createElement('canvas');
            const ctx = c.getContext('2d');
            ctx.drawImage(img, Math.floor(img.naturalWidth*.27), Math.floor(img.naturalHeight*.27), 1, 1, 0, 0, 1, 1);
            return Array.from(ctx.getImageData(0,0,1,1).data).join(',') === '${rgb},255';
        })()`);
        const state = await snap();
        await checkDownload(state);
        return state.png;
    }
    const original = await verifyOrder(2, '255,0,0');
    await reorder('forward');
    const moved = await verifyOrder(1, '0,0,255');
    assert.notEqual(moved, original);
    await click('undo');
    assert.equal(await verifyOrder(2, '255,0,0'), original);
    await click('redo');
    assert.equal(await verifyOrder(1, '0,0,255'), moved);
    await reorder('backward');
    assert.equal(await verifyOrder(2, '255,0,0'), original);
    // Return to the single-image state for the remaining gesture scenarios.
    await click('undo');
    await click('undo');
    await click('undo');
    assert.deepEqual(await snap(), state);
    console.log("PASS overlap, selection, order boundaries, history and PNG downloads");
}
await cycle('move',()=>drag(.18,.19),s=>assert.deepEqual(s.nums.slice(0,2),[30,30]));
await cycle('resize',()=>drag(.6,.6,.05,-.025,'image1'),s=>assert.deepEqual(s.nums.slice(2,4),[40,25]));
await cycle('rotate',()=>drag(state.nums[0]/100+.2,state.nums[1]/100,.125*300/400,.125,'image1',true),s=>assert.ok(Math.abs(s.nums[4]+90)<=2));
await cycle('replace image',()=>upload(file,'green'),s=>assert.notEqual(s.png,state.png));
await cycle('remove image',()=>evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.innerText.trim()==='Remove image 1').click()"),s=>assert.equal(s.nums.length,0));
async function edit(value){
 await evaluate("document.querySelector('.st-key-creator_caption_0_1_text textarea').focus()");
 await call('Input.insertText',{text:value});
 await evaluate("document.activeElement.blur()");
}
await cycle('edit caption',()=>edit('Hello'),s=>assert.equal(s.text[0],'Hello'));
await cycle('add caption',()=>click('add'),s=>assert.equal(s.text.length,2));
await cycle('delete caption',()=>click('caption_0_1_remove'),s=>assert.equal(s.text.length,1));
await click('undo');
await edit('new');await pause(1200);
assert.ok(await evaluate(button('redo')+'.disabled'));
assert.ok((await snap()).text[0].includes('new'));
console.log("PASS branch clears redo");
}
}finally{
 if(touch){await call('Emulation.clearDeviceMetricsOverride',{});await call('Emulation.setTouchEmulationEnabled',{enabled:false})}
 socket.close();
 fs.rmSync(downloadDir, {recursive:true, force:true});
}
