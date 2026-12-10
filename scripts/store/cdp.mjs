// Small dependency-free CDP client for store asset capture (Node 22+).
export async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let nextId = 0;
  const pending = new Map();
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new Error(JSON.stringify(message.error)));
    else request.resolve(message.result);
  };
  return {
    call(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }, 30000);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    },
    close() {
      ws.close();
    },
  };
}
export async function page(client, targetId) {
  const { sessionId } = await client.call('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => client.call(method, params, sessionId);
  await call('Runtime.enable');
  await call('Page.enable');
  return {
    call,
    async evaluate(expression) {
      const result = await call('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    },
  };
}

export async function pressKey(page, key, windowsVirtualKeyCode) {
  const data = { key, code: key, windowsVirtualKeyCode };
  const text = key === 'Enter' ? { text: '\r', unmodifiedText: '\r' } : {};
  await page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...data, ...text });
  await page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...data });
}

async function pointerGesture(page, start, end = start) {
  await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...start });
  await page.call('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    button: 'left',
    buttons: 1,
    clickCount: 1,
    ...start,
  });
  if (end !== start) {
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      await page.call('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        button: 'left',
        buttons: 1,
        x: start.x + fraction * (end.x - start.x),
        y: start.y + fraction * (end.y - start.y),
      });
    }
  }
  await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...end });
}

export async function clickElement(page, expression) {
  const point = await page.evaluate(`(() => {
    const rect = (${expression})?.getBoundingClientRect();
    return rect?.width && rect.height ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
  })()`);
  if (!point) throw new Error('Fixture control is not visible');
  await pointerGesture(page, point);
}

export async function selectTextRange(page, expression) {
  const points = await page.evaluate(`(async () => {
    const range = (${expression});
    const ancestor = range.commonAncestorContainer;
    const element = ancestor instanceof Element ? ancestor : ancestor.parentElement;
    element?.scrollIntoView({ block: 'nearest' });
    await new Promise(resolve => setTimeout(resolve, 50));
    const rects = [...range.getClientRects()].filter(rect => rect.width && rect.height);
    const first = rects[0];
    const last = rects.at(-1);
    if (!first || !last) return null;
    return {
      start: { x: first.left + 1, y: first.top + first.height / 2 },
      end: { x: last.right - 1, y: last.top + last.height / 2 },
    };
  })()`);
  if (!points) throw new Error('Fixture text range is not visible');
  await pointerGesture(page, points.start, points.end);
}
