const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // audio player
const canvas = document.getElementById("canvas"); // visualizer canvas
const ctx = canvas.getContext("2d");

file.onchange = () => {
	if (!file.files.length) return;

	audio.src = URL.createObjectURL(file.files[0]);
};

let audioCtx;
let analyzer;
let data;
let pulse = 0;
let frameId;

// Persistent delayed pulses
const delays = Array(5).fill(0);

audio.onplay = () => {
	if (!audioCtx) {
		audioCtx = new AudioContext();

		const source = audioCtx.createMediaElementSource(audio);
		analyzer = audioCtx.createAnalyser();

		source.connect(analyzer);
		analyzer.connect(audioCtx.destination);

		analyzer.fftSize = 256;

		data = new Uint8Array(analyzer.frequencyBinCount);
	}

	audioCtx.resume().then(() => {
		if (!audio.paused && frameId === undefined) draw();
	});
};

function drawCircle(radius) {
	ctx.beginPath();
	ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, 2 * Math.PI);
	ctx.lineWidth = 4;
	ctx.strokeStyle = "#1d6fa5";
	ctx.stroke();
}

function draw() {
	analyzer.getByteFrequencyData(data);

	let volume = 0;

	for (let i = 0; i < data.length; i++) {
		volume += data[i];
	}

	// Normalize and amplify volume
	volume /= data.length * 255;
	volume = Math.min(1, volume * 2.5);

	ctx.clearRect(0, 0, canvas.width, canvas.height);

	// Main pulse
	pulse += (volume - pulse) * 0.2;

	// Delayed pulses
	for (let i = 0; i < delays.length; i++) {
		const previous = i === 0 ? pulse : delays[i - 1];
		delays[i] += (previous - delays[i]) * 0.12;
	}

	// Main circle
	drawCircle(35 + pulse * 100);

	// Trailing circles
	for (let i = 0; i < delays.length; i++) {
		const multiplier = 100 + i * 35;
		drawCircle(35 + delays[i] * multiplier);
	}

	frameId = requestAnimationFrame(draw);
}

function stopDrawing() {
	if (frameId !== undefined) {
		cancelAnimationFrame(frameId);
		frameId = undefined;
	}

	pulse = 0;
	delays.fill(0);

	ctx.clearRect(0, 0, canvas.width, canvas.height);
	drawCircle(35);
}

audio.onpause = stopDrawing;
audio.onended = stopDrawing;

drawCircle(35);
