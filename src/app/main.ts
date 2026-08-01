import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (app === null) {
  throw new Error("App root was not found");
}

const canvas = document.createElement("canvas");
const canvasContext = canvas.getContext("2d");

if (canvasContext === null) {
  throw new Error("Canvas 2D context is unavailable");
}

const renderingContext: CanvasRenderingContext2D = canvasContext;

canvas.setAttribute("aria-label", "Doomlike game viewport");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
app.append(canvas);

function frame(): void {
  renderingContext.clearRect(0, 0, canvas.width, canvas.height);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
