// Keyboard + mouse input. Movement keys are polled each frame; one-shot
// actions (chalk, compass, pause, restart, mute, confirm) are queued as
// events for the main loop to consume.
export function createInput(canvas) {
  const heldKeys = new Set();
  const pressedQueue = [];
  const input = {
    heldKeys,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    drainPressed() {
      const drained = pressedQueue.slice();
      pressedQueue.length = 0;
      return drained;
    },
    movementVector() {
      let moveX = 0;
      let moveY = 0;
      if (heldKeys.has("arrowleft") || heldKeys.has("a")) moveX -= 1;
      if (heldKeys.has("arrowright") || heldKeys.has("d")) moveX += 1;
      if (heldKeys.has("arrowup") || heldKeys.has("w")) moveY -= 1;
      if (heldKeys.has("arrowdown") || heldKeys.has("s")) moveY += 1;
      return { moveX, moveY, dash: heldKeys.has("shift") };
    },
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      if (key === " " || key === "c") pressedQueue.push("chalk");
      else if (key === "q" || key === "e") pressedQueue.push("ping");
      else if (key === "p" || key === "escape") pressedQueue.push("pause");
      else if (key === "r") pressedQueue.push("restart");
      else if (key === "m") pressedQueue.push("mute");
      else if (key === "enter") pressedQueue.push("confirm");
    }
    heldKeys.add(key);
  });
  window.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => heldKeys.clear());

  function canvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener("pointermove", (event) => {
    const position = canvasPosition(event);
    input.mouse.x = position.x;
    input.mouse.y = position.y;
  });
  canvas.addEventListener("pointerdown", (event) => {
    const position = canvasPosition(event);
    input.mouse.clicked = true;
    input.mouse.clickX = position.x;
    input.mouse.clickY = position.y;
    input.mouse.x = position.x;
    input.mouse.y = position.y;
  });
  return input;
}
